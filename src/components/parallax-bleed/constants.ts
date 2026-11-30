import type { BleedSection } from "./types";

export const DEFAULT_BLEED_SECTIONS: BleedSection[] = [
  {
    id: "01",
    title: "HORIZON",
    subtitle: "A vast expanse frozen in atmospheric silence.",
    alignClass:
      "inset-y-0 left-0 w-full md:w-3/5 flex flex-col justify-center items-start text-left px-8 md:px-20",
    image: "/components/parallax-bleed/section-01.webp",
  },
  {
    id: "02",
    title: "VOID",
    subtitle: "Surrendering all sound to the weight of shadow.",
    alignClass:
      "inset-y-0 right-0 w-full md:w-3/5 flex flex-col justify-center items-end text-right px-8 md:px-20",
    image: "/components/parallax-bleed/section-02.webp",
  },
  {
    id: "03",
    title: "MONOLITH",
    subtitle: "Standing static through centuries of shifting storm.",
    alignClass:
      "inset-y-0 left-0 w-full md:w-3/5 flex flex-col justify-center items-start text-left px-8 md:px-20",
    image: "/components/parallax-bleed/section-03.webp",
  },
  {
    id: "04",
    title: "ECHO",
    subtitle: "Ripples of light drifting across empty space.",
    alignClass:
      "inset-y-0 right-0 w-full md:w-3/5 flex flex-col justify-center items-end text-right px-8 md:px-20",
    image: "/components/parallax-bleed/section-04.webp",
  },
];

export const BAKED_SCROLL_SPEED = 1.0;
export const BAKED_INERTIAL_DAMPING = 6.0;
export const BAKED_MOUSE_DRIFT = 4;

export const WHEEL_DELTA_SCALE = 0.00045;
export const TOUCH_DELTA_SCALE = 0.001;
export const MAX_DELTA_TIME = 0.05;
export const DEFAULT_FRAME_DELTA = 1 / 60;
export const VELOCITY_DAMPING = 8.0;
export const SETTLE_PROGRESS_EPSILON = 0.0005;
export const SETTLE_VELOCITY_EPSILON = 0.001;
export const TEXT_PARALLAX_PERCENT = 38;
