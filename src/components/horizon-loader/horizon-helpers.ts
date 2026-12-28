function buildBellCurveSegment(
  edgeY: number,
  curveY: number,
  spread: number,
): {
  edge: string;
  curve: string;
} {
  const s = Math.min(Math.max(spread, 0), 1);
  const outer = 62 + s * 28;
  const inner = 56 + s * 24;
  const e = edgeY.toFixed(2);
  const c = curveY.toFixed(2);
  const rOut = outer.toFixed(2);
  const rIn = inner.toFixed(2);
  const lIn = (100 - inner).toFixed(2);
  const lOut = (100 - outer).toFixed(2);
  return {
    edge: e,
    curve: `L 100 ${e} C ${rOut} ${e} ${rIn} ${c} 50 ${c} C ${lIn} ${c} ${lOut} ${e} 0 ${e}`,
  };
}

// Living bell-shouldered horizon arch: overscans x (-18..118) & top (-28) for clean edge coverage
export function buildArcCurtainPath(edgeY: number, curveY: number, spread = 0.5): string {
  const { edge, curve } = buildBellCurveSegment(edgeY, curveY, spread);
  return `M -18 -28 L 118 -28 L 118 ${edge} ${curve} L -18 ${edge} Z`;
}

// Open curve hugging the exact bell-shouldered lip for the Gaussian-blurred atmospheric horizon rim
export function buildArcHorizonRimPath(edgeY: number, curveY: number, spread = 0.5): string {
  const { edge, curve } = buildBellCurveSegment(edgeY, curveY, spread);
  return `M 106 ${edge} ${curve} L -6 ${edge}`;
}

// Bottom-anchored bell-shouldered arch rising upward to seal the stage in one continuous upward loop
export function buildArcCloseUpPath(edgeY: number, curveY: number, spread = 0.5): string {
  const { edge, curve } = buildBellCurveSegment(edgeY, curveY, spread);
  return `M -18 128 L 118 128 L 118 ${edge} ${curve} L -18 ${edge} Z`;
}

// Tailored waisted cubic curtain halves with independent vertical waist focal point (`waistY`)
export function buildVelvetLeftPath(
  edgeX: number,
  curveX: number,
  spread = 0.5,
  waistY = 50,
): string {
  const s = Math.min(Math.max(spread, 0), 1);
  const w = Math.min(Math.max(waistY, 24), 76);
  const topOut = w * (0.3 + s * 0.34);
  const topIn = w * (0.66 + s * 0.16);
  const botSpan = 100 - w;
  const botIn = w + botSpan * (0.34 - s * 0.16);
  const botOut = w + botSpan * (0.7 - s * 0.34);
  const e = edgeX.toFixed(2);
  const c = curveX.toFixed(2);
  return `M -2 -2 L ${e} -2 L ${e} 0 C ${e} ${topOut.toFixed(2)} ${c} ${topIn.toFixed(2)} ${c} ${w.toFixed(2)} C ${c} ${botIn.toFixed(2)} ${e} ${botOut.toFixed(2)} ${e} 100 L ${e} 102 L -2 102 Z`;
}

export function buildVelvetRightPath(
  edgeX: number,
  curveX: number,
  spread = 0.5,
  waistY = 50,
): string {
  const s = Math.min(Math.max(spread, 0), 1);
  const w = Math.min(Math.max(waistY, 24), 76);
  const topOut = w * (0.3 + s * 0.34);
  const topIn = w * (0.66 + s * 0.16);
  const botSpan = 100 - w;
  const botIn = w + botSpan * (0.34 - s * 0.16);
  const botOut = w + botSpan * (0.7 - s * 0.34);
  const e = edgeX.toFixed(2);
  const c = curveX.toFixed(2);
  return `M ${e} -2 L 102 -2 L 102 102 L ${e} 102 L ${e} 100 C ${e} ${botOut.toFixed(2)} ${c} ${botIn.toFixed(2)} ${c} ${w.toFixed(2)} C ${c} ${topIn.toFixed(2)} ${e} ${topOut.toFixed(2)} ${e} 0 Z`;
}

export function preloadImage(url: string): Promise<void> {
  if (!url) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const img = new Image();
    img.src = url;
    if (img.decode) {
      img.decode().then(resolve).catch(resolve);
    } else {
      img.onload = () => resolve();
      img.onerror = () => resolve();
    }
  });
}
