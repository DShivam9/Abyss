"use client";

import React, { useEffect, useRef } from "react";

import { AMBIENT_FRAGMENT_SHADER, AMBIENT_VERTEX_SHADER } from "./ambient-shaders";

export type AmbientBackdrop = "beams" | "pillars" | "caustics";

const BACKDROP_INDEX: Record<AmbientBackdrop, number> = {
  beams: 0,
  pillars: 1,
  caustics: 2,
};

const RENDER_SCALE = 0.65;
const INTRO_BLOOM_SEC = 1.35;
const SWITCH_FADE_OUT_SEC = 0.38;
const SWITCH_FADE_IN_SEC = 0.55;

interface AmbientFluidCanvasProps {
  backdrop?: AmbientBackdrop;
}

export const AmbientFluidCanvas = React.memo(function AmbientFluidCanvas({
  backdrop = "beams",
}: AmbientFluidCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const desiredSceneRef = useRef<number>(BACKDROP_INDEX[backdrop]);
  const redrawReducedRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    desiredSceneRef.current = BACKDROP_INDEX[backdrop];
    redrawReducedRef.current?.();
  }, [backdrop]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl =
      canvas.getContext("webgl", {
        powerPreference: "low-power",
        antialias: false,
        depth: false,
      }) || (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);
    if (!gl) return;

    const createShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = createShader(gl.VERTEX_SHADER, AMBIENT_VERTEX_SHADER);
    const fs = createShader(gl.FRAGMENT_SHADER, AMBIENT_FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const aPos = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "u_resolution");
    const uMouse = gl.getUniformLocation(program, "u_mouse");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uScroll = gl.getUniformLocation(program, "u_scroll");
    const uFade = gl.getUniformLocation(program, "u_fade");
    const uTheme = gl.getUniformLocation(program, "u_theme");
    const uScene = gl.getUniformLocation(program, "u_scene");

    let maxScroll = 1;
    const updateMaxScroll = () => {
      maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    };

    const resize = () => {
      const w = Math.max(1, Math.floor(window.innerWidth * RENDER_SCALE));
      const h = Math.max(1, Math.floor(window.innerHeight * RENDER_SCALE));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      updateMaxScroll();
    };
    resize();

    const scrollResizeObserver = new ResizeObserver(updateMaxScroll);
    scrollResizeObserver.observe(document.documentElement);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let targetTheme = document.documentElement.getAttribute("data-theme") === "light" ? 1.0 : 0.0;
    let smoothTheme = targetTheme;

    let mouseX = 0.5;
    let mouseY = 0.5;
    let smoothMouseX = mouseX;
    let smoothMouseY = mouseY;
    let targetScroll = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
    let smoothScroll = targetScroll;
    let lastTime = performance.now();
    let elapsedTime = 0;
    let activeScene = desiredSceneRef.current;
    let fadeLevel = reducedMotion ? 1.0 : 0.0;
    let isInitialBloom = !reducedMotion;
    let animId: number | null = null;

    const drawFrame = (fade: number) => {
      const eased = fade * fade * (3 - 2 * fade);
      gl.useProgram(program);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, smoothMouseX, smoothMouseY);
      gl.uniform1f(uTime, elapsedTime);
      gl.uniform1f(uScroll, smoothScroll);
      gl.uniform1f(uFade, eased);
      gl.uniform1f(uTheme, smoothTheme);
      gl.uniform1f(uScene, activeScene);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    redrawReducedRef.current = () => {
      if (!reducedMotion) return;
      activeScene = desiredSceneRef.current;
      drawFrame(1.0);
    };

    const themeObserver = new MutationObserver(() => {
      targetTheme = document.documentElement.getAttribute("data-theme") === "light" ? 1.0 : 0.0;
      if (reducedMotion) {
        smoothTheme = targetTheme;
        drawFrame(1.0);
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const onMouseMove = (event: MouseEvent) => {
      const vw = Math.max(window.innerWidth, 1);
      const vh = Math.max(window.innerHeight, 1);
      mouseX = event.clientX / vw;
      mouseY = 1 - event.clientY / vh;
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    const onScroll = () => {
      targetScroll = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const render = (now: number) => {
      animId = null;
      if (document.hidden || reducedMotion) return;

      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
      lastTime = now;
      elapsedTime += dt;

      // Smooth cinematic dip-to-dark when toggling between Diagonal Beams and Pillar Beams
      if (activeScene !== desiredSceneRef.current) {
        isInitialBloom = false;
        fadeLevel = Math.max(0, fadeLevel - dt / SWITCH_FADE_OUT_SEC);
        if (fadeLevel <= 0.001) {
          activeScene = desiredSceneRef.current;
        }
      } else if (fadeLevel < 1.0) {
        const riseDuration = isInitialBloom ? INTRO_BLOOM_SEC : SWITCH_FADE_IN_SEC;
        fadeLevel = Math.min(1.0, fadeLevel + dt / riseDuration);
        if (fadeLevel >= 1.0) isInitialBloom = false;
      }

      smoothMouseX += (mouseX - smoothMouseX) * (1 - Math.exp(-4.0 * dt));
      smoothMouseY += (mouseY - smoothMouseY) * (1 - Math.exp(-4.0 * dt));
      smoothScroll += (targetScroll - smoothScroll) * (1 - Math.exp(-4.5 * dt));
      smoothTheme += (targetTheme - smoothTheme) * (1 - Math.exp(-5.0 * dt));

      drawFrame(fadeLevel);
      animId = requestAnimationFrame(render);
    };

    const syncPlayback = () => {
      if (reducedMotion) {
        smoothTheme = targetTheme;
        activeScene = desiredSceneRef.current;
        drawFrame(1.0);
        return;
      }
      if (document.hidden) {
        if (animId !== null) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      } else if (animId === null) {
        lastTime = performance.now();
        animId = requestAnimationFrame(render);
      }
    };

    const handleResize = () => {
      resize();
      if (reducedMotion) drawFrame(1.0);
    };
    window.addEventListener("resize", handleResize, { passive: true });
    document.addEventListener("visibilitychange", syncPlayback);

    syncPlayback();

    return () => {
      redrawReducedRef.current = null;
      if (animId !== null) cancelAnimationFrame(animId);
      document.removeEventListener("visibilitychange", syncPlayback);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("scroll", onScroll);
      scrollResizeObserver.disconnect();
      themeObserver.disconnect();
      gl.deleteBuffer(posBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return <canvas ref={canvasRef} id="ambientCanvas" aria-hidden="true" />;
});
