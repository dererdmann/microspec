import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  Grid2x2,
  Info,
  Layers,
  Plus,
  Redo2,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import type {
  AspectRatio,
  ColorPalette,
  CompositeType,
  CompositionArchetype,
  ElementNode,
  ElementProps,
  ElementType,
  GridDensity,
  GridState,
} from './types/state';
import { DEFAULT_STATE } from './types/state';
import type { Preset } from './data/presets';
import {
  PRESETS,
  deleteUserPreset,
  loadUserPresets,
  saveUserPreset,
} from './data/presets';
import { TEXTURE_DEFS } from './data/textures';
import {
  COMPOSITE_DEFS,
  buildCompositeGraphicState,
  getCompositeDef,
} from './data/composites';
import {
  findBestSlot,
  findResizePosition,
  getCanvasDimensions,
  getGridCounts,
  isValidPlacement,
  reflowElementsForGrid,
} from './logic/gridEngine';
import { composeGrid, nextPalette, shuffleLayout } from './logic/composer';
import { randomSeed } from './logic/prng';
import {
  downloadSvg,
  exportCompositeImage,
  exportImage,
} from './logic/exportPipeline';
import { SvgCanvas } from './components/SvgCanvas';
import { CompositeStage } from './components/CompositeStage';
import { DockAdd } from './components/DockAdd';
import { DockEdit } from './components/DockEdit';
import { DockStyle } from './components/DockStyle';
import { DockPresets } from './components/DockPresets';
import { ExportSheet } from './components/ExportSheet';
import { InfoSheet } from './components/InfoSheet';
import { MobileDisclaimer } from './components/MobileDisclaimer';
import {
  MOBILE_BREAKPOINT_PX,
  MOBILE_NOTICE_DISMISSED_KEY,
} from './data/mobileDisclaimer';

// ─── Constants & Storage ───────────────────────────────────────

const STORAGE_KEY = 'microspec_state_v2';
const MAX_HISTORY = 40;

function wasMobileNoticeDismissed(): boolean {
  try {
    return sessionStorage.getItem(MOBILE_NOTICE_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

type DockTab = 'add' | 'edit' | 'style' | 'presets';

type HistoryState = {
  state: GridState;
  past: GridState[];
  future: GridState[];
};

let _uidSeq = 0;
function uid(): string {
  return `el_${Date.now().toString(36)}_${(_uidSeq++).toString(36)}`;
}

function getInitialState(): GridState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GridState>;
      if (
        parsed &&
        parsed.aspectRatio &&
        typeof parsed.aspectRatio.id === 'string' &&
        typeof parsed.gridDensity === 'number' &&
        Array.isArray(parsed.elements)
      ) {
        const validTexture =
          parsed.texture && parsed.texture in TEXTURE_DEFS
            ? parsed.texture
            : DEFAULT_STATE.texture;
        const validComposite: CompositeType =
          parsed.composite &&
          parsed.composite !== 'none' &&
          parsed.composite in COMPOSITE_DEFS
            ? parsed.composite
            : 'none';
        return {
          ...DEFAULT_STATE,
          ...parsed,
          texture: validTexture,
          composite: validComposite,
        };
      }
    }
  } catch {
    // Fall back to curated preset
  }

  return structuredClone(PRESETS[0].state);
}

// ─── App ───────────────────────────────────────────────────────

export default function App() {
  const [history, setHistory] = useState<HistoryState>(() => ({
    state: getInitialState(),
    past: [],
    future: [],
  }));
  const state = history.state;

  const [activeTab, setActiveTab] = useState<DockTab>('presets');
  const [dockOpen, setDockOpen] = useState(true);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [targetCell, setTargetCell] = useState<{ col: number; row: number } | null>(null);
  const [isLineMode, setIsLineMode] = useState(false);
  const [archetype, setArchetype] = useState<CompositionArchetype>('auto');
  const [userPresets, setUserPresets] = useState<Preset[]>(() => loadUserPresets());
  const [exportOpen, setExportOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [mobileNoticeDismissed, setMobileNoticeDismissed] = useState(wasMobileNoticeDismissed);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < MOBILE_BREAKPOINT_PX : false
  );
  const [exportingLabel, setExportingLabel] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [compositeView, setCompositeView] = useState<'composite' | 'flat'>('composite');

  const svgRef = useRef<SVGSVGElement>(null);
  const compositeSvgRef = useRef<SVGSVGElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<number | null>(null);
  const lastContinuousEdit = useRef<number>(0);

  const [stageBounds, setStageBounds] = useState<{ w: number; h: number }>({
    w: 360,
    h: 360,
  });

  // ─── Toast Helper ────────────────────────────────────────────

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // ─── Mobile Viewport Detection ──────────────────────────────

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT_PX - 1}px)`);
    const onChange = (e: MediaQueryListEvent) => setIsMobileViewport(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const mobileNoticeOpen = isMobileViewport && !mobileNoticeDismissed;

  const handleDismissMobileNotice = useCallback(() => {
    setMobileNoticeDismissed(true);
    try {
      sessionStorage.setItem(MOBILE_NOTICE_DISMISSED_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  // ─── Persistence ─────────────────────────────────────────────

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // ─── Responsive Stage Sizing ─────────────────────────────────

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const pad = rect.width >= 600 ? 36 : 20;
      setStageBounds({
        w: Math.max(120, rect.width - pad),
        h: Math.max(120, rect.height - pad),
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ─── History Mutators ────────────────────────────────────────

  const commitState = useCallback(
    (updater: Partial<GridState> | ((prev: GridState) => GridState)) => {
      setHistory((prev) => {
        const next =
          typeof updater === 'function'
            ? updater(prev.state)
            : { ...prev.state, ...updater };
        return {
          state: next,
          past: [...prev.past.slice(-(MAX_HISTORY - 1)), prev.state],
          future: [],
        };
      });
    },
    []
  );

  const commitContinuous = useCallback(
    (updater: Partial<GridState> | ((prev: GridState) => GridState)) => {
      const now = Date.now();
      const shouldPush = now - lastContinuousEdit.current > 650;
      lastContinuousEdit.current = now;

      setHistory((prev) => {
        const next =
          typeof updater === 'function'
            ? updater(prev.state)
            : { ...prev.state, ...updater };
        return {
          state: next,
          past: shouldPush
            ? [...prev.past.slice(-(MAX_HISTORY - 1)), prev.state]
            : prev.past,
          future: [],
        };
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1];
      return {
        state: previous,
        past: prev.past.slice(0, -1),
        future: [prev.state, ...prev.future.slice(0, MAX_HISTORY - 1)],
      };
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const next = prev.future[0];
      return {
        state: next,
        past: [...prev.past.slice(-(MAX_HISTORY - 1)), prev.state],
        future: prev.future.slice(1),
      };
    });
  }, []);

  // ─── Derived Canvas Dimensions & Frame Size ──────────────────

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

  const activeComposite: CompositeType = state.composite ?? 'none';
  const activeCompositeDef = useMemo(
    () => getCompositeDef(activeComposite),
    [activeComposite]
  );
  const isShowingComposite =
    Boolean(activeCompositeDef) && compositeView === 'composite';

  const compositeGraphicState = useMemo(
    () =>
      activeCompositeDef
        ? buildCompositeGraphicState(state, activeCompositeDef)
        : null,
    [state, activeCompositeDef]
  );

  const frameSize = useMemo(() => {
    const ratio =
      isShowingComposite && activeCompositeDef
        ? activeCompositeDef.aspectRatio
        : dims.width / Math.max(1, dims.height);
    let w = stageBounds.w;
    let h = w / ratio;
    if (h > stageBounds.h) {
      h = stageBounds.h;
      w = h * ratio;
    }
    const maxCap = 680;
    if (w > maxCap || h > maxCap) {
      const s = maxCap / Math.max(w, h);
      w *= s;
      h *= s;
    }
    return { width: Math.round(w), height: Math.round(h) };
  }, [
    isShowingComposite,
    activeCompositeDef,
    dims.width,
    dims.height,
    stageBounds,
  ]);

  // Keep selectedElementId valid if undo/redo or reflow removes it
  const selectedElement = useMemo(
    () =>
      selectedElementId
        ? state.elements.find((el) => el.id === selectedElementId) ?? null
        : null,
    [selectedElementId, state.elements]
  );

  // ─── Element CRUD Handlers ───────────────────────────────────

  const handleSelectElement = useCallback((id: string | null) => {
    setSelectedElementId(id);
    if (id) {
      setTargetCell(null);
      setActiveTab((prevTab) => (prevTab === 'add' ? prevTab : 'edit'));
      setDockOpen(true);
    }
  }, []);

  const handleSelectEmptyCell = useCallback((cell: { col: number; row: number }) => {
    setTargetCell(cell);
  }, []);

  const handleMoveElement = useCallback(
    (id: string, newX: number, newY: number) => {
      commitState((prev) => ({
        ...prev,
        elements: prev.elements.map((el) =>
          el.id === id ? { ...el, x: newX, y: newY } : el
        ),
      }));
    },
    [commitState]
  );

  const handleResizeElementRect = useCallback(
    (id: string, x: number, y: number, w: number, h: number) => {
      commitState((prev) => ({
        ...prev,
        elements: prev.elements.map((el) =>
          el.id === id ? { ...el, x, y, w, h } : el
        ),
      }));
    },
    [commitState]
  );

  const handleResizeFromInspector = useCallback(
    (id: string, newW: number, newH: number) => {
      const el = state.elements.find((item) => item.id === id);
      if (!el || (el.w === newW && el.h === newH)) return;
      const pos = findResizePosition(el, newW, newH, dims, state.elements);
      if (!pos) {
        showToast('Not enough adjacent empty cells');
        return;
      }
      commitState((prev) => ({
        ...prev,
        elements: prev.elements.map((item) =>
          item.id === id
            ? { ...item, x: pos.x, y: pos.y, w: newW, h: newH }
            : item
        ),
      }));
    },
    [state.elements, dims, commitState, showToast]
  );

  const handleUpdateElement = useCallback(
    (id: string, patch: Partial<ElementNode>) => {
      const isTextEdit = typeof patch.content === 'string';
      const fn = isTextEdit ? commitContinuous : commitState;
      fn((prev) => ({
        ...prev,
        elements: prev.elements.map((el) =>
          el.id === id ? { ...el, ...patch } : el
        ),
      }));
    },
    [commitContinuous, commitState]
  );

  const handleUpdateElementProps = useCallback(
    (id: string, propsPatch: Partial<ElementProps>) => {
      const isContinuous =
        typeof propsPatch.progress === 'number' ||
        typeof propsPatch.subtitle === 'string' ||
        typeof propsPatch.halftoneDensity === 'number';
      const fn = isContinuous ? commitContinuous : commitState;
      fn((prev) => ({
        ...prev,
        elements: prev.elements.map((el) =>
          el.id === id
            ? { ...el, props: { ...el.props, ...propsPatch } }
            : el
        ),
      }));
    },
    [commitContinuous, commitState]
  );

  const handleDuplicateElement = useCallback(
    (id: string) => {
      const source = state.elements.find((el) => el.id === id);
      if (!source || source.type === 'line') return;
      const slot = findBestSlot(source.w, source.h, dims, state.elements, [
        [1, 1],
      ]);
      if (!slot) {
        showToast('Grid is full');
        return;
      }
      const copy: ElementNode = {
        ...structuredClone(source),
        id: uid(),
        x: slot.x,
        y: slot.y,
        w: slot.w,
        h: slot.h,
        seed: randomSeed(),
      };
      commitState((prev) => ({
        ...prev,
        elements: [...prev.elements, copy],
      }));
      setSelectedElementId(copy.id);
    },
    [state.elements, dims, commitState, showToast]
  );

  const handleDeleteElement = useCallback(
    (id: string) => {
      commitState((prev) => ({
        ...prev,
        elements: prev.elements.filter((el) => el.id !== id),
      }));
      if (selectedElementId === id) setSelectedElementId(null);
    },
    [commitState, selectedElementId]
  );

  const handleClearAll = useCallback(() => {
    commitState({ elements: [] });
    setSelectedElementId(null);
    setTargetCell(null);
  }, [commitState]);

  const handleAddLine = useCallback(
    (x1: number, y1: number, x2: number, y2: number) => {
      const newLine: ElementNode = {
        id: uid(),
        type: 'line',
        content:
          (x1 < x2 && y1 < y2) || (x1 > x2 && y1 > y2)
            ? 'solid-down'
            : 'solid-up',
        x: Math.min(x1, x2),
        y: Math.min(y1, y2),
        w: Math.abs(x1 - x2),
        h: Math.abs(y1 - y2),
        tone: 'primary',
        seed: randomSeed(),
        props: { lineStyle: 'solid' },
      };
      commitState((prev) => ({
        ...prev,
        elements: [...prev.elements, newLine],
      }));
    },
    [commitState]
  );

  const handleQuickAdd = useCallback(
    (
      type: ElementType,
      content: string,
      w: number,
      h: number,
      props?: ElementProps
    ) => {
      setIsLineMode(false);

      if (type === 'line') {
        const y = Math.max(1, Math.floor(dims.rows / 2));
        const newLine: ElementNode = {
          id: uid(),
          type: 'line',
          content,
          x: 0,
          y,
          w: dims.cols,
          h: 0,
          tone: 'muted',
          seed: randomSeed(),
          props: props ?? { lineStyle: 'solid' },
        };
        commitState((prev) => ({
          ...prev,
          elements: [...prev.elements, newLine],
        }));
        setSelectedElementId(newLine.id);
        return;
      }

      let placement: { x: number; y: number; w: number; h: number } | null = null;

      // Try user's tapped empty cell first
      if (targetCell) {
        const clampedW = Math.min(w, dims.cols);
        const clampedH = Math.min(h, dims.rows);
        const shiftedX = Math.max(
          0,
          Math.min(targetCell.col, dims.cols - clampedW)
        );
        const shiftedY = Math.max(
          0,
          Math.min(targetCell.row, dims.rows - clampedH)
        );
        if (
          isValidPlacement(
            { x: shiftedX, y: shiftedY, w: clampedW, h: clampedH },
            dims,
            state.elements
          )
        ) {
          placement = { x: shiftedX, y: shiftedY, w: clampedW, h: clampedH };
        }
      }

      // Fall back to best open slot
      if (!placement) {
        const fallbacks: [number, number][] =
          type === 'qrcode' || type === 'radar'
            ? [[1, 1]]
            : [
                [Math.min(w, dims.cols), Math.min(h, dims.rows)],
                [Math.min(2, dims.cols), 1],
                [1, 1],
              ];
        placement = findBestSlot(w, h, dims, state.elements, fallbacks);
      }

      if (!placement) {
        showToast('Grid is full — remove an item or raise density');
        return;
      }

      const newEl: ElementNode = {
        id: uid(),
        type,
        content,
        x: placement.x,
        y: placement.y,
        w: placement.w,
        h: placement.h,
        align: type === 'text' ? 'center' : undefined,
        container: 'none',
        tone: 'primary',
        seed: randomSeed(),
        props,
      };

      commitState((prev) => ({
        ...prev,
        elements: [...prev.elements, newEl],
      }));
      setSelectedElementId(newEl.id);
      setTargetCell(null);
    },
    [dims, state.elements, targetCell, commitState, showToast]
  );

  // ─── Composition & Style Actions ─────────────────────────────

  const handleRemix = useCallback(
    (arch: CompositionArchetype = archetype) => {
      setIsLineMode(false);
      setTargetCell(null);
      setSelectedElementId(null);
      commitState((prev) => ({
        ...prev,
        elements: composeGrid(prev, arch),
      }));
    },
    [archetype, commitState]
  );

  const handleShuffleLayout = useCallback(() => {
    setSelectedElementId(null);
    commitState((prev) => ({
      ...prev,
      elements: shuffleLayout(prev),
    }));
  }, [commitState]);

  const handleNextPalette = useCallback(() => {
    commitState((prev) => {
      const p = nextPalette(prev.backgroundColor, prev.primaryColor);
      return {
        ...prev,
        backgroundColor: p.backgroundColor,
        primaryColor: p.primaryColor,
        accentColor: p.accentColor,
      };
    });
  }, [commitState]);

  const handleApplyPalette = useCallback(
    (p: ColorPalette) => {
      commitState({
        backgroundColor: p.backgroundColor,
        primaryColor: p.primaryColor,
        accentColor: p.accentColor,
      });
    },
    [commitState]
  );

  const handleChangeGridTopology = useCallback(
    (density: GridDensity, aspect: AspectRatio) => {
      const { cols, rows } = getGridCounts(aspect.id, density);
      setSelectedElementId(null);
      setTargetCell(null);
      commitState((prev) => ({
        ...prev,
        gridDensity: density,
        aspectRatio: aspect,
        elements: reflowElementsForGrid(prev.elements, cols, rows),
      }));
    },
    [commitState]
  );

  const handleSelectComposite = useCallback(
    (composite: CompositeType) => {
      if (composite !== 'none') {
        setCompositeView('composite');
        setIsLineMode(false);
        setSelectedElementId(null);
        setTargetCell(null);
      }
      commitState({ composite });
    },
    [commitState]
  );

  const handleLoadPreset = useCallback(
    (preset: Preset) => {
      setSelectedElementId(null);
      setTargetCell(null);
      setIsLineMode(false);
      commitState({
        ...structuredClone(preset.state),
        composite: preset.state.composite ?? 'none',
      });
      showToast(`Loaded "${preset.name}"`);
    },
    [commitState, showToast]
  );

  const handleSavePreset = useCallback(
    (name: string) => {
      const created: Preset = {
        id: `user_${Date.now()}`,
        name,
        description: `${state.aspectRatio.label} · ${state.elements.length} elements`,
        state: structuredClone(state),
        isUser: true,
      };
      setUserPresets(saveUserPreset(created));
      showToast(`Saved "${name}"`);
    },
    [state, showToast]
  );

  const handleDeleteUserPreset = useCallback((id: string) => {
    setUserPresets(deleteUserPreset(id));
  }, []);

  const handleLoadMobileNoticeInStudio = useCallback(
    (noticeState: GridState) => {
      setSelectedElementId(null);
      setTargetCell(null);
      setIsLineMode(false);
      setCompositeView('flat');
      commitState(() => structuredClone(noticeState));
      handleDismissMobileNotice();
      showToast('Loaded mobile advisory into studio');
    },
    [commitState, handleDismissMobileNotice, showToast]
  );

  // ─── Keyboard Shortcuts ──────────────────────────────────────

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA';

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if (e.key === 'Escape') {
        if (mobileNoticeOpen) handleDismissMobileNotice();
        else if (exportOpen) setExportOpen(false);
        else if (infoOpen) setInfoOpen(false);
        else if (isLineMode) setIsLineMode(false);
        else if (selectedElementId) setSelectedElementId(null);
        else if (targetCell) setTargetCell(null);
        return;
      }

      if (
        !isTyping &&
        (e.key === 'Backspace' || e.key === 'Delete') &&
        selectedElementId
      ) {
        e.preventDefault();
        handleDeleteElement(selectedElementId);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    mobileNoticeOpen,
    handleDismissMobileNotice,
    exportOpen,
    infoOpen,
    isLineMode,
    selectedElementId,
    targetCell,
    handleUndo,
    handleRedo,
    handleDeleteElement,
  ]);

  // ─── Export Handlers ─────────────────────────────────────────

  const handleExportPngFull = useCallback(async () => {
    if (activeCompositeDef && compositeGraphicState) {
      if (!compositeSvgRef.current) return;
      setExportingLabel(`${activeCompositeDef.label} PNG`);
      try {
        await exportCompositeImage(
          compositeSvgRef.current,
          compositeGraphicState,
          activeCompositeDef,
          'png'
        );
      } catch {
        showToast('Export failed');
      } finally {
        setExportingLabel(null);
        setExportOpen(false);
      }
      return;
    }
    if (!svgRef.current) return;
    setExportingLabel('PNG');
    try {
      await exportImage(svgRef.current, state, 'png', 3, true);
    } catch {
      showToast('Export failed');
    } finally {
      setExportingLabel(null);
      setExportOpen(false);
    }
  }, [activeCompositeDef, compositeGraphicState, state, showToast]);

  const handleExportPngTransparent = useCallback(async () => {
    if (!svgRef.current) return;
    setExportingLabel('Transparent PNG');
    try {
      await exportImage(svgRef.current, state, 'png', 3, false);
    } catch {
      showToast('Export failed');
    } finally {
      setExportingLabel(null);
      setExportOpen(false);
    }
  }, [state, showToast]);

  const handleExportJpg = useCallback(async () => {
    if (activeCompositeDef && compositeGraphicState) {
      if (!compositeSvgRef.current) return;
      setExportingLabel(`${activeCompositeDef.label} JPG`);
      try {
        await exportCompositeImage(
          compositeSvgRef.current,
          compositeGraphicState,
          activeCompositeDef,
          'jpg'
        );
      } catch {
        showToast('Export failed');
      } finally {
        setExportingLabel(null);
        setExportOpen(false);
      }
      return;
    }
    if (!svgRef.current) return;
    setExportingLabel('JPG');
    try {
      await exportImage(svgRef.current, state, 'jpg', 3, true);
    } catch {
      showToast('Export failed');
    } finally {
      setExportingLabel(null);
      setExportOpen(false);
    }
  }, [activeCompositeDef, compositeGraphicState, state, showToast]);

  const handleExportSvg = useCallback(async () => {
    if (!svgRef.current) return;
    setExportingLabel('SVG');
    try {
      await downloadSvg(svgRef.current, state);
    } catch {
      showToast('Export failed');
    } finally {
      setExportingLabel(null);
      setExportOpen(false);
    }
  }, [state, showToast]);

  // ─── Texture Overlay Style ───────────────────────────────────

  const textureOverlayStyle = useMemo((): React.CSSProperties => {
    if (activeComposite !== 'none' || state.texture === 'none' || state.textureIntensity <= 0) {
      return { opacity: 0 };
    }
    const intensityRatio = state.textureIntensity / 100;
    if (state.texture === 'crt') {
      return { opacity: intensityRatio };
    }
    const def = TEXTURE_DEFS[state.texture];
    if (!def?.url) return { opacity: 0 };

    return {
      backgroundImage: `url(${def.url})`,
      backgroundSize: state.texture === 'grain' ? '260px 260px' : 'cover',
      backgroundRepeat: state.texture === 'grain' ? 'repeat' : 'no-repeat',
      backgroundPosition: 'center',
      mixBlendMode: def.cssBlendMode as React.CSSProperties['mixBlendMode'],
      opacity: def.baseOpacity * intensityRatio,
    };
  }, [activeComposite, state.texture, state.textureIntensity]);

  // ─── Render ──────────────────────────────────────────────────

  return (
    <div
      className="app"
      data-ui-theme="apple"
      style={{ '--accent': state.accentColor } as React.CSSProperties}
    >
      {/* Top Bar */}
      <header className="topbar">
        <div className="topbar__brand">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="3" width="7" height="7" />
            <rect x="14" y="3" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" />
            <circle cx="17.5" cy="17.5" r="3.5" />
          </svg>
          <h1 className="topbar__title">MicroSpec</h1>
          <a
            href="https://dirk-lankamp.com/"
            className="topbar__byline"
            title="Back to Dirk Lankamp portfolio"
          >
            <span className="topbar__byline-sep" aria-hidden="true">/</span>
            <span className="topbar__byline-full">by Dirk Lankamp</span>
            <span className="topbar__byline-short">dl</span>
            <ArrowUpRight size={11} aria-hidden="true" />
          </a>
        </div>

        <div className="topbar__actions">
          <div className="topbar__icon-group" role="group" aria-label="Studio utilities">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setInfoOpen(true)}
              title="About MicroSpec &amp; FAQ"
              aria-label="About MicroSpec and FAQ"
            >
              <Info size={15} />
            </button>
            <button
              type="button"
              className="icon-btn"
              disabled={history.past.length === 0}
              onClick={handleUndo}
              title="Undo (Cmd+Z)"
              aria-label="Undo"
            >
              <Undo2 size={15} />
            </button>
            <button
              type="button"
              className="icon-btn"
              disabled={history.future.length === 0}
              onClick={handleRedo}
              title="Redo (Cmd+Shift+Z)"
              aria-label="Redo"
            >
              <Redo2 size={15} />
            </button>
          </div>
          <button
            type="button"
            className="topbar__btn topbar__btn--accent"
            onClick={() => handleRemix()}
            title="Generate new composition"
          >
            <Sparkles size={14} />
            <span>Remix</span>
          </button>
          <button
            type="button"
            className="topbar__btn topbar__btn--export"
            onClick={() => setExportOpen(true)}
            title="Export graphic"
          >
            <Download size={14} />
            <span>Export</span>
          </button>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <div className="workspace">
        {/* Responsive Preview Stage */}
        <main className="canvas-stage" ref={stageRef}>
          {toast && (
            <div className="stage-toast" role="status" aria-live="polite">
              {toast}
            </div>
          )}

          {isLineMode && (
            <div className="stage-pill">
              <span>Drag between grid dots to draw lines</span>
              <button
                type="button"
                className="stage-pill__close"
                onClick={() => setIsLineMode(false)}
              >
                <X size={13} />
                <span>Done</span>
              </button>
            </div>
          )}

          {activeCompositeDef && !isLineMode && (
            <div className="composite-toggle" role="group" aria-label="Stage view mode">
              <button
                type="button"
                aria-pressed={compositeView === 'composite'}
                className={`composite-toggle__btn ${
                  compositeView === 'composite' ? 'composite-toggle__btn--active' : ''
                }`}
                onClick={() => setCompositeView('composite')}
              >
                <Eye size={13} />
                <span>Composite</span>
              </button>
              <button
                type="button"
                aria-pressed={compositeView === 'flat'}
                className={`composite-toggle__btn ${
                  compositeView === 'flat' ? 'composite-toggle__btn--active' : ''
                }`}
                onClick={() => setCompositeView('flat')}
              >
                <Grid2x2 size={13} />
                <span>Flat</span>
              </button>
            </div>
          )}

          <div
            className={`canvas-frame ${
              !isShowingComposite && activeComposite === 'none' && state.texture === 'crt'
                ? 'canvas-frame--crt'
                : ''
            }`}
            style={{
              width: frameSize.width,
              height: frameSize.height,
            }}
          >
            {isShowingComposite && activeCompositeDef && compositeGraphicState ? (
              <CompositeStage
                ref={compositeSvgRef}
                composite={activeCompositeDef}
                graphicState={compositeGraphicState}
                frameWidth={frameSize.width}
                frameHeight={frameSize.height}
              />
            ) : (
              <>
                <div
                  className={`texture-overlay ${
                    activeComposite === 'none' && state.texture === 'crt'
                      ? 'texture-overlay--crt'
                      : ''
                  }`}
                  style={textureOverlayStyle}
                />
                <SvgCanvas
                  ref={svgRef}
                  state={state}
                  selectedElementId={selectedElement?.id ?? null}
                  targetCell={targetCell}
                  isLineDrawingMode={isLineMode}
                  onSelectElement={handleSelectElement}
                  onSelectEmptyCell={handleSelectEmptyCell}
                  onMoveElement={handleMoveElement}
                  onResizeElement={handleResizeElementRect}
                  onAddLine={handleAddLine}
                />
              </>
            )}
          </div>

          {/* Offscreen SVG mount only while Export modal is open so both flat & composite exports work from either view */}
          {exportOpen && activeCompositeDef && compositeGraphicState && (
            <div className="offscreen-export-svg" aria-hidden="true">
              {isShowingComposite ? (
                <SvgCanvas
                  ref={svgRef}
                  state={state}
                  selectedElementId={null}
                  targetCell={null}
                  isLineDrawingMode={false}
                  onSelectElement={() => {}}
                  onSelectEmptyCell={() => {}}
                  onMoveElement={() => {}}
                  onResizeElement={() => {}}
                  onAddLine={() => {}}
                />
              ) : (
                <SvgCanvas
                  ref={compositeSvgRef}
                  state={compositeGraphicState}
                  selectedElementId={null}
                  targetCell={null}
                  isLineDrawingMode={false}
                  compositeMode
                  onSelectElement={() => {}}
                  onSelectEmptyCell={() => {}}
                  onMoveElement={() => {}}
                  onResizeElement={() => {}}
                  onAddLine={() => {}}
                />
              )}
            </div>
          )}
        </main>

        {/* Unified Mobile Bottom Dock / Desktop Side Inspector */}
        <aside className={`dock ${dockOpen ? 'dock--open' : 'dock--collapsed'}`}>
          <div className="dock__bar">
            <div className="dock__tabs" role="tablist" aria-label="Inspector tabs">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'add'}
                className={`dock__tab ${activeTab === 'add' ? 'dock__tab--active' : ''}`}
                onClick={() => {
                  setActiveTab('add');
                  setDockOpen(true);
                }}
              >
                <Plus size={15} />
                <span>Add</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'edit'}
                className={`dock__tab ${activeTab === 'edit' ? 'dock__tab--active' : ''}`}
                onClick={() => {
                  setActiveTab('edit');
                  setDockOpen(true);
                }}
              >
                <Layers size={15} />
                <span>Edit</span>
                {selectedElement && <span className="dock__dot" />}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'style'}
                className={`dock__tab ${activeTab === 'style' ? 'dock__tab--active' : ''}`}
                onClick={() => {
                  setActiveTab('style');
                  setDockOpen(true);
                }}
              >
                <SlidersHorizontal size={15} />
                <span>Style</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'presets'}
                className={`dock__tab ${activeTab === 'presets' ? 'dock__tab--active' : ''}`}
                onClick={() => {
                  setActiveTab('presets');
                  setDockOpen(true);
                }}
              >
                <Sparkles size={15} />
                <span>Presets</span>
              </button>
            </div>

            <button
              type="button"
              className="dock__collapse"
              onClick={() => setDockOpen((prev) => !prev)}
              aria-label={dockOpen ? 'Collapse panel' : 'Expand panel'}
            >
              {dockOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
            </button>
          </div>

          <div className="dock__body">
            {activeTab === 'add' && (
              <DockAdd
                targetCell={targetCell}
                isLineDrawingMode={isLineMode}
                onToggleLineMode={() =>
                  setIsLineMode((prev) => {
                    const next = !prev;
                    if (next && activeCompositeDef) setCompositeView('flat');
                    return next;
                  })
                }
                onQuickAdd={handleQuickAdd}
              />
            )}

            {activeTab === 'edit' && (
              <DockEdit
                state={state}
                selectedElement={selectedElement}
                onSelectElement={handleSelectElement}
                onUpdateElement={handleUpdateElement}
                onUpdateElementProps={handleUpdateElementProps}
                onResizeElement={handleResizeFromInspector}
                onDuplicateElement={handleDuplicateElement}
                onDeleteElement={handleDeleteElement}
                onClearAll={handleClearAll}
              />
            )}

            {activeTab === 'style' && (
              <DockStyle
                state={state}
                onUpdateState={commitContinuous}
                onChangeGridTopology={handleChangeGridTopology}
                onApplyPalette={handleApplyPalette}
                onSelectComposite={handleSelectComposite}
              />
            )}

            {activeTab === 'presets' && (
              <DockPresets
                state={state}
                archetype={archetype}
                userPresets={userPresets}
                onChangeArchetype={setArchetype}
                onRemixAll={() => handleRemix(archetype)}
                onShuffleLayout={handleShuffleLayout}
                onNextPalette={handleNextPalette}
                onLoadPreset={handleLoadPreset}
                onSavePreset={handleSavePreset}
                onDeleteUserPreset={handleDeleteUserPreset}
              />
            )}
          </div>
        </aside>
      </div>

      {/* Export Sheet */}
      <ExportSheet
        isOpen={exportOpen}
        exportingLabel={exportingLabel}
        activeTexture={state.texture}
        activeComposite={activeComposite}
        onClose={() => setExportOpen(false)}
        onExportPngFull={handleExportPngFull}
        onExportPngTransparent={handleExportPngTransparent}
        onExportJpg={handleExportJpg}
        onExportSvg={handleExportSvg}
      />
      {/* Info & FAQ Sheet */}
      <InfoSheet isOpen={infoOpen} onClose={() => setInfoOpen(false)} />
      {/* Mobile Desktop-Recommended Micrographic Advisory */}
      <MobileDisclaimer
        isOpen={mobileNoticeOpen}
        onDismiss={handleDismissMobileNotice}
        onLoadInStudio={handleLoadMobileNoticeInStudio}
      />
    </div>
  );
}
