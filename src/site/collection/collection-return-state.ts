import type { AmbientBackdrop } from "./AmbientFluidCanvas";
import type { CollectionSort, CollectionTrigger, CollectionView } from "./CollectionDock";

export interface CollectionReturnSnapshot {
  scrollY: number;
  activeCategory: string;
  activeTrigger: CollectionTrigger;
  sortBy: CollectionSort;
  viewMode: CollectionView;
  searchQuery: string;
  backdrop: AmbientBackdrop;
}

// Module-scoped so SPA back navigation restores state while a real page reload starts fresh
let savedSnapshot: CollectionReturnSnapshot | null = null;

export function saveCollectionReturnSnapshot(snapshot: CollectionReturnSnapshot): void {
  savedSnapshot = snapshot;
}

export function peekCollectionReturnSnapshot(): CollectionReturnSnapshot | null {
  return savedSnapshot;
}

export function clearCollectionReturnSnapshot(): void {
  savedSnapshot = null;
}
