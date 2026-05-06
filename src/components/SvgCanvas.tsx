import { forwardRef, useMemo, useState, useCallback, useRef } from 'react';
import type { GridState, ElementNode } from '../types/state';
import {
  getCanvasDimensions,
  getElementRect,
  pixelToGrid,
  pixelToSubGrid,
  isValidPlacement,
} from '../logic/gridEngine';
import type { CanvasDimensions } from '../logic/gridEngine';
import type { IconDefinition } from '../data/icons';
import { ICON_LIBRARY } from '../data/icons';

// ─── Icon lookup ───────────────────────────────────────────────

const ICON_MAP = new Map<string, IconDefinition>();
ICON_LIBRARY.forEach((icon) => ICON_MAP.set(icon.name, icon));

// ─── Types ─────────────────────────────────────────────────────

type DragState = {
  elementId: string;
  /** Current snapped grid position during drag */
  gridX: number;
  gridY: number;
  /** Whether the current position is a valid drop target */
  isValid: boolean;
  /** SVG-space offset from pointer to element origin */
  offsetX: number;
  offsetY: number;
};

type SvgCanvasProps = {
  state: GridState;
  /** Called when an element is moved to a new grid position */
  onMoveElement?: (elementId: string, newX: number, newY: number) => void;
  /** Called when an element is tapped (for selection/delete) */
  onSelectElement?: (elementId: string | null) => void;
  /** Currently selected element ID */
  selectedElementId?: string | null;
  /** Called when user taps an empty cell (for placement mode) */
  onTapCell?: (col: number, row: number) => void;
  /** If set, show placement ghost at cursor for this element shape */
  placementGhost?: { w: number; h: number } | null;
  /** Whether the canvas is in line drawing mode */
  isLineDrawingMode?: boolean;
  /** Called when a line is successfully drawn */
  onAddLine?: (x1: number, y1: number, x2: number, y2: number) => void;
};

// ─── Helpers ───────────────────────────────────────────────────

/** Convert a mouse/touch event to SVG-space coordinates */
function eventToSvgPoint(
  e: React.MouseEvent | React.TouchEvent,
  svgEl: SVGSVGElement
): { x: number; y: number } | null {
  const point = svgEl.createSVGPoint();
  const clientX = 'touches' in e ? e.touches[0]?.clientX ?? e.changedTouches[0]?.clientX : e.clientX;
  const clientY = 'touches' in e ? e.touches[0]?.clientY ?? e.changedTouches[0]?.clientY : e.clientY;
  if (clientX == null || clientY == null) return null;

  point.x = clientX;
  point.y = clientY;
  const ctm = svgEl.getScreenCTM();
  if (!ctm) return null;
  const transformed = point.matrixTransform(ctm.inverse());
  return { x: transformed.x, y: transformed.y };
}

// ─── Component ─────────────────────────────────────────────────

export const SvgCanvas = forwardRef<SVGSVGElement, SvgCanvasProps>(
  (
    {
      state,
      onMoveElement,
      onSelectElement,
      selectedElementId,
      onTapCell,
      placementGhost,
      isLineDrawingMode,
      onAddLine,
    },
    ref
  ) => {
    const internalRef = useRef<SVGSVGElement | null>(null);
    const setRefs = useCallback(
      (node: SVGSVGElement | null) => {
        internalRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as React.MutableRefObject<SVGSVGElement | null>).current = node;
      },
      [ref]
    );

    const [drag, setDrag] = useState<DragState | null>(null);
    const [hoverCell, setHoverCell] = useState<{ col: number; row: number } | null>(null);
    const [lineDrawingStart, setLineDrawingStart] = useState<{ col: number; row: number } | null>(null);
    const [lineDrawingCurrent, setLineDrawingCurrent] = useState<{ col: number; row: number } | null>(null);
    const dragStartPos = useRef<{ x: number; y: number } | null>(null);
    const hasMoved = useRef(false);

    const dims = useMemo(
      () => getCanvasDimensions(state),
      [state.gridResolution, state.aspectRatio, state.gridSpacing]
    );

    // ── Grid overlay lines ──
    const gridLines = useMemo(() => {
      const lines: React.ReactElement[] = [];
      const { cellSize, spacing, cols, rows, width, height } = dims;
      const step = cellSize + spacing;

      // Main grid lines
      for (let c = 0; c <= cols; c++) {
        const x = c * step + spacing / 2;
        lines.push(
          <line key={`v-${c}`} x1={x} y1={0} x2={x} y2={height}
            stroke={state.primaryColor} strokeOpacity={isLineDrawingMode ? 0.08 : 0.04} strokeWidth={0.5}
            data-export-ignore="true" />
        );
      }
      for (let r = 0; r <= rows; r++) {
        const y = r * step + spacing / 2;
        lines.push(
          <line key={`h-${r}`} x1={0} y1={y} x2={width} y2={y}
            stroke={state.primaryColor} strokeOpacity={isLineDrawingMode ? 0.08 : 0.04} strokeWidth={0.5}
            data-export-ignore="true" />
        );
      }

      // Sub-grid dots/lines for line drawing mode
      if (isLineDrawingMode) {
        for (let c = 0; c <= cols * 2; c++) {
          for (let r = 0; r <= rows * 2; r++) {
            // Only draw centers if they aren't on main grid
            if (c % 2 === 0 && r % 2 === 0) continue;
            const x = spacing / 2 + (c / 2) * step;
            const y = spacing / 2 + (r / 2) * step;
            lines.push(
              <circle
                key={`sub-${c}-${r}`}
                cx={x} cy={y} r={1.5}
                fill={state.primaryColor}
                fillOpacity={0.15}
                data-export-ignore="true"
              />
            );
          }
        }
      }

      return lines;
    }, [dims, state.primaryColor, isLineDrawingMode]);

    // ── Drag start ──
    const handlePointerDown = useCallback(
      (e: React.MouseEvent | React.TouchEvent, element: ElementNode) => {
        e.stopPropagation();
        // Prevent text selection during drag
        e.preventDefault();

        const svg = internalRef.current;
        if (!svg) return;

        const pt = eventToSvgPoint(e, svg);
        if (!pt) return;

        const rect = getElementRect(element, dims);
        dragStartPos.current = { x: pt.x, y: pt.y };
        hasMoved.current = false;

        setDrag({
          elementId: element.id,
          gridX: element.x,
          gridY: element.y,
          isValid: true,
          offsetX: pt.x - rect.x,
          offsetY: pt.y - rect.y,
        });
      },
      [dims]
    );

    // ── Drag move ──
    const handlePointerMove = useCallback(
      (e: React.MouseEvent | React.TouchEvent) => {
        const svg = internalRef.current;
        if (!svg) return;
        const pt = eventToSvgPoint(e, svg);
        if (!pt) return;

        // Handle line drawing
        if (isLineDrawingMode && lineDrawingStart) {
          const sub = pixelToSubGrid(pt.x, pt.y, dims);
          setLineDrawingCurrent(sub);
          return;
        }

        // Handle placement ghost hover
        if (placementGhost && !drag) {
          const cell = pixelToGrid(pt.x, pt.y, dims);
          setHoverCell(cell);
          return;
        }

        if (!drag) return;
        e.preventDefault();

        // Check if pointer has moved enough to count as drag
        if (dragStartPos.current) {
          const dx = pt.x - dragStartPos.current.x;
          const dy = pt.y - dragStartPos.current.y;
          if (Math.sqrt(dx * dx + dy * dy) > 5) {
            hasMoved.current = true;
          }
        }

        if (!hasMoved.current) return;

        const element = state.elements.find((el) => el.id === drag.elementId);
        if (!element) return;

        // Snap pointer to grid
        const isLine = element.type === 'line';
        const cell = isLine 
          ? pixelToSubGrid(pt.x - drag.offsetX, pt.y - drag.offsetY, dims)
          : pixelToGrid(
              pt.x - drag.offsetX + dims.cellSize / 2,
              pt.y - drag.offsetY + dims.cellSize / 2,
              dims
            );

        const candidate = { x: cell.col, y: cell.row, w: element.w, h: element.h };
        const valid = isValidPlacement(candidate, dims, state.elements, drag.elementId, element.type);

        setDrag((prev) =>
          prev
            ? { ...prev, gridX: cell.col, gridY: cell.row, isValid: valid }
            : null
        );
      },
      [drag, dims, state.elements, placementGhost, isLineDrawingMode, lineDrawingStart]
    );

    const handleBackgroundPointerDown = useCallback((e: React.MouseEvent | React.TouchEvent) => {
      const svg = internalRef.current;
      if (!svg) return;
      const pt = eventToSvgPoint(e, svg);
      if (!pt) return;

      if (isLineDrawingMode) {
        const sub = pixelToSubGrid(pt.x, pt.y, dims);
        setLineDrawingStart(sub);
        setLineDrawingCurrent(sub);
        return;
      }

      if (onSelectElement) {
        onSelectElement(null);
      }
    }, [isLineDrawingMode, dims, onSelectElement]);

    // ── Drag end ──
    const handlePointerUp = useCallback(
      (e: React.MouseEvent | React.TouchEvent) => {
        if (isLineDrawingMode && lineDrawingStart && lineDrawingCurrent) {
          const dx = lineDrawingCurrent.col - lineDrawingStart.col;
          const dy = lineDrawingCurrent.row - lineDrawingStart.row;
          // Ensure it's not a zero-length line
          if ((Math.abs(dx) > 0 || Math.abs(dy) > 0) && onAddLine) {
            onAddLine(
              lineDrawingStart.col,
              lineDrawingStart.row,
              lineDrawingCurrent.col,
              lineDrawingCurrent.row
            );
          }
          setLineDrawingStart(null);
          setLineDrawingCurrent(null);
          return;
        }

        if (drag) {
          if (hasMoved.current && drag.isValid && onMoveElement) {
            const element = state.elements.find((el) => el.id === drag.elementId);
            if (element && (element.x !== drag.gridX || element.y !== drag.gridY)) {
              onMoveElement(drag.elementId, drag.gridX, drag.gridY);
            }
          }

          // If barely moved, treat as a tap
          if (!hasMoved.current) {
            const svg = internalRef.current;
            if (svg) {
              const pt = eventToSvgPoint(e, svg);
              if (pt && onTapCell) {
                const cell = pixelToGrid(pt.x, pt.y, dims);
                onTapCell(cell.col, cell.row);
              }
            }
          }

          setDrag(null);
          dragStartPos.current = null;
          hasMoved.current = false;
          return;
        }

        // Handle placement ghost tap
        if (placementGhost && onTapCell) {
          const svg = internalRef.current;
          if (!svg) return;
          const pt = eventToSvgPoint(e, svg);
          if (!pt) return;
          const cell = pixelToGrid(pt.x, pt.y, dims);
          onTapCell(cell.col, cell.row);
          return;
        }

        // Tapped on background: deselect
        if (onSelectElement) {
          onSelectElement(null);
        }
      },
      [drag, dims, state.elements, onMoveElement, onSelectElement, selectedElementId, placementGhost, onTapCell, isLineDrawingMode, lineDrawingStart, lineDrawingCurrent, onAddLine]
    );

    // ── Leave ──
    const handlePointerLeave = useCallback(() => {
      setHoverCell(null);
    }, []);

    // ── Render element helper ──
    const renderElement = (element: ElementNode, isDragGhost = false) => {
      const isBeingDragged = drag?.elementId === element.id && hasMoved.current;

      // If this element is being dragged, render it at the drag position
      const displayElement = isBeingDragged && !isDragGhost
        ? { ...element, x: drag!.gridX, y: drag!.gridY }
        : element;

      const rect = getElementRect(displayElement, dims);
      const isSelected = selectedElementId === element.id && !isDragGhost;
      const opacity = isBeingDragged && !isDragGhost ? 0.5 : isDragGhost ? 0.3 : 1;

      return (
        <g
          key={isDragGhost ? `ghost-${element.id}` : element.id}
          transform={`translate(${rect.x}, ${rect.y})`}
          data-element-id={isDragGhost ? undefined : element.id}
          style={{
            cursor: isDragGhost ? 'default' : drag ? 'grabbing' : 'grab',
            opacity,
            transition: isBeingDragged || isDragGhost ? 'none' : 'transform 0.15s ease',
          }}
          onMouseDown={
            isDragGhost ? undefined : (e) => handlePointerDown(e, element)
          }
          onTouchStart={
            isDragGhost ? undefined : (e) => handlePointerDown(e, element)
          }
        >
          {/* Transparent hit area for easier dragging/selection */}
          {!isDragGhost && (
            <rect
              x={0}
              y={0}
              width={rect.width}
              height={rect.height}
              fill="transparent"
              pointerEvents="all"
              data-export-ignore="true"
            />
          )}

          {/* Selection highlight */}
          {isSelected && (
            <rect
              x={-4}
              y={-4}
              width={rect.width + 8}
              height={rect.height + 8}
              rx={6}
              fill="none"
              stroke={state.primaryColor}
              strokeWidth={2}
              strokeDasharray="8 4"
              strokeOpacity={0.5}
              style={{ pointerEvents: 'none' }}
              data-export-ignore="true"
            />
          )}

          {element.type === 'icon' && (() => {
            const icon = ICON_MAP.get(element.content);
            if (!icon) return null;
            const padding = Math.min(rect.width, rect.height) * 0.12;
            return (
              <svg
                x={padding} y={padding}
                width={rect.width - padding * 2}
                height={rect.height - padding * 2}
                viewBox="0 0 24 24"
                fill="none"
                stroke={state.primaryColor}
                strokeWidth={state.strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {icon.paths.map((d, i) => <path key={i} d={d} />)}
                {icon.extras && (
                  <g dangerouslySetInnerHTML={{ __html: icon.extras }} />
                )}
              </svg>
            );
          })()}

          {element.type === 'line' && (() => {
            const isDown = element.content.includes('down');
            return (
              <line
                x1={0} y1={isDown ? 0 : rect.height}
                x2={rect.width} y2={isDown ? rect.height : 0}
                stroke={state.primaryColor}
                strokeWidth={state.strokeWidth}
                strokeLinecap="round"
              />
            );
          })()}

          {element.type === 'text' && (() => {
            const lines = element.content.split('\n').slice(0, 3);
            const lineCount = lines.length;
            const maxChars = Math.max(...lines.map((l) => l.length), 1);
            
            const padding = rect.width * 0.02;
            const availW = rect.width - padding * 2;
            const availH = rect.height - padding * 2;
            
            const charWidthRatio = 0.72; // Increased for safety with wide proportional fonts
            const maxByWidth = availW / (maxChars * charWidthRatio);
            
            // Each line takes 1 unit of height + some leading
            const lineLeading = 1.1;
            const maxByHeight = availH / (lineCount * lineLeading);
            const fontSize = Math.min(maxByWidth, maxByHeight);
            const lineHeight = fontSize * lineLeading;
            
            const align = element.align || 'center';
            const textX = align === 'left' ? padding : align === 'right' ? rect.width - padding : rect.width / 2;
            const textAnchor = align === 'left' ? 'start' : align === 'right' ? 'end' : 'middle';
            
            return (
              <text
                x={textX}
                y={rect.height / 2 - (lineCount - 1) * lineHeight / 2}
                textAnchor={textAnchor}
                dominantBaseline="central"
                fill={state.primaryColor}
                fontFamily={state.fontFamily}
                fontSize={fontSize}
                fontWeight={700}
                letterSpacing="0.05em"
                textLength={maxChars * fontSize * charWidthRatio > availW ? availW : undefined}
                lengthAdjust="spacingAndGlyphs"
              >
                {lines.map((line, i) => (
                  <tspan
                    key={i}
                    x={textX}
                    dy={i === 0 ? 0 : lineHeight}
                  >
                    {line}
                  </tspan>
                ))}
              </text>
            );
          })()}
        </g>
      );
    };

    // ── Compute drag ghost validity overlay ──
    const dragGhostOverlay = useMemo(() => {
      if (!drag || !hasMoved.current) return null;
      const element = state.elements.find((el) => el.id === drag.elementId);
      if (!element) return null;

      const ghostRect = getElementRect(
        { x: drag.gridX, y: drag.gridY, w: element.w, h: element.h },
        dims
      );

      return (
        <rect
          x={ghostRect.x}
          y={ghostRect.y}
          width={ghostRect.width}
          height={ghostRect.height}
          rx={4}
          fill={drag.isValid ? state.primaryColor : '#FF4D6D'}
          fillOpacity={drag.isValid ? 0.08 : 0.15}
          stroke={drag.isValid ? state.primaryColor : '#FF4D6D'}
          strokeWidth={2}
          strokeOpacity={drag.isValid ? 0.4 : 0.6}
          strokeDasharray={drag.isValid ? 'none' : '8 4'}
          data-export-ignore="true"
        />
      );
    }, [drag, dims, state.elements, state.primaryColor]);

    // ── Placement ghost ──
    const placementOverlay = useMemo(() => {
      if (!placementGhost || !hoverCell) return null;
      const candidate = {
        x: hoverCell.col,
        y: hoverCell.row,
        w: placementGhost.w,
        h: placementGhost.h,
      };
      const valid = isValidPlacement(candidate, dims, state.elements);
      const ghostRect = getElementRect(candidate, dims);

      return (
        <rect
          x={ghostRect.x}
          y={ghostRect.y}
          width={ghostRect.width}
          height={ghostRect.height}
          rx={4}
          fill={valid ? state.primaryColor : '#FF4D6D'}
          fillOpacity={valid ? 0.1 : 0.15}
          stroke={valid ? state.primaryColor : '#FF4D6D'}
          strokeWidth={2}
          strokeOpacity={valid ? 0.5 : 0.6}
          strokeDasharray="6 3"
          data-export-ignore="true"
          style={{ pointerEvents: 'none' }}
        />
      );
    }, [placementGhost, hoverCell, dims, state.elements, state.primaryColor]);

    return (
      <svg
        ref={setRefs}
        viewBox={`0 0 ${dims.width} ${dims.height}`}
        xmlns="http://www.w3.org/2000/svg"
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          touchAction: 'none',
        }}
        onMouseMove={handlePointerMove}
        onTouchMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onTouchEnd={handlePointerUp}
        onMouseLeave={handlePointerLeave}
        onMouseDown={handleBackgroundPointerDown}
        onTouchStart={handleBackgroundPointerDown}
      >
        {/* Background */}
        <rect
          x={0} y={0}
          width={dims.width} height={dims.height}
          fill={state.backgroundColor}
        />

        {/* Grid overlay */}
        {gridLines}

        {/* Drag ghost: original position shown as faded outline */}
        {drag && hasMoved.current && (() => {
          const element = state.elements.find((el) => el.id === drag.elementId);
          if (!element) return null;
          return renderElement(element, true);
        })()}

        {/* Drag target overlay (valid/invalid) */}
        {dragGhostOverlay}

        {/* Placement ghost */}
        {placementOverlay}

        {/* Line drawing preview */}
        {isLineDrawingMode && lineDrawingStart && lineDrawingCurrent && (() => {
          const startX = dims.spacing / 2 + lineDrawingStart.col * (dims.cellSize + dims.spacing);
          const startY = dims.spacing / 2 + lineDrawingStart.row * (dims.cellSize + dims.spacing);
          const endX = dims.spacing / 2 + lineDrawingCurrent.col * (dims.cellSize + dims.spacing);
          const endY = dims.spacing / 2 + lineDrawingCurrent.row * (dims.cellSize + dims.spacing);
          
          return (
            <line
              x1={startX} y1={startY} x2={endX} y2={endY}
              stroke={state.primaryColor}
              strokeWidth={state.strokeWidth}
              strokeOpacity={0.6}
              strokeLinecap="round"
              strokeDasharray="4 4"
              data-export-ignore="true"
            />
          );
        })()}

        {/* Elements */}
        {state.elements.map((element) => renderElement(element))}
      </svg>
    );
  }
);

SvgCanvas.displayName = 'SvgCanvas';
