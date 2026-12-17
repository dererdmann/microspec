import type {
  AspectRatioId,
  ElementNode,
  GridDensity,
  GridState,
} from '../types/state';
import { CANVAS_BASE } from '../types/state';

// ─── Grid Dimension Lookup ─────────────────────────────────────

export const GRID_TABLE: Record<
  AspectRatioId,
  Record<GridDensity, { cols: number; rows: number }>
> = {
  '1:1': {
    1: { cols: 4, rows: 4 },
    2: { cols: 6, rows: 6 },
    3: { cols: 8, rows: 8 },
  },
  '4:5': {
    1: { cols: 4, rows: 5 },
    2: { cols: 6, rows: 8 },
    3: { cols: 8, rows: 10 },
  },
  '5:4': {
    1: { cols: 5, rows: 4 },
    2: { cols: 8, rows: 6 },
    3: { cols: 10, rows: 8 },
  },
  '2:1': {
    1: { cols: 6, rows: 3 },
    2: { cols: 8, rows: 4 },
    3: { cols: 10, rows: 5 },
  },
  '1:2': {
    1: { cols: 3, rows: 6 },
    2: { cols: 4, rows: 8 },
    3: { cols: 5, rows: 10 },
  },
};

export function getGridCounts(
  aspectRatioId: AspectRatioId,
  density: GridDensity
): { cols: number; rows: number } {
  return GRID_TABLE[aspectRatioId]?.[density] ?? GRID_TABLE['1:1'][2];
}

// ─── Canvas Dimensions ─────────────────────────────────────────

export type CanvasDimensions = {
  width: number;
  height: number;
  cols: number;
  rows: number;
  cellSize: number;
  spacing: number;
  outerMargin: number;
};

/**
 * Computes normalized canvas dimensions where the longest edge
 * is always CANVAS_BASE (1000 units) and every cell is strictly square.
 */
export function getCanvasDimensions(
  state: Pick<
    GridState,
    'gridDensity' | 'aspectRatio' | 'gridSpacing' | 'showCropMarks'
  >
): CanvasDimensions {
  const { cols, rows } = getGridCounts(state.aspectRatio.id, state.gridDensity);
  const spacing = state.gridSpacing;
  const outerMargin = spacing + (state.showCropMarks ? 46 : 0);
  const maxDim = Math.max(cols, rows);

  const cellSize =
    (CANVAS_BASE - 2 * outerMargin - (maxDim - 1) * spacing) / maxDim;

  const width = 2 * outerMargin + cols * cellSize + (cols - 1) * spacing;
  const height = 2 * outerMargin + rows * cellSize + (rows - 1) * spacing;

  return { width, height, cols, rows, cellSize, spacing, outerMargin };
}

// ─── Element Positioning ───────────────────────────────────────

export type ElementRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

/**
 * Returns the SVG-space rectangle for an element.
 * Lines snap to 0.5-cell sub-grid coordinates along cell gutters and centers.
 */
export function getElementRect(
  element: { x: number; y: number; w: number; h: number; type?: string },
  dims: CanvasDimensions
): ElementRect {
  const { cellSize, spacing, outerMargin } = dims;
  const step = cellSize + spacing;

  if (element.type === 'line') {
    const startX = outerMargin - spacing / 2 + element.x * step;
    const startY = outerMargin - spacing / 2 + element.y * step;
    const width = element.w * step;
    const height = element.h * step;
    return { x: startX, y: startY, width, height };
  }

  const x = outerMargin + element.x * step;
  const y = outerMargin + element.y * step;
  const width = element.w * cellSize + (element.w - 1) * spacing;
  const height = element.h * cellSize + (element.h - 1) * spacing;

  return { x, y, width, height };
}

/**
 * Converts SVG-space coordinates to the nearest grid cell index.
 */
export function pixelToGrid(
  px: number,
  py: number,
  dims: CanvasDimensions
): { col: number; row: number } {
  const { cellSize, spacing, outerMargin, cols, rows } = dims;
  const step = cellSize + spacing;

  const col = Math.round((px - outerMargin - cellSize / 2) / step);
  const row = Math.round((py - outerMargin - cellSize / 2) / step);

  return {
    col: Math.max(0, Math.min(cols - 1, col)),
    row: Math.max(0, Math.min(rows - 1, row)),
  };
}

/**
 * Converts SVG-space coordinates to the nearest 0.5-cell sub-grid intersection/center.
 */
export function pixelToSubGrid(
  px: number,
  py: number,
  dims: CanvasDimensions
): { col: number; row: number } {
  const { cellSize, spacing, outerMargin, cols, rows } = dims;
  const step = cellSize + spacing;

  const origin = outerMargin - spacing / 2;
  const col = Math.round(((px - origin) / step) * 2) / 2;
  const row = Math.round(((py - origin) / step) * 2) / 2;

  return {
    col: Math.max(0, Math.min(cols, col)),
    row: Math.max(0, Math.min(rows, row)),
  };
}

// ─── Collision Detection & Placement ───────────────────────────

export function hasOverlap(
  candidate: { x: number; y: number; w: number; h: number },
  existing: ElementNode[],
  excludeId?: string
): boolean {
  for (const el of existing) {
    if (excludeId && el.id === excludeId) continue;
    if (el.type === 'line') continue;

    const noOverlap =
      candidate.x >= el.x + el.w ||
      candidate.x + candidate.w <= el.x ||
      candidate.y >= el.y + el.h ||
      candidate.y + candidate.h <= el.y;

    if (!noOverlap) return true;
  }
  return false;
}

export function isInBounds(
  candidate: { x: number; y: number; w: number; h: number },
  cols: number,
  rows: number
): boolean {
  return (
    candidate.w > 0 &&
    candidate.h > 0 &&
    candidate.x >= 0 &&
    candidate.y >= 0 &&
    candidate.x + candidate.w <= cols &&
    candidate.y + candidate.h <= rows
  );
}

export function isValidPlacement(
  candidate: { x: number; y: number; w: number; h: number },
  dims: Pick<CanvasDimensions, 'cols' | 'rows'>,
  existing: ElementNode[],
  excludeId?: string,
  type?: string
): boolean {
  if (type === 'line') {
    return (
      candidate.x >= 0 &&
      candidate.y >= 0 &&
      candidate.w >= 0 &&
      candidate.h >= 0 &&
      (candidate.w > 0 || candidate.h > 0) &&
      candidate.x + candidate.w <= dims.cols &&
      candidate.y + candidate.h <= dims.rows
    );
  }

  return (
    isInBounds(candidate, dims.cols, dims.rows) &&
    !hasOverlap(candidate, existing, excludeId)
  );
}

/**
 * Finds the first open grid slot for (w, h), optionally trying fallback sizes.
 */
export function findBestSlot(
  w: number,
  h: number,
  dims: Pick<CanvasDimensions, 'cols' | 'rows'>,
  existing: ElementNode[],
  fallbackSizes: [number, number][] = []
): { x: number; y: number; w: number; h: number } | null {
  const sizes: [number, number][] = [[w, h], ...fallbackSizes];

  for (const [sw, sh] of sizes) {
    if (sw > dims.cols || sh > dims.rows || sw <= 0 || sh <= 0) continue;
    for (let r = 0; r <= dims.rows - sh; r++) {
      for (let c = 0; c <= dims.cols - sw; c++) {
        const candidate = { x: c, y: r, w: sw, h: sh };
        if (isValidPlacement(candidate, dims, existing)) {
          return candidate;
        }
      }
    }
  }

  return null;
}

/**
 * Finds the nearest valid anchor position when resizing an element.
 */
export function findResizePosition(
  element: { x: number; y: number; w: number; h: number; id?: string },
  newW: number,
  newH: number,
  dims: Pick<CanvasDimensions, 'cols' | 'rows'>,
  existing: ElementNode[]
): { x: number; y: number } | null {
  const { x, y, w: oldW, h: oldH, id: excludeId } = element;
  const candidates: { x: number; y: number; dist: number }[] = [];

  const minNx = Math.min(x, x + oldW - newW);
  const maxNx = Math.max(x, x + oldW - newW);
  const minNy = Math.min(y, y + oldH - newH);
  const maxNy = Math.max(y, y + oldH - newH);

  for (let nx = minNx; nx <= maxNx; nx++) {
    for (let ny = minNy; ny <= maxNy; ny++) {
      const candidate = { x: nx, y: ny, w: newW, h: newH };
      if (isValidPlacement(candidate, dims, existing, excludeId)) {
        const dist = Math.abs(nx - x) + Math.abs(ny - y);
        candidates.push({ x: nx, y: ny, dist });
      }
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.dist - b.dist);
  return { x: candidates[0].x, y: candidates[0].y };
}

/**
 * Smoothly adapts elements when the user switches aspect ratio or grid density.
 * Centers the layout when it fits; otherwise reflows elements into available cells.
 */
export function reflowElementsForGrid(
  elements: ElementNode[],
  newCols: number,
  newRows: number
): ElementNode[] {
  if (elements.length === 0) return [];

  const lines = elements.filter((el) => el.type === 'line');
  const blocks = elements.filter((el) => el.type !== 'line');

  // 1. Try preserving relative layout centered inside the new grid
  const minX = Math.min(...elements.map((el) => el.x));
  const maxX = Math.max(...elements.map((el) => el.x + el.w));
  const minY = Math.min(...elements.map((el) => el.y));
  const maxY = Math.max(...elements.map((el) => el.y + el.h));

  const contentW = maxX - minX;
  const contentH = maxY - minY;
  const dx = Math.floor((newCols - contentW) / 2) - minX;
  const dy = Math.floor((newRows - contentH) / 2) - minY;

  const centered = elements.map((el) => ({
    ...el,
    x: el.x + dx,
    y: el.y + dy,
  }));

  const centeredValid = centered.every((el) =>
    isValidPlacement(el, { cols: newCols, rows: newRows }, [], el.id, el.type)
  );
  if (centeredValid) return centered;

  // 2. Try keeping original positions untouched if they already fit
  const originalValid = elements.every((el) =>
    isValidPlacement(el, { cols: newCols, rows: newRows }, [], el.id, el.type)
  );
  if (originalValid) return elements;

  // 3. Reflow blocks largest-first into the new grid
  const placed: ElementNode[] = [];
  const sortedBlocks = [...blocks].sort((a, b) => b.w * b.h - a.w * a.h);
  const dims = { cols: newCols, rows: newRows };

  for (const el of sortedBlocks) {
    let w = Math.min(el.w, newCols);
    let h = Math.min(el.h, newRows);
    if (el.type === 'qrcode' || el.type === 'radar') {
      const side = Math.min(w, h);
      w = side;
      h = side;
    }

    const clampedX = Math.max(0, Math.min(newCols - w, Math.round(el.x)));
    const clampedY = Math.max(0, Math.min(newRows - h, Math.round(el.y)));

    if (isValidPlacement({ x: clampedX, y: clampedY, w, h }, dims, placed)) {
      placed.push({ ...el, x: clampedX, y: clampedY, w, h });
      continue;
    }

    const fallbacks: [number, number][] =
      el.type === 'qrcode' || el.type === 'radar'
        ? [[1, 1]]
        : [
            [Math.min(2, newCols), 1],
            [1, 1],
          ];
    const slot = findBestSlot(w, h, dims, placed, fallbacks);
    if (slot) {
      placed.push({ ...el, x: slot.x, y: slot.y, w: slot.w, h: slot.h });
    }
  }

  // Clamp line coordinates to the new grid bounds
  for (const line of lines) {
    const x1 = Math.max(0, Math.min(newCols, line.x));
    const y1 = Math.max(0, Math.min(newRows, line.y));
    const x2 = Math.max(0, Math.min(newCols, line.x + line.w));
    const y2 = Math.max(0, Math.min(newRows, line.y + line.h));
    const w = Math.max(0, x2 - x1);
    const h = Math.max(0, y2 - y1);
    if (w > 0 || h > 0) {
      placed.push({ ...line, x: x1, y: y1, w, h });
    }
  }

  return placed;
}
