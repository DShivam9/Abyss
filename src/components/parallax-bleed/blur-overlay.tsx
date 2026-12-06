import type { BleedBlurVariant } from "./config";

interface BlurOverlayProps {
  blurDepth: number;
  blurVariant: BleedBlurVariant;
}

const PROGRESSIVE_LAYERS = [
  { blur: "1px", mask: "linear-gradient(to top, transparent 60%, #000 100%)", zIndex: 1 },
  {
    blur: "4px",
    mask: "linear-gradient(to top, transparent 30%, #000 75%, transparent 100%)",
    zIndex: 2,
  },
  { blur: "10px", mask: "linear-gradient(to top, #000 0%, #000 35%, transparent 70%)", zIndex: 3 },
] as const;

export const BlurOverlay = ({ blurDepth, blurVariant }: BlurOverlayProps) => {
  return (
    <>
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter
            id="bleed-glass-displacement"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.018 0.006"
              numOctaves={2}
              result="warpNoise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="warpNoise"
              scale={16}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>

          <filter
            id="bleed-caustic-displacement"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="turbulence"
              baseFrequency="0.03 0.015"
              numOctaves={3}
              result="wave"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="wave"
              scale={22}
              xChannelSelector="G"
              yChannelSelector="R"
            />
          </filter>

          <filter
            id="bleed-louver-bulge"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.008 0.2"
              numOctaves={1}
              result="louverNoise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="louverNoise"
              scale={2.5}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>

          <filter
            id="bleed-thermal-displacement"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.06 0.03"
              numOctaves={3}
              result="heat"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="heat"
              scale={10}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      <div
        className="absolute inset-x-0 bottom-[-40px] pointer-events-none z-20 overflow-hidden"
        style={{ height: `${blurDepth}px` }}
      >
        {blurVariant === "refractive" && (
          <div
            className="absolute inset-0 pointer-events-none z-0"
            style={{
              backdropFilter: "url(#bleed-glass-displacement) blur(1.5px)",
              WebkitBackdropFilter: "url(#bleed-glass-displacement) blur(1.5px)",
              maskImage: "linear-gradient(to top, #000 0%, #000 45%, transparent 85%)",
              WebkitMaskImage: "linear-gradient(to top, #000 0%, #000 45%, transparent 85%)",
            }}
          />
        )}

        {blurVariant === "liquid" && (
          <div
            className="absolute inset-0 pointer-events-none z-0"
            style={{
              backdropFilter: "url(#bleed-caustic-displacement) blur(2px)",
              WebkitBackdropFilter: "url(#bleed-caustic-displacement) blur(2px)",
              maskImage: "linear-gradient(to top, #000 0%, #000 40%, transparent 80%)",
              WebkitMaskImage: "linear-gradient(to top, #000 0%, #000 40%, transparent 80%)",
            }}
          />
        )}

        {blurVariant === "crt" && (
          <div
            className="absolute inset-0 pointer-events-none z-[9]"
            style={{
              backdropFilter:
                "url(#bleed-louver-bulge) contrast(1.55) brightness(1.22) saturate(1.1)",
              WebkitBackdropFilter:
                "url(#bleed-louver-bulge) contrast(1.55) brightness(1.22) saturate(1.1)",
              maskImage:
                "repeating-linear-gradient(to bottom, #000 0px, #000 3px, transparent 3px, transparent 5px), linear-gradient(to top, #000 0%, transparent 85%)",
              WebkitMaskImage:
                "repeating-linear-gradient(to bottom, #000 0px, #000 3px, transparent 3px, transparent 5px), linear-gradient(to top, #000 0%, transparent 85%)",
              maskComposite: "intersect",
              WebkitMaskComposite: "destination-in",
            }}
          />
        )}

        {blurVariant === "thermal" && (
          <div
            className="absolute inset-0 pointer-events-none z-0"
            style={{
              backdropFilter: "url(#bleed-thermal-displacement) blur(1px)",
              WebkitBackdropFilter: "url(#bleed-thermal-displacement) blur(1px)",
              maskImage: "linear-gradient(to top, #000 0%, #000 40%, transparent 80%)",
              WebkitMaskImage: "linear-gradient(to top, #000 0%, #000 40%, transparent 80%)",
            }}
          />
        )}

        {PROGRESSIVE_LAYERS.map((layer) => (
          <div
            key={layer.zIndex}
            className="absolute inset-0 pointer-events-none"
            style={{
              zIndex: layer.zIndex,
              backdropFilter: `blur(${layer.blur})`,
              WebkitBackdropFilter: `blur(${layer.blur})`,
              maskImage: layer.mask,
              WebkitMaskImage: layer.mask,
            }}
          />
        ))}
      </div>
    </>
  );
};
