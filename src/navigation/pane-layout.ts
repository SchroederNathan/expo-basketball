import type { WindowRegions } from '../../modules/window-regions/src/WindowRegionsView';

export const SPLIT_MIN_WIDTH = 760;

export type PaneLayout =
  | { kind: 'single' }
  | { kind: 'columns' | 'rows'; size: number; gap: number };

// A partially folded display reserves a strip between its two usable areas.
// Use its actual edges, including the margins UIKit reserves for touches.
export function paneLayout({ width, height, division }: WindowRegions): PaneLayout {
  if (division) {
    const { x, y, width: w, height: h } = division;
    if (h > w && x > 0 && x + w < width) return { kind: 'columns', size: x, gap: w };
    if (w > h && y > 0 && y + h < height) return { kind: 'rows', size: y, gap: h };
  }
  if (width < SPLIT_MIN_WIDTH) return { kind: 'single' };
  const size = Math.round(Math.min(540, Math.max(300, width * 0.42)));
  return { kind: 'columns', size, gap: 0 };
}
