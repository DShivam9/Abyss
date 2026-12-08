"use client";

import React from "react";

export type BuddyMood =
  | "idle"
  | "sus"
  | "susRight"
  | "happy"
  | "watery"
  | "squish"
  | "dizzy"
  | "stars"
  | "wink"
  | "proud"
  | "curious"
  | "sleepy"
  | "deepSleep"
  | "caught"
  | "wipe"
  | "held";

interface AgentBuddyFaceProps {
  mood: BuddyMood;
  isBlinking: boolean;
  inkColor: string;
  blushColor: string;
}

/**
 * Rigged SVG face with persistent animated layers so mood transitions glide smoothly
 * instead of hard-snapping between static frames. Memoized so rAF physics never re-renders it.
 */
export const AgentBuddyFace = React.memo(function AgentBuddyFace({
  mood,
  isBlinking,
  inkColor,
  blushColor,
}: AgentBuddyFaceProps) {
  const isSleeping = mood === "sleepy" || mood === "deepSleep";
  const showBlush =
    mood === "happy" ||
    mood === "watery" ||
    mood === "stars" ||
    mood === "proud" ||
    mood === "wink" ||
    mood === "caught" ||
    mood === "wipe" ||
    isSleeping;

  const isSpecialEyes =
    mood === "happy" ||
    mood === "squish" ||
    mood === "wipe" ||
    mood === "dizzy" ||
    mood === "stars" ||
    isSleeping;

  // Smooth eyebrow transforms per mood (sus = left brow up; susRight = right brow up!)
  const leftBrowStyle: React.CSSProperties =
    mood === "sus"
      ? { opacity: 1, transform: "translate(-1px, -7px) rotate(-14deg)" }
      : mood === "susRight"
        ? { opacity: 1, transform: "translate(-1px, 4px) rotate(-10deg)" }
        : mood === "watery"
          ? { opacity: 0.85, transform: "translate(-1px, -2px) rotate(-18deg)" }
          : mood === "curious"
            ? { opacity: 0.9, transform: "translate(0px, -3px) rotate(-6deg)" }
            : mood === "proud"
              ? { opacity: 0.75, transform: "translate(0px, -2px) rotate(6deg)" }
              : { opacity: 0, transform: "translate(0px, 2px) rotate(0deg)" };

  const rightBrowStyle: React.CSSProperties =
    mood === "sus"
      ? { opacity: 1, transform: "translate(1px, 4px) rotate(10deg)" }
      : mood === "susRight"
        ? { opacity: 1, transform: "translate(1px, -7px) rotate(14deg)" }
        : mood === "watery"
          ? { opacity: 0.85, transform: "translate(1px, -2px) rotate(18deg)" }
          : mood === "curious"
            ? { opacity: 0.9, transform: "translate(0px, -1px) rotate(4deg)" }
            : mood === "proud"
              ? { opacity: 0.75, transform: "translate(0px, -2px) rotate(-6deg)" }
              : { opacity: 0, transform: "translate(0px, 2px) rotate(0deg)" };

  // Smooth eye vertical squash for blinking, asymmetric sus/susRight squint, watery/caught enlargement, wink
  const leftEyeScaleY = isBlinking
    ? 0.08
    : mood === "sleepy"
      ? 0.24
      : mood === "watery" || mood === "held" || mood === "caught"
        ? 1.2
        : mood === "sus"
          ? 1.06
          : mood === "susRight"
            ? 0.42
            : mood === "curious"
              ? 1.08
              : 1;

  const rightEyeScaleY =
    mood === "wink"
      ? 0.1
      : isBlinking
        ? 0.08
        : mood === "sleepy"
          ? 0.24
          : mood === "watery" || mood === "held" || mood === "caught"
            ? 1.2
            : mood === "sus"
              ? 0.42
              : mood === "susRight"
                ? 1.06
                : mood === "curious"
                  ? 1.08
                  : 1;

  const eyeScaleX = mood === "watery" || mood === "held" || mood === "caught" ? 1.16 : 1;

  // Mouth path morphs smoothly via opacity/scale layers
  const mouthKey =
    mood === "happy" || mood === "proud"
      ? "smileBig"
      : mood === "stars"
        ? "grin"
        : mood === "sus" || mood === "susRight"
          ? "smirk"
          : mood === "watery"
            ? "pout"
            : mood === "squish" || mood === "wipe"
              ? "cat"
              : mood === "dizzy"
                ? "wavy"
                : isSleeping
                  ? "sleepMouth"
                  : mood === "curious" || mood === "held" || mood === "caught"
                    ? "ooh"
                    : mood === "wink"
                      ? "winkSmile"
                      : "idle";

  return (
    <svg className="buddy-face-svg" viewBox="0 0 120 84" fill="none" aria-hidden="true">
      {/* Rosy cheeks */}
      <g className={`buddy-layer ${showBlush ? "is-on" : ""}`}>
        <ellipse cx="20" cy="54" rx="10.5" ry="5.5" fill={blushColor} opacity="0.54" />
        <ellipse cx="100" cy="54" rx="10.5" ry="5.5" fill={blushColor} opacity="0.54" />
      </g>

      {/* Expressive Eyebrows (persistent, smoothly transformed) */}
      <g className="buddy-brow buddy-brow-l" style={leftBrowStyle}>
        <path
          d="M 22 21 Q 34 15 47 21"
          stroke={inkColor}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </g>
      <g className="buddy-brow buddy-brow-r" style={rightBrowStyle}>
        <path
          d="M 73 21 Q 86 15 98 21"
          stroke={inkColor}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </g>

      {/* BASE TRACKING EYES (idle, sus, watery, wink, proud, curious) */}
      <g className={`buddy-layer ${!isSpecialEyes ? "is-on" : ""}`}>
        {/* Left eye */}
        <g
          className="buddy-eye-rig buddy-eye-l"
          style={{ transform: `scale(${eyeScaleX}, ${leftEyeScaleY})` }}
        >
          <ellipse cx="36" cy="38" rx="11.2" ry="12.6" fill={inkColor} />
          <g className="buddy-pupil-rig">
            <circle
              cx="32"
              cy="33"
              r={mood === "watery" ? 4.8 : 3.7}
              fill="#ffffff"
              className="buddy-catchlight"
            />
            <circle cx="40" cy="41.5" r={mood === "watery" ? 2.2 : 1.5} fill="#ffffff" opacity="0.85" />
          </g>
          {/* Shimmering watery tear rim */}
          <path
            className={`buddy-tear-layer ${mood === "watery" ? "is-on" : ""}`}
            d="M 26 44 Q 36 52 46 44 Q 36 48 26 44 Z"
            fill="#d9f4ff"
          />
        </g>

        {/* Right eye */}
        <g
          className="buddy-eye-rig buddy-eye-r"
          style={{ transform: `scale(${eyeScaleX}, ${rightEyeScaleY})` }}
        >
          <ellipse cx="84" cy="38" rx="11.2" ry="12.6" fill={inkColor} />
          <g className="buddy-pupil-rig">
            <circle
              cx="80"
              cy="33"
              r={mood === "watery" ? 4.8 : 3.7}
              fill="#ffffff"
              className="buddy-catchlight"
            />
            <circle cx="88" cy="41.5" r={mood === "watery" ? 2.2 : 1.5} fill="#ffffff" opacity="0.85" />
          </g>
          <path
            className={`buddy-tear-layer ${mood === "watery" ? "is-on" : ""}`}
            d="M 74 44 Q 84 52 94 44 Q 84 48 74 44 Z"
            fill="#d9f4ff"
          />
        </g>
      </g>

      {/* SPECIAL EYE OVERLAYS (smoothly cross-faded + scaled) */}
      <g
        className={`buddy-layer buddy-pop-layer ${mood === "happy" ? "is-on" : ""}`}
        stroke={inkColor}
        strokeWidth="4.6"
        strokeLinecap="round"
        fill="none"
      >
        <path d="M 24 41 Q 36 25 48 41" />
        <path d="M 72 41 Q 84 25 96 41" />
      </g>

      <g
        className={`buddy-layer buddy-pop-layer ${mood === "squish" || mood === "wipe" ? "is-on" : ""}`}
        stroke={inkColor}
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M 27 30 L 44 39 L 27 48" />
        <path d="M 93 30 L 76 39 L 93 48" />
      </g>

      <g className={`buddy-layer buddy-pop-layer ${mood === "dizzy" ? "is-on" : ""}`}>
        <g className="buddy-spiral-left">
          <path
            d="M 36 39 m 0 -2 a 2 2 0 1 1 -2 2 a 4.5 4.5 0 1 1 4.5 4.5 a 7.5 7.5 0 1 1 -7.5 -7.5 a 10.5 10.5 0 1 1 10.5 10.5"
            stroke={inkColor}
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
        </g>
        <g className="buddy-spiral-right">
          <path
            d="M 84 39 m 0 -2 a 2 2 0 1 1 -2 2 a 4.5 4.5 0 1 1 4.5 4.5 a 7.5 7.5 0 1 1 -7.5 -7.5 a 10.5 10.5 0 1 1 10.5 10.5"
            stroke={inkColor}
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </g>

      <g
        fill={inkColor}
        className={`buddy-layer buddy-pop-layer ${mood === "stars" ? "is-on" : ""}`}
      >
        <path d="M 36 23 L 39.5 34.5 L 51 38 L 39.5 41.5 L 36 53 L 32.5 41.5 L 21 38 L 32.5 34.5 Z" />
        <path d="M 84 23 L 87.5 34.5 L 99 38 L 87.5 41.5 L 84 53 L 80.5 41.5 L 69 38 L 80.5 34.5 Z" />
        <circle cx="33" cy="35" r="2.2" fill="#ffffff" />
        <circle cx="81" cy="35" r="2.2" fill="#ffffff" />
      </g>

      {/* Peaceful downward-curved closed sleeping eyelids (∪ ∪) + floating z z z */}
      <g className={`buddy-layer ${isSleeping ? "is-on" : ""}`}>
        <path
          d="M 24 37 Q 36 48 48 37"
          stroke={inkColor}
          strokeWidth="3.8"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 72 37 Q 84 48 96 37"
          stroke={inkColor}
          strokeWidth="3.8"
          strokeLinecap="round"
          fill="none"
        />
        <text x="96" y="16" className="buddy-zzz is-z1" fill={inkColor}>
          z
        </text>
        <text x="106" y="8" className="buddy-zzz is-z2" fill={inkColor}>
          z
        </text>
        <text x="114" y="0" className="buddy-zzz is-z3" fill={inkColor}>
          z
        </text>
      </g>

      {/* SMOOTH CROSS-FADED MOUTHS */}
      <g className={`buddy-layer ${mouthKey === "idle" ? "is-on" : ""}`}>
        <path
          d="M 53 57 Q 60 63 67 57"
          stroke={inkColor}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
      </g>

      <g className={`buddy-layer ${mouthKey === "smileBig" ? "is-on" : ""}`}>
        <path
          d="M 49 55 Q 60 68 71 55"
          stroke={inkColor}
          strokeWidth="3.8"
          strokeLinecap="round"
        />
      </g>

      <g className={`buddy-layer ${mouthKey === "winkSmile" ? "is-on" : ""}`}>
        <path
          d="M 51 58 Q 61 65 71 55"
          stroke={inkColor}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
      </g>

      <g className={`buddy-layer ${mouthKey === "smirk" ? "is-on" : ""}`}>
        <path
          d="M 52 59 Q 62 60 69 55"
          stroke={inkColor}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
      </g>

      <g className={`buddy-layer ${mouthKey === "pout" ? "is-on" : ""}`}>
        <path
          d="M 53 63 Q 60 56 67 63"
          stroke={inkColor}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </g>

      <g className={`buddy-layer ${mouthKey === "cat" ? "is-on" : ""}`}>
        <path
          d="M 50 58 Q 55 64 60 58 Q 65 64 70 58"
          stroke={inkColor}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
      </g>

      <g className={`buddy-layer ${mouthKey === "wavy" ? "is-on" : ""}`}>
        <path
          d="M 49 60 Q 54.5 55 60 60 Q 65.5 65 71 60"
          stroke={inkColor}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
      </g>

      <g className={`buddy-layer ${mouthKey === "ooh" ? "is-on" : ""}`}>
        <ellipse cx="60" cy="60" rx="4.5" ry="5.5" fill={inkColor} />
      </g>

      {/* Cozy breathing sleep mouth + glistening drool teardrop in deepSleep */}
      <g className={`buddy-layer ${mouthKey === "sleepMouth" ? "is-on" : ""}`}>
        <ellipse cx="60" cy="59" rx="4.2" ry="3.2" fill={inkColor} className="buddy-sleep-mouth" />
      </g>

      {/* Drool stays briefly on chin when startled ("caught"), then flings away during "wipe"! */}
      <g className={`buddy-layer ${mood === "deepSleep" || mood === "caught" ? "is-on" : ""}`}>
        <g className={`buddy-drool-drop ${mood === "caught" ? "is-caught" : ""}`}>
          <path
            d="M 63.2 60.5 C 63.2 60.5, 67.2 68.5, 67.2 73.2 C 67.2 76.2, 65.2 78.2, 63.0 78.2 C 60.8 78.2, 59.0 76.2, 59.0 73.2 C 59.0 68.5, 63.2 60.5, 63.2 60.5 Z"
            fill="#d9f4ff"
            opacity="0.9"
          />
          <ellipse cx="61.6" cy="72.4" rx="1.1" ry="2.2" fill="#ffffff" opacity="0.95" />
        </g>
      </g>

      <g className={`buddy-layer ${mouthKey === "grin" ? "is-on" : ""}`}>
        <path d="M 49 55 Q 60 69 71 55 Z" fill={inkColor} />
      </g>
    </svg>
  );
});
