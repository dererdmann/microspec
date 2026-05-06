import type { GridState, ElementNode } from '../types/state';
import { CANVAS_BASE } from '../types/state';

// ─── Canvas Dimensions ─────────────────────────────────────────

export type CanvasDimensions = {
  width: number;
  height: number;
  cols: number;
  rows: number;
  cellSize: number;
  spacing: number;
};

/**
 * Computes the total canvas dimensions, column/row count,
 * cell size, and derived spacing.
 */
export function getCanvasDimensions(state: GridState): CanvasDimensions {
  const { gridResolution, aspectRatio, gridSpacing } = state;

  const cols = gridResolution * aspectRatio.w;
  const rows = gridResolution * aspectRatio.h;

  const baseW = CANVAS_BASE * aspectRatio.w;

  const hGaps = (cols + 1) * gridSpacing;
  const cellSize = (baseW - hGaps) / cols;

  const width = cols * cellSize + (cols + 1) * gridSpacing;
  const height = rows * cellSize + (rows + 1) * gridSpacing;
  const spacing = gridSpacing;

  return { width, height, cols, rows, cellSize, spacing };
}

// ─── Element Positioning ───────────────────────────────────────

export type ElementRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

/**
 * Returns the pixel-space rectangle for an element.
 */
export function getElementRect(
  element: { x: number; y: number; w: number; h: number; type?: string },
  dims: CanvasDimensions
): ElementRect {
  const { cellSize, spacing } = dims;

  if (element.type === 'line') {
    // For lines, x and y are the start point in grid units (can be half-integers).
    // w and h are the spans.
    const startX = spacing / 2 + element.x * (cellSize + spacing);
    const startY = spacing / 2 + element.y * (cellSize + spacing);
    const width = element.w * (cellSize + spacing);
    const height = element.h * (cellSize + spacing);
    return { x: startX, y: startY, width, height };
  }

  const x = spacing + element.x * (cellSize + spacing);
  const y = spacing + element.y * (cellSize + spacing);
  const width = element.w * cellSize + (element.w - 1) * spacing;
  const height = element.h * cellSize + (element.h - 1) * spacing;

  return { x, y, width, height };
}

/**
 * Converts SVG-space pixel coordinates to the nearest grid cell index.
 * Returns clamped col/row within [0, cols-1] / [0, rows-1].
 */
export function pixelToGrid(
  px: number,
  py: number,
  dims: CanvasDimensions
): { col: number; row: number } {
  const { cellSize, spacing, cols, rows } = dims;
  const step = cellSize + spacing;

  const col = Math.round((px - spacing) / step);
  const row = Math.round((py - spacing) / step);

  return {
    col: Math.max(0, Math.min(cols - 1, col)),
    row: Math.max(0, Math.min(rows - 1, row)),
  };
}

/**
 * Converts SVG-space pixel coordinates to the nearest sub-grid point index.
 * Resolution is 0.5 cells (edges and centers).
 */
export function pixelToSubGrid(
  px: number,
  py: number,
  dims: CanvasDimensions
): { col: number; row: number } {
  const { cellSize, spacing, cols, rows } = dims;
  const step = cellSize + spacing;

  // Each step is split into two halves (0.5 units)
  // x = spacing/2 + k * step
  // k = (x - spacing/2) / step
  // We want to round k to the nearest 0.5
  const col = Math.round(((px - spacing / 2) / step) * 2) / 2;
  const row = Math.round(((py - spacing / 2) / step) * 2) / 2;

  return {
    col: Math.max(0, Math.min(cols, col)),
    row: Math.max(0, Math.min(rows, row)),
  };
}

// ─── Collision Detection ───────────────────────────────────────

/**
 * Checks if a candidate overlaps any existing element.
 * Optionally exclude one element (the one being dragged).
 */
export function hasOverlap(
  candidate: { x: number; y: number; w: number; h: number },
  existing: ElementNode[],
  excludeId?: string
): boolean {
  for (const el of existing) {
    if (excludeId && el.id === excludeId) continue;
    // Lines do not participate in collision detection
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

/**
 * Checks if a candidate fits within grid boundaries.
 */
export function isInBounds(
  candidate: { x: number; y: number; w: number; h: number },
  cols: number,
  rows: number
): boolean {
  return (
    candidate.x >= 0 &&
    candidate.y >= 0 &&
    candidate.x + candidate.w <= cols &&
    candidate.y + candidate.h <= rows
  );
}

/**
 * Validates a placement: in bounds and no overlap.
 */
export function isValidPlacement(
  candidate: { x: number; y: number; w: number; h: number },
  dims: CanvasDimensions,
  existing: ElementNode[],
  excludeId?: string,
  type?: string
): boolean {
  // Lines can be placed anywhere as long as they are in bounds
  if (type === 'line') {
    // For lines, the bounds are slightly different: [0, cols] and [0, rows]
    return (
      candidate.x >= 0 &&
      candidate.y >= 0 &&
      candidate.x + (candidate.w || 0) <= dims.cols &&
      candidate.y + (candidate.h || 0) <= dims.rows
    );
  }

  return (
    isInBounds(candidate, dims.cols, dims.rows) &&
    !hasOverlap(candidate, existing, excludeId)
  );
}

/**
 * Finds a valid position for resizing an element from its current
 * size to a new size. Tries all anchor positions where the element's
 * original cell range stays within the new footprint.
 *
 * For example, resizing a 1×1 at (3,3) to 2×2 tries:
 *   (3,3) → grow right+down
 *   (2,3) → grow left+down
 *   (3,2) → grow right+up
 *   (2,2) → grow left+up
 *
 * Returns the best valid position (closest to original), or null.
 */
export function findResizePosition(
  element: { x: number; y: number; w: number; h: number; id?: string },
  newW: number,
  newH: number,
  dims: CanvasDimensions,
  existing: ElementNode[]
): { x: number; y: number } | null {
  const { x, y, w: oldW, h: oldH } = element;
  const excludeId = (element as { id?: string }).id;

  // Generate all candidate positions where the original cells
  // are still contained within the new footprint.
  // New x ranges: the new rect must cover [x, x+oldW-1],
  // so nx can be from (x + oldW - newW) to x
  // (clamped to valid range)
  const candidates: { x: number; y: number; dist: number }[] = [];

  const minNx = Math.min(x, x + oldW - newW);
  const maxNx = Math.max(x, x + oldW - newW);
  const minNy = Math.min(y, y + oldH - newH);
  const maxNy = Math.max(y, y + oldH - newH);

  for (let nx = minNx; nx <= maxNx; nx++) {
    for (let ny = minNy; ny <= maxNy; ny++) {
      const candidate = { x: nx, y: ny, w: newW, h: newH };
      if (isValidPlacement(candidate, dims, existing, excludeId)) {
        // Distance from original position (prefer staying close)
        const dist = Math.abs(nx - x) + Math.abs(ny - y);
        candidates.push({ x: nx, y: ny, dist });
      }
    }
  }

  if (candidates.length === 0) return null;

  // Sort by distance (prefer original position first)
  candidates.sort((a, b) => a.dist - b.dist);
  return { x: candidates[0].x, y: candidates[0].y };
}
/**
 * Logic for resizing the canvas without randomizing.
 * Shifts existing elements to keep them centered and checks for boundary collisions.
 */
export function canResizeCanvas(
  elements: ElementNode[],
  _oldCols: number,
  _oldRows: number,
  newCols: number,
  newRows: number
): { success: boolean; shiftedElements?: ElementNode[] } {
  if (elements.length === 0) {
    return { success: true, shiftedElements: [] };
  }

  // Find the bounding box of all existing elements
  const minX = Math.min(...elements.map((el) => el.x));
  const maxX = Math.max(...elements.map((el) => el.x + el.w));
  const minY = Math.min(...elements.map((el) => el.y));
  const maxY = Math.max(...elements.map((el) => el.y + el.h));

  const contentW = maxX - minX;
  const contentH = maxY - minY;

  // Calculate the top-left position that would center this bounding box
  const targetX = Math.floor((newCols - contentW) / 2);
  const targetY = Math.floor((newRows - contentH) / 2);

  const dx = targetX - minX;
  const dy = targetY - minY;

  const shifted = elements.map((el) => ({
    ...el,
    x: el.x + dx,
    y: el.y + dy,
  }));

  // Verify all elements fit in the new grid
  const allFit = shifted.every(
    (el) =>
      el.x >= 0 &&
      el.x + el.w <= newCols &&
      el.y >= 0 &&
      el.y + el.h <= newRows
  );

  if (allFit) {
    return { success: true, shiftedElements: shifted };
  }

  // Fallback: If absolute centering fails (e.g. because of tight constraints),
  // try to see if they fit without any shifting (legacy behavior for simple shrinks)
  const fitOriginal = elements.every(
    (el) =>
      el.x >= 0 &&
      el.x + el.w <= newCols &&
      el.y >= 0 &&
      el.y + el.h <= newRows
  );

  if (fitOriginal) {
    return { success: true, shiftedElements: elements };
  }

  return { success: false };
}
