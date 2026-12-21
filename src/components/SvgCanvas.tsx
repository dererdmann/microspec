import { forwardRef, useId, useMemo, useState, useCallback, useRef } from 'react';
import type { GridState, ElementNode } from '../types/state';
import {
  getCanvasDimensions,
  getElementRect,
  pixelToGrid,
  pixelToSubGrid,
  isValidPlacement,
} from '../logic/gridEngine';
import { ElementContent } from './elements/ElementRenderers';

// ─── Types ─────────────────────────────────────────────────────

type DragState = {
  elementId: string;
  startSvgX: number;
  startSvgY: number;
  gridX: number;
  gridY: number;
  isValid: boolean;
  hasMoved: boolean;
  offsetX: number;
  offsetY: number;
};

type ResizeDragState = {
  elementId: string;
  targetW: number;
  targetH: number;
  isValid: boolean;
};

type SvgCanvasProps = {
  state: GridState;
  selectedElementId?: string | null;
  targetCell?: { col: number; row: number } | null;
  isLineDrawingMode?: boolean;
  compositeMode?: boolean;
  readOnly?: boolean;
  proofSlug?: string;
  onSelectElement?: (id: string | null) => void;
  onSelectEmptyCell?: (cell: { col: number; row: number }) => void;
  onMoveElement?: (id: string, newX: number, newY: number) => void;
  onResizeElement?: (id: string, x: number, y: number, w: number, h: number) => void;
  onAddLine?: (x1: number, y1: number, x2: number, y2: number) => void;
};

const NOOP = () => {};

// ─── Helper ────────────────────────────────────────────────────

function clientToSvgPoint(
  clientX: number,
  clientY: number,
  svgEl: SVGSVGElement
): { x: number; y: number } | null {
  const pt = svgEl.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const ctm = svgEl.getScreenCTM();
  if (!ctm) return null;
  const res = pt.matrixTransform(ctm.inverse());
  return { x: res.x, y: res.y };
}

// ─── Main Canvas Component ─────────────────────────────────────

export const SvgCanvas = forwardRef<SVGSVGElement, SvgCanvasProps>(
  function SvgCanvas(
    {
      state,
      selectedElementId = null,
      targetCell = null,
      isLineDrawingMode = false,
      compositeMode = false,
      readOnly = false,
      proofSlug,
      onSelectElement = NOOP,
      onSelectEmptyCell = NOOP,
      onMoveElement = NOOP,
      onResizeElement = NOOP,
      onAddLine = NOOP,
    },
    ref
  ) {
    const reactId = useId();
    const bloomFilterId = `bloom-filter-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const isInteractive = !compositeMode && !readOnly;

    const internalRef = useRef<SVGSVGElement | null>(null);
    const setRefs = useCallback(
      (node: SVGSVGElement | null) => {
        internalRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref]
    );

    const [drag, setDrag] = useState<DragState | null>(null);
    const [resizeDrag, setResizeDrag] = useState<ResizeDragState | null>(null);
    const [lineStart, setLineStart] = useState<{ col: number; row: number } | null>(null);
    const [lineEnd, setLineEnd] = useState<{ col: number; row: number } | null>(null);

    const dims = useMemo(
      () =>
        getCanvasDimensions({
          gridDensity: state.gridDensity,
          aspectRatio: state.aspectRatio,
          gridSpacing: state.gridSpacing,
          showCropMarks: state.showCropMarks,
        }),
      [state.gridDensity, state.aspectRatio, state.gridSpacing, state.showCropMarks]
    );

    // Grid lines / dots / crosses (part of graphic when variant !== 'none')
    const gridGuides = useMemo(() => {
      const guides: React.ReactElement[] = [];
      const { cellSize, spacing, cols, rows, width, height, outerMargin } = dims;
      const step = cellSize + spacing;
      const origin = outerMargin - spacing / 2;
      const color = state.primaryColor;
      const variant = state.gridVariant;

      if (variant !== 'none') {
        const opacity = 0.12;
        if (variant === 'lines' || variant === 'dashes' || variant === 'double-lines') {
          const isDashed = variant === 'dashes';
          const isDouble = variant === 'double-lines';

          for (let c = 0; c <= cols; c++) {
            const x = origin + c * step;
            if (isDouble) {
              guides.push(
                <line key={`v-${c}-1`} x1={x - 1.5} y1={origin} x2={x - 1.5} y2={origin + rows * step} stroke={color} strokeOpacity={opacity} strokeWidth={0.65} />,
                <line key={`v-${c}-2`} x1={x + 1.5} y1={origin} x2={x + 1.5} y2={origin + rows * step} stroke={color} strokeOpacity={opacity} strokeWidth={0.65} />
              );
            } else {
              guides.push(
                <line
                  key={`v-${c}`}
                  x1={x}
                  y1={origin}
                  x2={x}
                  y2={origin + rows * step}
                  stroke={color}
                  strokeOpacity={opacity}
                  strokeWidth={0.75}
                  strokeDasharray={isDashed ? '4 5' : undefined}
                />
              );
            }
          }

          for (let r = 0; r <= rows; r++) {
            const y = origin + r * step;
            if (isDouble) {
              guides.push(
                <line key={`h-${r}-1`} x1={origin} y1={y - 1.5} x2={origin + cols * step} y2={y - 1.5} stroke={color} strokeOpacity={opacity} strokeWidth={0.65} />,
                <line key={`h-${r}-2`} x1={origin} y1={y + 1.5} x2={origin + cols * step} y2={y + 1.5} stroke={color} strokeOpacity={opacity} strokeWidth={0.65} />
              );
            } else {
              guides.push(
                <line
                  key={`h-${r}`}
                  x1={origin}
                  y1={y}
                  x2={origin + cols * step}
                  y2={y}
                  stroke={color}
                  strokeOpacity={opacity}
                  strokeWidth={0.75}
                  strokeDasharray={isDashed ? '4 5' : undefined}
                />
              );
            }
          }
        } else if (variant === 'dots') {
          for (let c = 0; c <= cols; c++) {
            for (let r = 0; r <= rows; r++) {
              guides.push(
                <circle
                  key={`dot-${c}-${r}`}
                  cx={origin + c * step}
                  cy={origin + r * step}
                  r={1.4}
                  fill={color}
                  fillOpacity={0.22}
                />
              );
            }
          }
        } else if (variant === 'crosses') {
          const arm = 4.5;
          for (let c = 0; c <= cols; c++) {
            for (let r = 0; r <= rows; r++) {
              const x = origin + c * step;
              const y = origin + r * step;
              guides.push(
                <path
                  key={`cross-${c}-${r}`}
                  d={`M ${x - arm} ${y} H ${x + arm} M ${x} ${y - arm} V ${y + arm}`}
                  stroke={color}
                  strokeOpacity={0.22}
                  strokeWidth={0.85}
                />
              );
            }
          }
        }
      }

      // Interactive sub-grid dots when drawing lines (excluded from export)
      if (isLineDrawingMode) {
        for (let c = 0; c <= cols * 2; c++) {
          for (let r = 0; r <= rows * 2; r++) {
            const x = origin + (c / 2) * step;
            const y = origin + (r / 2) * step;
            guides.push(
              <circle
                key={`sub-${c}-${r}`}
                cx={x}
                cy={y}
                r={c % 2 === 0 && r % 2 === 0 ? 2.4 : 1.7}
                fill={state.accentColor}
                fillOpacity={0.45}
                data-export-ignore="true"
              />
            );
          }
        }
      }

      // Ensure width/height are bounded cleanly
      void width;
      void height;
      return guides;
    }, [dims, state.primaryColor, state.accentColor, state.gridVariant, isLineDrawingMode]);

    // Print Crop Marks in outer margin
    const cropMarks = useMemo(() => {
      if (!state.showCropMarks) return null;
      const { width, height, outerMargin, cols, rows } = dims;
      const trim = outerMargin - 12;
      const markLen = 18;
      const gap = 7;
      const color = state.primaryColor;

      return (
        <g stroke={color} strokeOpacity={0.55} strokeWidth={1} fill="none">
          {/* Top-Left */}
          <line x1={trim - gap - markLen} y1={trim} x2={trim - gap} y2={trim} />
          <line x1={trim} y1={trim - gap - markLen} x2={trim} y2={trim - gap} />
          {/* Top-Right */}
          <line x1={width - trim + gap} y1={trim} x2={width - trim + gap + markLen} y2={trim} />
          <line x1={width - trim} y1={trim - gap - markLen} x2={width - trim} y2={trim - gap} />
          {/* Bottom-Left */}
          <line x1={trim - gap - markLen} y1={height - trim} x2={trim - gap} y2={height - trim} />
          <line x1={trim} y1={height - trim + gap} x2={trim} y2={height - trim + gap + markLen} />
          {/* Bottom-Right */}
          <line x1={width - trim + gap} y1={height - trim} x2={width - trim + gap + markLen} y2={height - trim} />
          <line x1={width - trim} y1={height - trim + gap} x2={width - trim} y2={height - trim + gap + markLen} />
          {/* Proof Slug */}
          <text
            x={width / 2}
            y={height - 12}
            textAnchor="middle"
            fill={color}
            fillOpacity={0.48}
            stroke="none"
            fontFamily="'IBM Plex Mono', monospace"
            fontSize={9}
            letterSpacing="0.18em"
          >
            {proofSlug ?? `MICROSPEC PROOF // ${cols}×${rows} // ${state.aspectRatio.label}`}
          </text>
        </g>
      );
    }, [state.showCropMarks, state.primaryColor, state.aspectRatio.label, proofSlug, dims]);

    // ─── Pointer Handlers ──────────────────────────────────────

    const handleElementPointerDown = useCallback(
      (e: React.PointerEvent<SVGGElement>, element: ElementNode) => {
        if (isLineDrawingMode) return;
        e.stopPropagation();
        const svg = internalRef.current;
        if (!svg) return;
        try {
          svg.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors on synthetic events
        }

        const pt = clientToSvgPoint(e.clientX, e.clientY, svg);
        if (!pt) return;

        const rect = getElementRect(element, dims);
        setDrag({
          elementId: element.id,
          startSvgX: pt.x,
          startSvgY: pt.y,
          gridX: element.x,
          gridY: element.y,
          isValid: true,
          hasMoved: false,
          offsetX: pt.x - rect.x,
          offsetY: pt.y - rect.y,
        });
      },
      [dims, isLineDrawingMode]
    );

    const handleResizeHandlePointerDown = useCallback(
      (e: React.PointerEvent<SVGGElement>, element: ElementNode) => {
        if (isLineDrawingMode) return;
        e.stopPropagation();
        const svg = internalRef.current;
        if (!svg) return;
        try {
          svg.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
        setResizeDrag({
          elementId: element.id,
          targetW: element.w,
          targetH: element.h,
          isValid: true,
        });
      },
      [isLineDrawingMode]
    );

    const handleCanvasPointerDown = useCallback(
      (e: React.PointerEvent<SVGSVGElement>) => {
        const svg = internalRef.current;
        if (!svg) return;
        const pt = clientToSvgPoint(e.clientX, e.clientY, svg);
        if (!pt) return;

        if (isLineDrawingMode) {
          try {
            svg.setPointerCapture(e.pointerId);
          } catch {
            // Ignore
          }
          const sub = pixelToSubGrid(pt.x, pt.y, dims);
          setLineStart(sub);
          setLineEnd(sub);
          return;
        }

        // Empty space tap -> select target cell and clear element selection
        const cell = pixelToGrid(pt.x, pt.y, dims);
        onSelectElement(null);
        onSelectEmptyCell(cell);
      },
      [isLineDrawingMode, dims, onSelectElement, onSelectEmptyCell]
    );

    const handleCanvasPointerMove = useCallback(
      (e: React.PointerEvent<SVGSVGElement>) => {
        const svg = internalRef.current;
        if (!svg) return;
        const pt = clientToSvgPoint(e.clientX, e.clientY, svg);
        if (!pt) return;

        if (isLineDrawingMode && lineStart) {
          setLineEnd(pixelToSubGrid(pt.x, pt.y, dims));
          return;
        }

        if (resizeDrag) {
          const el = state.elements.find((item) => item.id === resizeDrag.elementId);
          if (!el) return;
          const rect = getElementRect(el, dims);
          const step = dims.cellSize + dims.spacing;
          let rawW = Math.round((pt.x - rect.x + dims.spacing) / step);
          let rawH = Math.round((pt.y - rect.y + dims.spacing) / step);
          rawW = Math.max(1, Math.min(dims.cols - el.x, rawW));
          rawH = Math.max(1, Math.min(dims.rows - el.y, rawH));

          if (el.type === 'qrcode') {
            const side = Math.max(1, Math.min(dims.cols - el.x, dims.rows - el.y, Math.max(rawW, rawH)));
            rawW = side;
            rawH = side;
          }

          const valid = isValidPlacement(
            { x: el.x, y: el.y, w: rawW, h: rawH },
            dims,
            state.elements,
            el.id,
            el.type
          );

          setResizeDrag({
            elementId: el.id,
            targetW: rawW,
            targetH: rawH,
            isValid: valid,
          });
          return;
        }

        if (drag) {
          const dist = Math.hypot(pt.x - drag.startSvgX, pt.y - drag.startSvgY);
          const hasMoved = drag.hasMoved || dist > 6;
          if (!hasMoved) return;

          const el = state.elements.find((item) => item.id === drag.elementId);
          if (!el) return;

          const isLine = el.type === 'line';
          const cell = isLine
            ? pixelToSubGrid(pt.x - drag.offsetX, pt.y - drag.offsetY, dims)
            : pixelToGrid(
                pt.x - drag.offsetX + dims.cellSize / 2,
                pt.y - drag.offsetY + dims.cellSize / 2,
                dims
              );

          const valid = isValidPlacement(
            { x: cell.col, y: cell.row, w: el.w, h: el.h },
            dims,
            state.elements,
            el.id,
            el.type
          );

          setDrag((prev) =>
            prev
              ? {
                  ...prev,
                  hasMoved: true,
                  gridX: cell.col,
                  gridY: cell.row,
                  isValid: valid,
                }
              : null
          );
        }
      },
      [isLineDrawingMode, lineStart, resizeDrag, drag, dims, state.elements]
    );

    const handleCanvasPointerUp = useCallback(
      (e: React.PointerEvent<SVGSVGElement>) => {
        const svg = internalRef.current;
        if (svg) {
          try {
            if (svg.hasPointerCapture(e.pointerId)) {
              svg.releasePointerCapture(e.pointerId);
            }
          } catch {
            // Ignore
          }
        }

        if (isLineDrawingMode && lineStart && lineEnd) {
          if (lineStart.col !== lineEnd.col || lineStart.row !== lineEnd.row) {
            onAddLine(lineStart.col, lineStart.row, lineEnd.col, lineEnd.row);
          }
          setLineStart(null);
          setLineEnd(null);
          return;
        }

        if (resizeDrag) {
          const el = state.elements.find((item) => item.id === resizeDrag.elementId);
          if (
            el &&
            resizeDrag.isValid &&
            (resizeDrag.targetW !== el.w || resizeDrag.targetH !== el.h)
          ) {
            onResizeElement(
              el.id,
              el.x,
              el.y,
              resizeDrag.targetW,
              resizeDrag.targetH
            );
          }
          setResizeDrag(null);
          return;
        }

        if (drag) {
          const el = state.elements.find((item) => item.id === drag.elementId);
          if (!drag.hasMoved) {
            onSelectElement(drag.elementId);
          } else if (
            el &&
            drag.isValid &&
            (el.x !== drag.gridX || el.y !== drag.gridY)
          ) {
            onMoveElement(drag.elementId, drag.gridX, drag.gridY);
          }
          setDrag(null);
        }
      },
      [
        isLineDrawingMode,
        lineStart,
        lineEnd,
        resizeDrag,
        drag,
        state.elements,
        onAddLine,
        onResizeElement,
        onSelectElement,
        onMoveElement,
      ]
    );

    const handleCanvasPointerCancel = useCallback(() => {
      setDrag(null);
      setResizeDrag(null);
      setLineStart(null);
      setLineEnd(null);
    }, []);

    // Render blocks first, lines on top
    const orderedElements = useMemo(() => {
      const blocks = state.elements.filter((el) => el.type !== 'line');
      const lines = state.elements.filter((el) => el.type === 'line');
      return [...blocks, ...lines];
    }, [state.elements]);

    const selectedElement = selectedElementId
      ? state.elements.find((el) => el.id === selectedElementId) ?? null
      : null;

    const selectedRect =
      isInteractive && selectedElement && !isLineDrawingMode
        ? getElementRect(selectedElement, dims)
        : null;

    const dragTargetGhost = useMemo(() => {
      if (!drag || !drag.hasMoved) return null;
      const el = state.elements.find((item) => item.id === drag.elementId);
      if (!el) return null;
      const rect = getElementRect(
        { x: drag.gridX, y: drag.gridY, w: el.w, h: el.h, type: el.type },
        dims
      );
      const color = drag.isValid ? state.accentColor : '#FF4D6D';
      if (el.type === 'line') {
        const isDown = el.content.includes('down');
        return (
          <line
            x1={rect.x}
            y1={isDown ? rect.y : rect.y + rect.height}
            x2={rect.x + rect.width}
            y2={isDown ? rect.y + rect.height : rect.y}
            stroke={color}
            strokeWidth={4}
            strokeDasharray="6 4"
            data-export-ignore="true"
          />
        );
      }
      return (
        <rect
          x={rect.x}
          y={rect.y}
          width={rect.width}
          height={rect.height}
          rx={6}
          fill={color}
          fillOpacity={0.14}
          stroke={color}
          strokeWidth={2}
          strokeDasharray={drag.isValid ? undefined : '6 4'}
          data-export-ignore="true"
        />
      );
    }, [drag, state.elements, state.accentColor, dims]);

    const resizeTargetGhost = useMemo(() => {
      if (!resizeDrag) return null;
      const el = state.elements.find((item) => item.id === resizeDrag.elementId);
      if (!el) return null;
      const rect = getElementRect(
        { x: el.x, y: el.y, w: resizeDrag.targetW, h: resizeDrag.targetH },
        dims
      );
      const color = resizeDrag.isValid ? state.accentColor : '#FF4D6D';
      return (
        <rect
          x={rect.x}
          y={rect.y}
          width={rect.width}
          height={rect.height}
          rx={6}
          fill={color}
          fillOpacity={0.15}
          stroke={color}
          strokeWidth={2.2}
          strokeDasharray="6 4"
          data-export-ignore="true"
        />
      );
    }, [resizeDrag, state.elements, state.accentColor, dims]);

    const targetCellHighlight = useMemo(() => {
      if (!targetCell || selectedElementId || isLineDrawingMode) return null;
      const occupied = state.elements.some(
        (el) =>
          el.type !== 'line' &&
          targetCell.col >= el.x &&
          targetCell.col < el.x + el.w &&
          targetCell.row >= el.y &&
          targetCell.row < el.y + el.h
      );
      if (occupied) return null;
      const rect = getElementRect(
        { x: targetCell.col, y: targetCell.row, w: 1, h: 1 },
        dims
      );
      return (
        <rect
          x={rect.x + 2}
          y={rect.y + 2}
          width={Math.max(4, rect.width - 4)}
          height={Math.max(4, rect.height - 4)}
          rx={6}
          fill={state.accentColor}
          fillOpacity={0.08}
          stroke={state.accentColor}
          strokeWidth={1.8}
          strokeDasharray="5 4"
          strokeOpacity={0.65}
          pointerEvents="none"
          data-export-ignore="true"
        />
      );
    }, [targetCell, selectedElementId, isLineDrawingMode, state.elements, state.accentColor, dims]);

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
          userSelect: 'none',
          pointerEvents: isInteractive ? undefined : 'none',
        }}
        onPointerDown={isInteractive ? handleCanvasPointerDown : undefined}
        onPointerMove={isInteractive ? handleCanvasPointerMove : undefined}
        onPointerUp={isInteractive ? handleCanvasPointerUp : undefined}
        onPointerCancel={isInteractive ? handleCanvasPointerCancel : undefined}
      >
        <defs>
          <filter id={bloomFilterId} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3.5" result="blur" />
            <feColorMatrix
              in="blur"
              type="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1.25 0"
              result="glow"
            />
            <feMerge>
              <feMergeNode in="glow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Background Layer (stripped on transparent PNG export and in composite mode) */}
        {!compositeMode && (
          <rect
            x={0}
            y={0}
            width={dims.width}
            height={dims.height}
            fill={state.backgroundColor}
            data-export-bg="true"
          />
        )}

        {/* Grid Guides */}
        {!compositeMode && gridGuides}

        {/* Print Crop Marks */}
        {!compositeMode && cropMarks}

        {/* Main Artwork Layer */}
        <g filter={!compositeMode && state.texture === 'crt' ? `url(#${bloomFilterId})` : undefined}>
          {isInteractive && targetCellHighlight}
          {isInteractive && dragTargetGhost}
          {isInteractive && resizeTargetGhost}

          {orderedElements.map((element) => {
            const isBeingDragged = isInteractive && drag?.elementId === element.id && drag.hasMoved;
            const displayEl = isBeingDragged
              ? { ...element, x: drag.gridX, y: drag.gridY }
              : element;
            const rect = getElementRect(displayEl, dims);
            const isLine = element.type === 'line';
            const isDown = element.content.includes('down');

            return (
              <g
                key={element.id}
                transform={`translate(${rect.x}, ${rect.y})`}
                style={{
                  cursor: !isInteractive
                    ? 'default'
                    : isLineDrawingMode
                    ? 'crosshair'
                    : drag
                    ? 'grabbing'
                    : 'grab',
                  opacity: isBeingDragged ? 0.6 : 1,
                }}
                onPointerDown={
                  isInteractive ? (e) => handleElementPointerDown(e, element) : undefined
                }
              >
                {/* Generous Hit Area */}
                {isInteractive && (isLine ? (
                  <line
                    x1={0}
                    y1={isDown ? 0 : rect.height}
                    x2={rect.width}
                    y2={isDown ? rect.height : 0}
                    stroke="transparent"
                    strokeWidth={28}
                    strokeLinecap="round"
                    data-export-ignore="true"
                  />
                ) : (
                  <rect
                    x={0}
                    y={0}
                    width={rect.width}
                    height={rect.height}
                    fill="transparent"
                    data-export-ignore="true"
                  />
                ))}

                <ElementContent
                  element={element}
                  rect={rect}
                  state={state}
                  dims={dims}
                />
              </g>
            );
          })}

          {/* Selection Frame & Corner Resize Handle */}
          {selectedElement && selectedRect && (
            <g data-export-ignore="true">
              <rect
                x={selectedRect.x - 4}
                y={selectedRect.y - 4}
                width={Math.max(8, selectedRect.width + 8)}
                height={Math.max(8, selectedRect.height + 8)}
                rx={6}
                fill="none"
                stroke={state.accentColor}
                strokeWidth={2}
                strokeDasharray="6 4"
                pointerEvents="none"
              />
              {selectedElement.type !== 'line' && (
                <g
                  transform={`translate(${selectedRect.x + selectedRect.width}, ${selectedRect.y + selectedRect.height})`}
                  style={{ cursor: 'nwse-resize' }}
                  onPointerDown={(e) => handleResizeHandlePointerDown(e, selectedElement)}
                >
                  <circle cx={0} cy={0} r={18} fill="transparent" />
                  <circle
                    cx={0}
                    cy={0}
                    r={9}
                    fill={state.accentColor}
                    stroke={state.backgroundColor}
                    strokeWidth={2.5}
                  />
                </g>
              )}
            </g>
          )}

          {/* Live Line Drawing Preview */}
          {isInteractive && isLineDrawingMode && lineStart && lineEnd && (() => {
            const origin = dims.outerMargin - dims.spacing / 2;
            const step = dims.cellSize + dims.spacing;
            return (
              <line
                x1={origin + lineStart.col * step}
                y1={origin + lineStart.row * step}
                x2={origin + lineEnd.col * step}
                y2={origin + lineEnd.row * step}
                stroke={state.accentColor}
                strokeWidth={Math.max(2, state.lineThickness)}
                strokeLinecap="round"
                strokeDasharray="6 4"
                data-export-ignore="true"
              />
            );
          })()}
        </g>
      </svg>
    );
  }
);
