"use client";

import React, { useEffect, useRef } from "react";

export function AmbientFluidCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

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

    const vsSource = `
      attribute vec2 a_position;
      void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    const fsSource = `
      precision highp float;
      uniform vec2 u_resolution;
      uniform vec2 u_mouse;
      uniform float u_time;
      uniform float u_scroll;
      uniform float u_scroll_vel;
      uniform float u_intro;
      uniform float u_theme;

      vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

      float snoise(vec2 v) {
        const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
        vec2 i  = floor(v + dot(v, C.yy));
        vec2 x0 = v - i + dot(i, C.xx);
        vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
        vec4 x12 = x0.xyxy + C.xxzz;
        x12.xy -= i1;
        i = mod289(i);
        vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
        vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
        m = m*m;
        m = m*m;
        vec3 x = 2.0 * fract(p * C.www) - 1.0;
        vec3 h = abs(x) - 0.5;
        vec3 ox = floor(x + 0.5);
        vec3 a0 = x - ox;
        m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
        vec3 g;
        g.x  = a0.x  * x0.x  + h.x  * x0.y;
        g.yz = a0.yz * x12.xz + h.yz * x12.yw;
        return 130.0 * dot(m, g);
      }

      void main() {
        vec2 st = gl_FragCoord.xy / u_resolution.xy;
        float aspect = u_resolution.x / u_resolution.y;

        vec2 mouse = u_mouse / u_resolution.xy;
        float dx = (st.x - mouse.x) * aspect;
        float dy = (st.y - mouse.y);
        float mouseDist = sqrt(dx * dx + dy * dy * 2.5);
        float mouseSwell = exp(-mouseDist * 1.8) * 0.22;

        float t = u_time * 0.26;
        float waveA = snoise(vec2(st.x * 1.6 + t * 0.45, t * 0.25)) * 0.14;
        float waveB = snoise(vec2(st.x * 3.2 - t * 0.35, st.y * 1.4 + t * 0.2)) * 0.08;
        float waveC = snoise(vec2(st.x * 5.0 + t * 0.6, t * 0.35)) * 0.04;

        float submergeRise = u_scroll * 0.88 + u_scroll_vel * 0.12;
        float baseHorizon = mix(-0.18, 0.28, u_intro);
        float activeWaves = (waveA + waveB + waveC + mouseSwell) * u_intro;
        float horizon = baseHorizon + activeWaves + submergeRise;

        float blend = smoothstep(horizon + 0.40, horizon - 0.25, st.y);
        float swirl = snoise(vec2(st.x * 2.2 - t * 0.18, st.y * 2.2 + t * 0.12)) * 0.15;
        blend = clamp(blend + swirl * blend * (1.0 - blend * 0.6), 0.0, 1.0) * u_intro;

        vec3 dVoid      = vec3(0.031, 0.031, 0.031); // #080808
        vec3 dCharcoal  = vec3(0.090, 0.090, 0.090); // #171717
        vec3 dGraphite  = vec3(0.165, 0.165, 0.165); // #2a2a2a
        vec3 dFloor     = vec3(0.125, 0.125, 0.125); // #202020

        vec3 lVoid      = vec3(0.988, 0.988, 0.986); // #fcfcfb
        vec3 lCharcoal  = vec3(0.950, 0.950, 0.948); // #f2f2f1
        vec3 lGraphite  = vec3(0.905, 0.905, 0.902); // #e7e7e6
        vec3 lFloor     = vec3(0.930, 0.930, 0.928); // #ededea

        vec3 cVoid     = mix(dVoid, lVoid, u_theme);
        vec3 cCharcoal = mix(dCharcoal, lCharcoal, u_theme);
        vec3 cGraphite = mix(dGraphite, lGraphite, u_theme);
        vec3 cFloor    = mix(dFloor, lFloor, u_theme);

        vec3 col = mix(cVoid, cCharcoal, smoothstep(0.0, 0.45, blend));
        col = mix(col, cGraphite, smoothstep(0.35, 0.85, blend));
        col = mix(col, cFloor, smoothstep(0.85, 1.0, blend));

        float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        col += (dither - 0.5) * (1.6 / 255.0);

        gl_FragColor = vec4(col, 1.0);
      }
    `;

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

    const vs = createShader(gl.VERTEX_SHADER, vsSource);
    const fs = createShader(gl.FRAGMENT_SHADER, fsSource);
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
    const uScrollVel = gl.getUniformLocation(program, "u_scroll_vel");
    const uIntro = gl.getUniformLocation(program, "u_intro");
    const uTheme = gl.getUniformLocation(program, "u_theme");

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.floor(window.innerWidth * dpr);
      const h = Math.floor(window.innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    let targetTheme =
      document.body.classList.contains("light-theme") ||
      document.documentElement.getAttribute("data-theme") === "light"
        ? 1.0
        : 0.0;
    let smoothTheme = targetTheme;

    const themeObserver = new MutationObserver(() => {
      const isLight =
        document.body.classList.contains("light-theme") ||
        document.documentElement.getAttribute("data-theme") === "light";
      targetTheme = isLight ? 1.0 : 0.0;
    });
    themeObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });

    let mouseX = window.innerWidth * 0.5;
    let mouseY = window.innerHeight * 0.3;
    let smoothMouseX = mouseX;
    let smoothMouseY = mouseY;
    let targetScroll = 0;
    let smoothScroll = 0;
    let scrollVel = 0;
    let lastScrollY = window.scrollY;
    let lastTime = performance.now();
    let elapsedTime = 0;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = window.innerHeight - e.clientY;
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    const onScroll = () => {
      const gate = document.getElementById("heroSection");
      const gateHeight = gate ? gate.offsetHeight : window.innerHeight * 0.9;
      targetScroll = Math.min(Math.max(window.scrollY / (gateHeight * 0.85), 0), 1);
      const deltaY = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      scrollVel += deltaY * 0.0014;
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const drawFrame = () => {
      gl.useProgram(program);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, smoothMouseX, smoothMouseY);
      gl.uniform1f(uTime, elapsedTime);
      gl.uniform1f(uScroll, smoothScroll);
      gl.uniform1f(uScrollVel, scrollVel);
      gl.uniform1f(uIntro, intro);
      gl.uniform1f(uTheme, smoothTheme);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let animId: number | null = null;
    let intro = reducedMotion ? 1.0 : 0.0;

    const render = (now: number) => {
      animId = null;
      if (document.hidden || reducedMotion) return;

      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.1);
      lastTime = now;
      elapsedTime += dt;

      if (intro < 1.0) {
        intro = Math.min(intro + dt * 0.55, 1.0);
      }

      smoothMouseX += (mouseX - smoothMouseX) * (1 - Math.exp(-6.0 * dt));
      smoothMouseY += (mouseY - smoothMouseY) * (1 - Math.exp(-6.0 * dt));
      smoothScroll += (targetScroll - smoothScroll) * (1 - Math.exp(-4.5 * dt));
      scrollVel *= Math.exp(-4.0 * dt);
      smoothTheme += (targetTheme - smoothTheme) * (1 - Math.exp(-5.0 * dt));

      drawFrame();
      animId = requestAnimationFrame(render);
    };

    const syncPlayback = () => {
      if (reducedMotion) {
        smoothTheme = targetTheme;
        drawFrame();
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

    const themeSync = new MutationObserver(() => {
      if (reducedMotion) {
        smoothTheme = targetTheme;
        drawFrame();
      }
    });
    themeSync.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    themeSync.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });

    const handleResize = () => {
      resize();
      if (reducedMotion) drawFrame();
    };
    window.removeEventListener("resize", resize);
    window.addEventListener("resize", handleResize, { passive: true });
    document.addEventListener("visibilitychange", syncPlayback);

    syncPlayback();

    return () => {
      if (animId !== null) cancelAnimationFrame(animId);
      document.removeEventListener("visibilitychange", syncPlayback);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("scroll", onScroll);
      themeObserver.disconnect();
      themeSync.disconnect();
      gl.deleteBuffer(posBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return <canvas ref={canvasRef} id="ambientCanvas" aria-hidden="true" />;
}
