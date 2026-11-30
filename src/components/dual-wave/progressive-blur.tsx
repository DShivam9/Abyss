export interface DualWaveProgressiveBlurProps {
  maxBlur: number;
}

const EDGE_LAYERS = [
  { blurMultiplier: 1, zIndex: 1, stopStart: "60%", stopMid: "100%", stopEnd: null },
  { blurMultiplier: 3.5, zIndex: 2, stopStart: "30%", stopMid: "70%", stopEnd: "100%" },
  { blurMultiplier: 8, zIndex: 3, stopStart: "0%", stopMid: "35%", stopEnd: "70%" },
] as const;

export const DualWaveProgressiveBlur = ({ maxBlur }: DualWaveProgressiveBlurProps) => {
  if (maxBlur <= 0.1) return null;

  const height = Math.max(60, Math.min(220, maxBlur * 36));
  const blurScale = maxBlur / 2.5;

  const renderEdge = (direction: "to bottom" | "to top", positionClass: string) => (
    <div
      className={`absolute inset-x-0 ${positionClass} pointer-events-none z-30 overflow-hidden`}
      style={{ height: `${height}px` }}
    >
      {EDGE_LAYERS.map((layer) => {
        const blurPx = (layer.blurMultiplier * blurScale).toFixed(2);
        const mask = layer.stopEnd
          ? `linear-gradient(${direction}, transparent ${layer.stopStart}, #000 ${layer.stopMid}, transparent ${layer.stopEnd})`
          : `linear-gradient(${direction}, transparent ${layer.stopStart}, #000 ${layer.stopMid})`;
        return (
          <div
            key={`${direction}-${layer.zIndex}`}
            className="absolute inset-0 pointer-events-none"
            style={{
              zIndex: layer.zIndex,
              backdropFilter: `blur(${blurPx}px)`,
              WebkitBackdropFilter: `blur(${blurPx}px)`,
              maskImage: mask,
              WebkitMaskImage: mask,
            }}
          />
        );
      })}
    </div>
  );

  return (
    <>
      {renderEdge("to bottom", "top-0")}
      {renderEdge("to top", "bottom-0")}
    </>
  );
};
