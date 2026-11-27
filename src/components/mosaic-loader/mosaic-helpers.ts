import { PHASE_EASE_POWER, PHASE_SPLIT_PERCENT, PHASE_SPLIT_RATIO, POSITIONS } from "./constants";
import type { MosaicSlotPosition } from "./types";

export interface MosaicSlotState {
  pos: MosaicSlotPosition;
  spawnDelay: number;
  depthFactor: number;
  isSpawned: boolean;
  currentIndex: number;
  lastSwapTime: number;
  baseSpeed: number;
}

export function getContinuousPercentage(elapsed: number, duration: number): number {
  const progress = Math.min(Math.max(elapsed / duration, 0), 1);
  if (progress < PHASE_SPLIT_RATIO) {
    return (progress / PHASE_SPLIT_RATIO) * PHASE_SPLIT_PERCENT;
  }
  const tailProgress = (progress - PHASE_SPLIT_RATIO) / (1 - PHASE_SPLIT_RATIO);
  const easedTail = 1 - Math.pow(1 - tailProgress, PHASE_EASE_POWER);
  return PHASE_SPLIT_PERCENT + easedTail * (100 - PHASE_SPLIT_PERCENT);
}

export function getShuffleInterval(percent: number): number {
  if (percent < 40) return 110;
  if (percent < 60) return 110 + ((percent - 40) / 20) * 75;
  if (percent < 80) return 185 + ((percent - 60) / 20) * 115;
  return 300 + ((percent - 80) / 20) * 180;
}

export function buildShuffledIndices(length: number): number[] {
  const indices = Array.from({ length }, (_, index) => index);
  for (let index = indices.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [indices[index], indices[swapIndex]] = [indices[swapIndex], indices[index]];
  }
  return indices;
}

export function createSlotStates(
  pool: string[],
  cardElements: (HTMLImageElement | null)[],
): MosaicSlotState[] {
  return POSITIONS.map((pos, index) => {
    const element = cardElements[index];
    if (element) {
      element.className = "mosaic-card-img";
      element.style.display = "";
      element.style.opacity = "";
      element.style.filter = "";
      element.style.transform = "translate3d(-50%, -50%, 0)";
      element.src = pool[pos.initialIdx % pool.length] || pool[0] || "";
    }
    return {
      pos,
      spawnDelay: pos.spawnDelay,
      depthFactor: pos.depthFactor,
      isSpawned: false,
      currentIndex: pos.initialIdx % pool.length,
      lastSwapTime: 0,
      baseSpeed: 50 + (index % 5) * 15,
    };
  });
}

export function preloadImages(urls: string[]): Promise<void[]> {
  return Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.src = url;
          if (img.decode) {
            img.decode().then(resolve).catch(resolve);
          } else {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          }
        }),
    ),
  );
}
