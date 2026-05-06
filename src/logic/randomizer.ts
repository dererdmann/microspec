import type { GridState, ElementNode } from '../types/state';
import { getCanvasDimensions, hasOverlap, isInBounds } from './gridEngine';
import { ICON_LIBRARY, TEXT_OPTIONS } from '../data/icons';

// ─── Layout Matrices ───────────────────────────────────────────

type LayoutTemplate = {
  name: string;
  weights: number[][];
};

const LAYOUTS: LayoutTemplate[] = [
  {
    name: 'Top-Heavy',
    weights: [
      [7, 9, 9, 7],
      [5, 7, 7, 5],
      [2, 3, 3, 2],
      [1, 1, 1, 1],
    ],
  },
  {
    name: 'Symmetrical',
    weights: [
      [5, 3, 3, 5],
      [3, 8, 8, 3],
      [3, 8, 8, 3],
      [5, 3, 3, 5],
    ],
  },
  {
    name: 'Corner-Weighted',
    weights: [
      [9, 5, 5, 9],
      [5, 1, 1, 5],
      [5, 1, 1, 5],
      [9, 5, 5, 9],
    ],
  },
  {
    name: 'Diagonal',
    weights: [
      [9, 5, 2, 1],
      [5, 9, 5, 2],
      [2, 5, 9, 5],
      [1, 2, 5, 9],
    ],
  },
  {
    name: 'Center-Focus',
    weights: [
      [1, 2, 2, 1],
      [2, 9, 9, 2],
      [2, 9, 9, 2],
      [1, 2, 2, 1],
    ],
  },
  {
    name: 'Bottom-Heavy',
    weights: [
      [1, 1, 1, 1],
      [2, 3, 3, 2],
      [5, 7, 7, 5],
      [7, 9, 9, 7],
    ],
  },
];

// ─── Helpers ───────────────────────────────────────────────────

let _idCounter = 0;
function uid(): string {
  return `el_${Date.now()}_${_idCounter++}`;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Samples a weight value from the layout template, scaling template
 * coords to the actual grid dimensions.
 */
function sampleWeight(
  layout: LayoutTemplate,
  col: number,
  row: number,
  cols: number,
  rows: number
): number {
  const templateRow = Math.min(3, Math.floor((row / rows) * 4));
  const templateCol = Math.min(3, Math.floor((col / cols) * 4));
  return layout.weights[templateRow][templateCol];
}

/**
 * Builds a list of candidate positions sorted by weight (highest first),
 * with some randomization within similar weight tiers.
 */
function buildCandidates(
  layout: LayoutTemplate,
  cols: number,
  rows: number,
  w: number,
  h: number,
  existing: ElementNode[]
): { x: number; y: number }[] {
  const candidates: { x: number; y: number; weight: number }[] = [];

  for (let r = 0; r <= rows - h; r++) {
    for (let c = 0; c <= cols - w; c++) {
      const candidate = { x: c, y: r, w, h };
      if (!hasOverlap(candidate, existing) && isInBounds(candidate, cols, rows)) {
        const weight = sampleWeight(layout, c, r, cols, rows);
        candidates.push({ x: c, y: r, weight: weight + Math.random() * 2 });
      }
    }
  }

  candidates.sort((a, b) => b.weight - a.weight);
  return candidates.map(({ x, y }) => ({ x, y }));
}

// ─── Main Randomizer ──────────────────────────────────────────

export function randomizeGrid(state: GridState): ElementNode[] {
  const dims = getCanvasDimensions(state);
  const { cols, rows } = dims;
  const layout = pick(LAYOUTS);
  const elements: ElementNode[] = [];

  const shuffledIcons = shuffle(ICON_LIBRARY);
  const heroIcons = shuffledIcons.slice(0, 2);
  const secondaryIcons = shuffledIcons.slice(2, 5);
  const textLabels = shuffle(TEXT_OPTIONS).slice(0, 2);

  // ── Place hero icons (2×2 cells) ──
  for (const icon of heroIcons) {
    const size = Math.min(cols, rows) >= 4 ? 2 : 1;
    const candidates = buildCandidates(layout, cols, rows, size, size, elements);
    if (candidates.length > 0) {
      const pos = candidates[0];
      elements.push({
        id: uid(),
        type: 'icon',
        content: icon.name,
        x: pos.x,
        y: pos.y,
        w: size,
        h: size,
      });
    }
  }

  // ── Place secondary icons (1×1 cells) ──
  for (const icon of secondaryIcons) {
    const candidates = buildCandidates(layout, cols, rows, 1, 1, elements);
    if (candidates.length > 0) {
      const pos = candidates[0];
      elements.push({
        id: uid(),
        type: 'icon',
        content: icon.name,
        x: pos.x,
        y: pos.y,
        w: 1,
        h: 1,
      });
    }
  }

  // ── Place text labels (2×1 cells, or 1×1 if no room) ──
  for (const text of textLabels) {
    let candidates = buildCandidates(layout, cols, rows, 2, 1, elements);
    if (candidates.length > 0) {
      const pos = candidates[0];
      elements.push({
        id: uid(),
        type: 'text',
        content: text,
        x: pos.x,
        y: pos.y,
        w: 2,
        h: 1,
      });
    } else {
      candidates = buildCandidates(layout, cols, rows, 1, 1, elements);
      if (candidates.length > 0) {
        const pos = candidates[0];
        elements.push({
          id: uid(),
          type: 'text',
          content: text,
          x: pos.x,
          y: pos.y,
          w: 1,
          h: 1,
        });
      }
    }
  }

  return elements;
}
