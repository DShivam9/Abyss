"use client";

import { useEffect, useRef } from "react";

import styles from "./styles.module.css";

interface PlateShaderPalette {
  base: [number, number, number];
  mid: [number, number, number];
  light: [number, number, number];
  weights: [number, number, number, number];
}

interface PlateShaderCanvasProps {
  itemId: string;
  accentColor: string;
  isVisible: boolean;
  prefersReducedMotion: boolean;
}

// OKLCH-calibrated low-chroma editorial palettes with deeper matte base for clear motion contrast
const PLATE_SHADER_PALETTES: Record<string, PlateShaderPalette> = {
  sparkle: {
    base: [0.042, 0.038, 0.056],
    mid: [0.18, 0.132, 0.255],
    light: [0.355, 0.272, 0.445],
    weights: [1, 0, 0, 0],
  },
  antler: {
    base: [0.034, 0.052, 0.042],
    mid: [0.095, 0.195, 0.132],
    light: [0.195, 0.345, 0.242],
    weights: [0, 0, 1, 0],
  },
  flame: {
    base: [0.052, 0.036, 0.036],
    mid: [0.265, 0.118, 0.104],
    light: [0.435, 0.228, 0.185],
    weights: [0, 1, 0, 0],
  },
  column: {
    base: [0.052, 0.046, 0.032],
    mid: [0.245, 0.195, 0.088],
    light: [0.415, 0.335, 0.165],
    weights: [1, 0, 0, 0],
  },
  frost: {
    base: [0.034, 0.048, 0.064],
    mid: [0.11, 0.195, 0.268],
    light: [0.255, 0.38, 0.465],
    weights: [0, 0, 1, 0],
  },
  helmet: {
    base: [0.052, 0.038, 0.032],
    mid: [0.225, 0.138, 0.096],
    light: [0.385, 0.248, 0.18],
    weights: [0, 1, 0, 0],
  },
  orbit: {
    base: [0.052, 0.042, 0.034],
    mid: [0.248, 0.172, 0.112],
    light: [0.425, 0.31, 0.212],
    weights: [0, 0, 0, 1],
  },
};

const PLATE_VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;

void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const PLATE_FRAGMENT_SHADER = `
precision highp float;

varying vec2 vUv;

uniform float uTime;
uniform vec2 uResolution;
uniform vec3 uColorBase;
uniform vec3 uColorMid;
uniform vec3 uColorLight;
uniform vec4 uModeWeights;

float softPool(vec2 uv, vec2 center, float aspect, float falloff) {
  vec2 d = (uv - center) * vec2(aspect * 0.58, 1.0);
  return exp(-dot(d, d) * falloff);
}

vec2 sparkleField(vec2 uv, float aspect, float t) {
  float a = t * 1.02;
  float b = t * 0.78 + 2.1;

  vec2 c1 = vec2(0.50 + 0.38 * sin(a), 0.52 + 0.34 * cos(a * 0.85));
  vec2 c2 = vec2(0.50 - 0.38 * sin(b), 0.48 - 0.32 * cos(b * 0.92));

  float breath1 = 0.58 + 0.42 * (0.5 + 0.5 * sin(t * 1.15));
  float breath2 = 0.52 + 0.48 * (0.5 + 0.5 * cos(t * 0.95));

  float p1 = softPool(uv, c1, aspect, 2.6) * breath1;
  float p2 = softPool(uv, c2, aspect, 2.9) * breath2;

  float midW = clamp(p1 * 0.95 + p2 * 0.85, 0.0, 1.0);
  float lightW = clamp(p1 * p1 * 0.85 + p2 * 0.55, 0.0, 1.0);
  return vec2(midW, lightW);
}

vec2 flameField(vec2 uv, float t) {
  float theta = t * 1.38;
  float breath = 0.5 - 0.5 * cos(theta) + 0.18 * sin(2.0 * theta);
  float rise = 0.36 + clamp(breath, 0.0, 1.1) * 0.46;
  float sway = 0.50 + 0.24 * sin(t * 0.82);

  float horizGlow = 0.58 + 0.42 * exp(-pow((uv.x - sway) * 1.65, 2.0));
  float midW = smoothstep(rise + 0.34, 0.0, uv.y) * horizGlow;
  float lightW = smoothstep(rise * 0.78, 0.0, uv.y) * (0.35 + 0.65 * exp(-pow((uv.x - sway) * 2.1, 2.0)));
  return vec2(clamp(midW, 0.0, 1.0), clamp(lightW, 0.0, 1.0));
}

vec2 frostField(vec2 uv, float t) {
  float slant = uv.x + (uv.y - 0.5) * 0.32;
  float d1 = mod(slant - t * 0.22, 1.45) - 0.725;
  float d2 = mod(slant - t * 0.15 + 0.68, 1.45) - 0.725;

  float curtain1 = exp(-d1 * d1 * 9.5);
  float curtain2 = exp(-d2 * d2 * 11.5);
  float verticalFade = 0.55 + 0.45 * smoothstep(0.0, 0.85, uv.y);

  float midW = clamp((curtain1 * 0.92 + curtain2 * 0.75) * verticalFade, 0.0, 1.0);
  float lightW = clamp((curtain1 * 0.55 + curtain2 * 0.82) * (0.45 + 0.55 * uv.y), 0.0, 1.0);
  return vec2(midW, lightW);
}

vec2 orbitField(vec2 uv, float aspect, float t) {
  float a = t * 0.88;
  float b = t * 0.64 + 2.4;

  vec2 h1 = vec2(0.50 + 0.44 * cos(a), 0.50 + 0.36 * sin(a));
  vec2 h2 = vec2(0.50 + 0.42 * cos(b), 0.50 - 0.34 * sin(b));

  float midW = softPool(uv, h1, aspect, 2.1);
  float lightW = softPool(uv, h2, aspect, 2.5) * 0.95;
  return vec2(clamp(midW, 0.0, 1.0), clamp(lightW, 0.0, 1.0));
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float t = uTime;

  vec2 f0 = sparkleField(vUv, aspect, t);
  vec2 f1 = flameField(vUv, t);
  vec2 f2 = frostField(vUv, t);
  vec2 f3 = orbitField(vUv, aspect, t);

  vec2 weights =
    f0 * uModeWeights.x +
    f1 * uModeWeights.y +
    f2 * uModeWeights.z +
    f3 * uModeWeights.w;

  vec3 col = mix(uColorBase, uColorMid, weights.x);
  col = mix(col, uColorLight, weights.y * 0.74);

  float vig = 1.0 - smoothstep(0.48, 1.25, length(vUv - 0.5) * 1.4);
  col = mix(uColorBase * 0.88, col, 0.62 + 0.38 * vig);

  float grain = fract(
    52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))
  );
  col += (grain - 0.5) * 0.044;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 0.86);
}
`;

function resolvePlatePalette(itemId: string, accentHex: string): PlateShaderPalette {
  const preset = PLATE_SHADER_PALETTES[itemId];
  if (preset) return preset;

  const clean = accentHex.replace("#", "");
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
  const r = Number.isNaN(num) ? 0.5 : ((num >> 16) & 255) / 255;
  const g = Number.isNaN(num) ? 0.5 : ((num >> 8) & 255) / 255;
  const b = Number.isNaN(num) ? 0.5 : (num & 255) / 255;

  return {
    base: [0.04 + r * 0.02, 0.04 + g * 0.02, 0.045 + b * 0.02],
    mid: [0.08 + r * 0.18, 0.08 + g * 0.18, 0.09 + b * 0.18],
    light: [0.15 + r * 0.29, 0.15 + g * 0.29, 0.16 + b * 0.29],
    weights: [1, 0, 0, 0],
  };
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function lerpVec3(
  current: [number, number, number],
  target: [number, number, number],
  alpha: number,
) {
  current[0] += (target[0] - current[0]) * alpha;
  current[1] += (target[1] - current[1]) * alpha;
  current[2] += (target[2] - current[2]) * alpha;
}

export function PlateShaderCanvas({
  itemId,
  accentColor,
  isVisible,
  prefersReducedMotion,
}: PlateShaderCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetPaletteRef = useRef<PlateShaderPalette>(resolvePlatePalette(itemId, accentColor));
  const isVisibleRef = useRef(isVisible);
  const reducedMotionRef = useRef(prefersReducedMotion);
  const snapNextFrameRef = useRef(false);
  const wakeRef = useRef<(() => void) | null>(null);

  targetPaletteRef.current = resolvePlatePalette(itemId, accentColor);
  reducedMotionRef.current = prefersReducedMotion;

  useEffect(() => {
    const wasHidden = !isVisibleRef.current;
    isVisibleRef.current = isVisible;
    if (isVisible) {
      if (wasHidden) snapNextFrameRef.current = true;
      wakeRef.current?.();
    }
  }, [isVisible, itemId, accentColor]);

  // Compile and drive low-power WebGL backdrop shader; sleeps when drawer hidden or tab inactive
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const vert = compileShader(gl, gl.VERTEX_SHADER, PLATE_VERTEX_SHADER);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, PLATE_FRAGMENT_SHADER);
    if (!vert || !frag) {
      if (vert) gl.deleteShader(vert);
      if (frag) gl.deleteShader(frag);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      return;
    }

    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    gl.deleteShader(vert);
    gl.deleteShader(frag);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    const quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const positionLocation = gl.getAttribLocation(program, "aPosition");
    const timeLocation = gl.getUniformLocation(program, "uTime");
    const resolutionLocation = gl.getUniformLocation(program, "uResolution");
    const baseColorLocation = gl.getUniformLocation(program, "uColorBase");
    const midColorLocation = gl.getUniformLocation(program, "uColorMid");
    const lightColorLocation = gl.getUniformLocation(program, "uColorLight");
    const modeWeightsLocation = gl.getUniformLocation(program, "uModeWeights");

    const currentBase: [number, number, number] = [...targetPaletteRef.current.base];
    const currentMid: [number, number, number] = [...targetPaletteRef.current.mid];
    const currentLight: [number, number, number] = [...targetPaletteRef.current.light];
    const currentWeights: [number, number, number, number] = [...targetPaletteRef.current.weights];

    const resize = () => {
      const cssWidth = canvas.clientWidth || canvas.parentElement?.offsetWidth || 620;
      const cssHeight = canvas.clientHeight || canvas.parentElement?.offsetHeight || 200;
      const width = Math.max(1, Math.round(cssWidth));
      const height = Math.max(1, Math.round(cssHeight));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let rafId = 0;
    let elapsed = 0;
    let lastTime = performance.now();

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const drawCurrentFrame = (now: number) => {
      rafId = 0;
      if (document.hidden) return;
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
      lastTime = now;

      if (!reducedMotionRef.current && isVisibleRef.current) {
        elapsed += dt;
      }

      const target = targetPaletteRef.current;
      const blend =
        reducedMotionRef.current || snapNextFrameRef.current ? 1 : 1 - Math.exp(-5.5 * dt);
      snapNextFrameRef.current = false;

      lerpVec3(currentBase, target.base, blend);
      lerpVec3(currentMid, target.mid, blend);
      lerpVec3(currentLight, target.light, blend);
      for (let i = 0; i < 4; i++) {
        currentWeights[i] += (target.weights[i] - currentWeights[i]) * blend;
      }

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      gl.enableVertexAttribArray(positionLocation);
      gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

      gl.uniform1f(timeLocation, elapsed);
      gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
      gl.uniform3f(baseColorLocation, currentBase[0], currentBase[1], currentBase[2]);
      gl.uniform3f(midColorLocation, currentMid[0], currentMid[1], currentMid[2]);
      gl.uniform3f(lightColorLocation, currentLight[0], currentLight[1], currentLight[2]);
      gl.uniform4f(
        modeWeightsLocation,
        currentWeights[0],
        currentWeights[1],
        currentWeights[2],
        currentWeights[3],
      );

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (isVisibleRef.current && !reducedMotionRef.current && !document.hidden) {
        rafId = window.requestAnimationFrame(drawCurrentFrame);
      }
    };

    const wake = () => {
      if (document.hidden) return;
      resize();
      if (rafId === 0) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(drawCurrentFrame);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else if (isVisibleRef.current && !reducedMotionRef.current) {
        wake();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      stopLoop();
    };
    const handleContextRestored = () => {
      if (isVisibleRef.current) wake();
    };
    canvas.addEventListener("webglcontextlost", handleContextLost, false);
    canvas.addEventListener("webglcontextrestored", handleContextRestored, false);

    wakeRef.current = wake;
    drawCurrentFrame(performance.now());

    return () => {
      wakeRef.current = null;
      stopLoop();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      observer.disconnect();
      if (quadBuffer) gl.deleteBuffer(quadBuffer);
      gl.deleteProgram(program);
      if (!canvas.isConnected) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }, []);

  return <canvas ref={canvasRef} className={styles["showcase-plate-shader"]} aria-hidden="true" />;
}
