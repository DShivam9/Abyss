"use client";

import { useEffect, useRef } from "react";
import {
  PLATE_FRAGMENT_SHADER,
  PLATE_VERTEX_SHADER,
  PlateShaderPalette,
  resolvePlatePalette,
} from "./plate-shader";
import styles from "./styles.module.css";

interface PlateShaderCanvasProps {
  itemId: string;
  accentColor: string;
  isVisible: boolean;
  prefersReducedMotion: boolean;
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
      // Snap straight to the newly opened item's palette so it never flashes the previous closed item
      if (wasHidden) snapNextFrameRef.current = true;
      wakeRef.current?.();
    }
  }, [isVisible, itemId, accentColor]);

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

    const posLoc = gl.getAttribLocation(program, "aPosition");
    const timeLoc = gl.getUniformLocation(program, "uTime");
    const resLoc = gl.getUniformLocation(program, "uResolution");
    const baseLoc = gl.getUniformLocation(program, "uColorBase");
    const midLoc = gl.getUniformLocation(program, "uColorMid");
    const lightLoc = gl.getUniformLocation(program, "uColorLight");
    const weightsLoc = gl.getUniformLocation(program, "uModeWeights");

    const curBase: [number, number, number] = [...targetPaletteRef.current.base];
    const curMid: [number, number, number] = [...targetPaletteRef.current.mid];
    const curLight: [number, number, number] = [...targetPaletteRef.current.light];
    const curWeights: [number, number, number, number] = [...targetPaletteRef.current.weights];

    const resize = () => {
      // Soft matte-grain shader renders at 1x CSS pixels (4x fewer GPU fragments, crisp 35mm grain)
      const cssW = canvas.clientWidth || canvas.parentElement?.offsetWidth || 620;
      const cssH = canvas.clientHeight || canvas.parentElement?.offsetHeight || 200;
      const width = Math.max(1, Math.round(cssW));
      const height = Math.max(1, Math.round(cssH));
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

      lerpVec3(curBase, target.base, blend);
      lerpVec3(curMid, target.mid, blend);
      lerpVec3(curLight, target.light, blend);
      for (let i = 0; i < 4; i++) {
        curWeights[i] += (target.weights[i] - curWeights[i]) * blend;
      }

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      gl.uniform1f(timeLoc, elapsed);
      gl.uniform2f(resLoc, canvas.width, canvas.height);
      gl.uniform3f(baseLoc, curBase[0], curBase[1], curBase[2]);
      gl.uniform3f(midLoc, curMid[0], curMid[1], curMid[2]);
      gl.uniform3f(lightLoc, curLight[0], curLight[1], curLight[2]);
      gl.uniform4f(weightsLoc, curWeights[0], curWeights[1], curWeights[2], curWeights[3]);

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

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      stopLoop();
    };
    const handleContextRestored = () => {
      if (isVisibleRef.current) wake();
    };
    canvas.addEventListener("webglcontextlost", handleContextLost, false);
    canvas.addEventListener("webglcontextrestored", handleContextRestored, false);

    wakeRef.current = wake;
    // Pre-warm one frame on mount so GPU pipeline is ready before first click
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
