import { useState, useRef, useCallback } from 'react';
import type { GridState, AspectRatio, ElementType, ElementNode } from './types/state';
import {
  DEFAULT_STATE,
  ASPECT_RATIOS,
  FONT_OPTIONS,
  PRIMARY_COLORS,
  BG_COLORS,
} from './types/state';
import { SvgCanvas } from './components/SvgCanvas';
import {
  BottomSheet,
  SliderControl,
  ColorSwatches,
  ChipSelector,
} from './components/Controls';
import { AssetPicker } from './components/AssetPicker';
import { randomizeGrid } from './logic/randomizer';
import { downloadSvg, exportImage } from './logic/exportPipeline';
import {
  isValidPlacement,
  getCanvasDimensions,
  findResizePosition,
  canResizeCanvas,
} from './logic/gridEngine';

// ─── UID Generator ─────────────────────────────────────────────

let _uid = 0;
function uid(): string {
  return `el_${Date.now()}_${_uid++}`;
}

// ─── App ───────────────────────────────────────────────────────

export default function App() {
  const [state, setState] = useState<GridState>(() => {
    const initial = { ...DEFAULT_STATE };
    initial.elements = randomizeGrid(initial);
    return initial;
  });

  const [sheetOpen, setSheetOpen] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<string | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [isLineMode, setIsLineMode] = useState(false);
  const [placementPending, setPlacementPending] = useState<{
    type: ElementType;
    content: string;
    w: number;
    h: number;
  } | null>(null);

  const [notification, setNotification] = useState<string | null>(null);
  const [selectionAmbiguity, setSelectionAmbiguity] = useState<{
    elements: ElementNode[];
    x: number;
    y: number;
  } | null>(null);
  const notificationTimer = useRef<number | null>(null);

  const showNotification = useCallback((msg: string) => {
    setNotification(msg);
    if (notificationTimer.current) window.clearTimeout(notificationTimer.current);
    notificationTimer.current = window.setTimeout(() => {
      setNotification(null);
    }, 3000);
  }, []);

  const svgRef = useRef<SVGSVGElement>(null);

  // ─── State Updater ───────────────────────────────────────────

  const updateState = useCallback((patch: Partial<GridState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  // ─── Element CRUD ────────────────────────────────────────────

  const handleMoveElement = useCallback(
    (elementId: string, newX: number, newY: number) => {
      setState((prev) => ({
        ...prev,
        elements: prev.elements.map((el) =>
          el.id === elementId ? { ...el, x: newX, y: newY } : el
        ),
      }));
    },
    []
  );

  const handleDeleteElement = useCallback(() => {
    if (!selectedElementId) return;
    setState((prev) => ({
      ...prev,
      elements: prev.elements.filter((el) => el.id !== selectedElementId),
    }));
    setSelectedElementId(null);
  }, [selectedElementId]);

  const handleSelectElement = useCallback((id: string | null) => {
    setSelectedElementId(id);
  }, []);

  /** Live-edit text content of the selected element */
  const handleEditTextContent = useCallback(
    (newContent: string) => {
      if (!selectedElementId) return;
      setState((prev) => ({
        ...prev,
        elements: prev.elements.map((el) =>
          el.id === selectedElementId ? { ...el, content: newContent.toUpperCase() } : el
        ),
      }));
    },
    [selectedElementId]
  );

  /** Resize an element — tries all anchor positions to find space */
  const handleResizeElement = useCallback(
    (newW: number, newH: number) => {
      if (!selectedElementId) return;
      setState((prev) => {
        const el = prev.elements.find((e) => e.id === selectedElementId);
        if (!el) return prev;
        if (el.w === newW && el.h === newH) return prev; // No change

        const dims = getCanvasDimensions(prev);
        const pos = findResizePosition(el, newW, newH, dims, prev.elements);

        if (!pos) return prev; // No valid position found

        return {
          ...prev,
          elements: prev.elements.map((e) =>
            e.id === selectedElementId
              ? { ...e, x: pos.x, y: pos.y, w: newW, h: newH }
              : e
          ),
        };
      });
    },
    [selectedElementId]
  );

  /** Update text alignment */
  const handleTextAlign = useCallback(
    (align: 'left' | 'center' | 'right') => {
      if (!selectedElementId) return;
      setState((prev) => ({
        ...prev,
        elements: prev.elements.map((e) =>
          e.id === selectedElementId ? { ...e, align } : e
        ),
      }));
    },
    [selectedElementId]
  );

  const handleAddLine = useCallback((x1: number, y1: number, x2: number, y2: number) => {
    setState((prev) => ({
      ...prev,
      elements: [
        ...prev.elements,
        {
          id: uid(),
          type: 'line',
          content: (x1 < x2 && y1 < y2) || (x1 > x2 && y1 > y2) ? 'solid-down' : 'solid-up',
          x: Math.min(x1, x2),
          y: Math.min(y1, y2),
          w: Math.abs(x1 - x2),
          h: Math.abs(y1 - y2),
        },
      ],
    }));
  }, []);

  // ─── Asset Picker → Placement ────────────────────────────────

  const handleAssetSelect = useCallback(
    (type: ElementType, content: string, w: number, h: number) => {
      setPickerOpen(false);
      setSelectedElementId(null);
      if (type === 'line') {
        setIsLineMode(true);
      } else {
        setPlacementPending({ type, content, w, h });
        setIsLineMode(false);
      }
      // Close the bottom sheet so the canvas is visible
      setSheetOpen(false);
    },
    []
  );

  const handleTapCell = useCallback(
    (col: number, row: number) => {
      const dims = getCanvasDimensions(state);
      
      if (placementPending) {
        const candidate = {
          x: col,
          y: row,
          w: placementPending.w,
          h: placementPending.h,
        };

        if (isValidPlacement(candidate, dims, state.elements, undefined, placementPending.type)) {
          setState((prev) => ({
            ...prev,
            elements: [
              ...prev.elements,
              {
                id: uid(),
                type: placementPending.type,
                content: placementPending.content,
                x: col,
                y: row,
                w: placementPending.w,
                h: placementPending.h,
              },
            ],
          }));
          setPlacementPending(null);
        } else {
          showNotification("SPACE OCCUPIED");
        }
        return;
      }

      // No placement pending: Handle selection
      const clickedElements = state.elements.filter(
        (el) =>
          col >= el.x &&
          col < el.x + el.w &&
          row >= el.y &&
          row < el.y + el.h
      );

      if (clickedElements.length > 1) {
        setSelectionAmbiguity({ elements: clickedElements, x: col, y: row });
      } else if (clickedElements.length === 1) {
        setSelectedElementId(clickedElements[0].id);
      } else {
        setSelectedElementId(null);
      }
    },
    [placementPending, state, showNotification]
  );

  const cancelPlacement = useCallback(() => {
    setPlacementPending(null);
    setIsLineMode(false);
  }, []);

  // ─── Other handlers ──────────────────────────────────────────

  const handleRandomize = useCallback(() => {
    setState((prev) => ({
      ...prev,
      elements: randomizeGrid(prev),
    }));
    setSelectedElementId(null);
    setPlacementPending(null);
  }, []);

  const handleExportSvg = useCallback(() => {
    if (!svgRef.current) return;
    setExportingFormat('SVG');
    setTimeout(() => {
      downloadSvg(svgRef.current!);
      setExportingFormat(null);
    }, 100);
  }, []);

  const handleExportPng = useCallback(async () => {
    if (!svgRef.current) return;
    setExportingFormat('PNG');
    await exportImage(svgRef.current, state, 'png', 3);
    setExportingFormat(null);
  }, [state]);

  const handleExportJpg = useCallback(async () => {
    if (!svgRef.current) return;
    setExportingFormat('JPG');
    await exportImage(svgRef.current, state, 'jpg', 3);
    setExportingFormat(null);
  }, [state]);

  const handleAspectChange = useCallback((ar: AspectRatio) => {
    setState((prev) => {
      const oldDims = getCanvasDimensions(prev);
      const newCols = prev.gridResolution * ar.w;
      const newRows = prev.gridResolution * ar.h;

      const result = canResizeCanvas(
        prev.elements,
        oldDims.cols,
        oldDims.rows,
        newCols,
        newRows
      );

      if (!result.success) {
        showNotification("Cannot resize: some elements would be outside the new boundaries.");
        return prev;
      }

      return {
        ...prev,
        aspectRatio: ar,
        elements: result.shiftedElements || prev.elements
      };
    });
    setSelectedElementId(null);
    setPlacementPending(null);
  }, []);

  // ─── Render ──────────────────────────────────────────────────

  const canvasAspect = `${state.aspectRatio.w} / ${state.aspectRatio.h}`;
  const selectedElement = selectedElementId
    ? state.elements.find((el) => el.id === selectedElementId)
    : null;

  return (
    <div 
      className={`app ${sheetOpen ? 'app--sheet-open' : ''}`}
      style={{ '--accent': state.primaryColor } as React.CSSProperties}
    >
      {/* Header */}
      <header className="header">
        <div className="header__brand">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2L2 7l10 5 10-5-10-5z" />
            <path d="M2 17l10 5 10-5" />
            <path d="M2 12l10 5 10-5" />
          </svg>
          <span>Anti-Gravity</span>
        </div>
        <div className="header__actions">
          {exportingFormat && (
            <span className="header__export-indicator">
              Exporting {exportingFormat}…
            </span>
          )}
          {selectedElement && (
            <button className="btn-icon btn-icon--danger" onClick={handleDeleteElement} title="Delete element">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
            </button>
          )}
        </div>
      </header>

      {/* Placement mode banner */}
      {(placementPending || isLineMode) && (
        <div className="placement-banner">
          <span>
            {isLineMode ? (
              <>Drag to create <strong>LINES</strong></>
            ) : (
              <>
                Tap a cell to place{' '}
                <strong>
                  {placementPending?.type === 'icon'
                    ? placementPending.content
                    : `"${placementPending?.content}"`}
                </strong>
              </>
            )}
          </span>
          <button className="placement-banner__cancel" onClick={cancelPlacement}>
            Cancel
          </button>
        </div>
      )}

      {/* Edit Bar — appears when any element is selected */}
      {selectedElement && !placementPending && (
        <div className="text-edit-bar">
          {/* Text input (text elements only) */}
          {selectedElement.type === 'text' && (
            <textarea
              className="text-edit-bar__input text-edit-bar__input--textarea"
              value={selectedElement.content}
              onChange={(e) => {
                const lines = e.target.value.split('\n');
                if (lines.length <= 3) {
                  handleEditTextContent(e.target.value);
                }
              }}
              maxLength={60}
              spellCheck={false}
              autoComplete="off"
            />
          )}

          {/* QR/Barcode input */}
          {(selectedElement.type === 'qrcode' || selectedElement.type === 'barcode') && (
            <input
              type="text"
              className="text-edit-bar__input"
              value={selectedElement.content}
              onChange={(e) => {
                const val = selectedElement.type === 'barcode' 
                  ? e.target.value.replace(/[^0-9]/g, '') 
                  : e.target.value;
                handleEditTextContent(val);
              }}
              spellCheck={false}
              autoComplete="off"
            />
          )}

          {/* Element type label (icon elements only) */}
          {selectedElement.type === 'icon' && (
            <span className="text-edit-bar__label">{selectedElement.content}</span>
          )}

          {/* Size chips — different options for text vs icon */}
          <div className="text-edit-bar__sizes">
            {selectedElement.type === 'text' && (
              <>
                {[1, 2, 3, 4].map((w) => (
                  <button
                    key={w}
                    className={`text-edit-bar__size-btn ${
                      selectedElement.w === w && selectedElement.h === 1
                        ? 'text-edit-bar__size-btn--active'
                        : ''
                    }`}
                    onClick={() => handleResizeElement(w, 1)}
                  >
                    {w}×1
                  </button>
                ))}
              </>
            )}
            {selectedElement.type === 'text' && (
              <>
                <div className="text-edit-bar__divider" />
                {(['left', 'center', 'right'] as const).map((a) => (
                  <button
                    key={a}
                    className={`text-edit-bar__size-btn ${
                      (selectedElement.align || 'center') === a ? 'text-edit-bar__size-btn--active' : ''
                    }`}
                    onClick={() => handleTextAlign(a)}
                    title={`Align ${a}`}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      {a === 'left' && (
                        <>
                          <line x1="21" y1="6" x2="3" y2="6" />
                          <line x1="15" y1="12" x2="3" y2="12" />
                          <line x1="19" y1="18" x2="3" y2="18" />
                        </>
                      )}
                      {a === 'center' && (
                        <>
                          <line x1="21" y1="6" x2="3" y2="6" />
                          <line x1="17" y1="12" x2="7" y2="12" />
                          <line x1="19" y1="18" x2="5" y2="18" />
                        </>
                      )}
                      {a === 'right' && (
                        <>
                          <line x1="21" y1="6" x2="3" y2="6" />
                          <line x1="21" y1="12" x2="9" y2="12" />
                          <line x1="21" y1="18" x2="5" y2="18" />
                        </>
                      )}
                    </svg>
                  </button>
                ))}
              </>
            )}
            {selectedElement.type === 'line' && (
              <>
                <span className="text-edit-bar__label">LINE</span>
              </>
            )}
            {selectedElement.type === 'icon' && (
              <>
                <button
                  className={`text-edit-bar__size-btn ${
                    selectedElement.w === 1 && selectedElement.h === 1
                      ? 'text-edit-bar__size-btn--active'
                      : ''
                  }`}
                  onClick={() => handleResizeElement(1, 1)}
                >
                  1×1
                </button>
                <button
                  className={`text-edit-bar__size-btn ${
                    selectedElement.w === 2 && selectedElement.h === 2
                      ? 'text-edit-bar__size-btn--active'
                      : ''
                  }`}
                  onClick={() => handleResizeElement(2, 2)}
                >
                  2×2
                </button>
              </>
            )}
            {selectedElement.type === 'qrcode' && (
              <>
                <button
                  className={`text-edit-bar__size-btn ${selectedElement.w === 1 ? 'text-edit-bar__size-btn--active' : ''}`}
                  onClick={() => handleResizeElement(1, 1)}
                >
                  1×1
                </button>
                <button
                  className={`text-edit-bar__size-btn ${selectedElement.w === 2 ? 'text-edit-bar__size-btn--active' : ''}`}
                  onClick={() => handleResizeElement(2, 2)}
                >
                  2×2
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Canvas Area */}
      <main className="canvas-area">
        <div
          className={`canvas-container ${state.texture === 'crt' ? 'canvas-container--crt' : ''}`}
          style={{ aspectRatio: canvasAspect }}
        >
          <div className={`texture-overlay ${state.texture !== 'none' ? 'texture-overlay--active' : ''} texture-overlay--${state.texture}`} />
          <SvgCanvas
            ref={svgRef}
            state={state}
            onMoveElement={handleMoveElement}
            onSelectElement={handleSelectElement}
            selectedElementId={selectedElementId}
            onTapCell={handleTapCell}
            isLineDrawingMode={isLineMode}
            onAddLine={handleAddLine}
            placementGhost={
              placementPending
                ? { w: placementPending.w, h: placementPending.h }
                : null
            }
          />
        </div>
      </main>

      {/* FAB: Add Element */}
      {!placementPending && (
        <button
          className="fab"
          onClick={() => {
            setPickerOpen(true);
            setSelectedElementId(null);
          }}
          title="Add element"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5v14" />
            <path d="M5 12h14" />
          </svg>
        </button>
      )}

      {/* Asset Picker Modal */}
      <AssetPicker
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={handleAssetSelect}
      />

      {selectionAmbiguity && (
        <div className="ambiguity-overlay" onClick={() => setSelectionAmbiguity(null)}>
          <div className="ambiguity-menu" onClick={(e) => e.stopPropagation()}>
            <div className="ambiguity-menu__header">Select Element</div>
            <div className="ambiguity-menu__list">
              {selectionAmbiguity.elements.map((el) => (
                <button
                  key={el.id}
                  className="ambiguity-menu__item"
                  onClick={() => {
                    setSelectedElementId(el.id);
                    setSelectionAmbiguity(null);
                  }}
                >
                  <span className="ambiguity-menu__type">{el.type.toUpperCase()}</span>
                  <span className="ambiguity-menu__content">
                    {el.type === 'icon' ? el.content : el.content.split('\n')[0]}
                  </span>
                </button>
              ))}
            </div>
            <button className="ambiguity-menu__cancel" onClick={() => setSelectionAmbiguity(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Bottom Sheet */}
      <BottomSheet
        isOpen={sheetOpen}
        onToggle={() => setSheetOpen((prev) => !prev)}
      >
        {/* Quick Actions */}
        <div className="controls-section">
          <div className="action-bar">
            <button className="btn btn--primary" onClick={handleRandomize}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M23 4v6h-6" />
                <path d="M1 20v-6h6" />
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
              </svg>
              Randomize
            </button>
            <button className="btn btn--ghost" onClick={handleExportSvg}>SVG</button>
            <button className="btn btn--ghost" onClick={handleExportPng}>PNG</button>
            <button className="btn btn--ghost" onClick={handleExportJpg}>JPG</button>
          </div>
        </div>

        {/* Grid Parameters */}
        <div className="controls-section">
          <h3 className="controls-section__title">Grid</h3>
          
          {notification && (
            <div className="grid-notification">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              {notification}
            </div>
          )}

          <SliderControl
            label="Resolution"
            value={state.gridResolution}
            min={2}
            max={8}
            onChange={(v) => {
              setState((prev) => {
                const oldDims = getCanvasDimensions(prev);
                const newCols = v * prev.aspectRatio.w;
                const newRows = v * prev.aspectRatio.h;

                const result = canResizeCanvas(
                  prev.elements,
                  oldDims.cols,
                  oldDims.rows,
                  newCols,
                  newRows
                );

                if (!result.success) {
                  showNotification("Existing elements need more grid space.");
                  return prev;
                }

                return {
                  ...prev,
                  gridResolution: v,
                  elements: result.shiftedElements || prev.elements
                };
              });
              setSelectedElementId(null);
            }}
          />
          <SliderControl
            label="Spacing"
            value={state.gridSpacing}
            min={0}
            max={60}
            unit="px"
            onChange={(v) => updateState({ gridSpacing: v })}
          />
          <SliderControl
            label="Icon Stroke"
            value={state.strokeWidth}
            min={0.5}
            max={4}
            step={0.25}
            unit="px"
            onChange={(v) => updateState({ strokeWidth: v })}
          />
          <SliderControl
            label="Line Weight"
            value={state.lineThickness}
            min={0.5}
            max={8}
            step={0.25}
            unit="px"
            onChange={(v) => updateState({ lineThickness: v })}
          />
        </div>

        {/* Aspect Ratio */}
        <div className="controls-section">
          <ChipSelector
            label="Aspect Ratio"
            options={ASPECT_RATIOS.map((ar) => ({
              value: ar,
              label: ar.label,
            }))}
            activeValue={state.aspectRatio}
            onChange={handleAspectChange}
            compareBy={(a, b) => a.w === b.w && a.h === b.h}
          />
        </div>

        {/* Colors */}
        <div className="controls-section">
          <ColorSwatches
            label="Stroke Color"
            colors={PRIMARY_COLORS}
            activeColor={state.primaryColor}
            onChange={(c) => updateState({ primaryColor: c })}
          />
          <ColorSwatches
            label="Background"
            colors={BG_COLORS}
            activeColor={state.backgroundColor}
            onChange={(c) => updateState({ backgroundColor: c })}
          />
        </div>

        {/* Typography */}
        <div className="controls-section">
          <ChipSelector
            label="Typography"
            options={FONT_OPTIONS.map((f) => ({
              value: f.family,
              label: f.name,
            }))}
            activeValue={state.fontFamily}
            onChange={(f) => updateState({ fontFamily: f })}
          />
        </div>

        {/* Textures */}
        <div className="controls-section">
          <ChipSelector
            label="Texture"
            options={[
              { value: 'none', label: 'None' },
              { value: 'crt', label: 'CRT' },
              { value: 'foil', label: 'Foil' },
              { value: 'grain', label: 'Grain' },
            ]}
            activeValue={state.texture}
            onChange={(t) => updateState({ texture: t as any })}
          />
        </div>
      </BottomSheet>
    </div>
  );
}
