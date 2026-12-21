import { useState } from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  Crosshair,
  Grid2x2,
  Hash,
  MapPin,
  Minus,
  PenTool,
  QrCode,
  Radar,
  Ruler,
  ScanBarcode,
  Sparkles,
  Type,
} from 'lucide-react';
import type { ElementProps, ElementType } from '../types/state';
import { ICON_LIBRARY } from '../data/icons';
import { GEO_CITIES, PIXEL_PRESETS, generateSerial, randomSeed } from '../logic/prng';

type AddCategory =
  | 'all'
  | 'symbols'
  | 'wide'
  | 'type'
  | 'data'
  | 'viz'
  | 'print'
  | 'lines';

type DockAddProps = {
  targetCell: { col: number; row: number } | null;
  isLineDrawingMode: boolean;
  onToggleLineMode: () => void;
  onQuickAdd: (
    type: ElementType,
    content: string,
    w: number,
    h: number,
    props?: ElementProps
  ) => void;
};

const CATEGORIES: { id: AddCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'symbols', label: 'Symbols' },
  { id: 'wide', label: 'Wide' },
  { id: 'type', label: 'Type' },
  { id: 'data', label: 'Data' },
  { id: 'viz', label: 'Viz' },
  { id: 'print', label: 'Print' },
  { id: 'lines', label: 'Lines' },
];

export function DockAdd({
  targetCell,
  isLineDrawingMode,
  onToggleLineMode,
  onQuickAdd,
}: DockAddProps) {
  const [cat, setCat] = useState<AddCategory>('all');

  const standardIcons = ICON_LIBRARY.filter((i) => i.category !== 'wide');
  const wideIcons = ICON_LIBRARY.filter((i) => i.category === 'wide');

  const showSection = (id: Exclude<AddCategory, 'all'>) =>
    cat === 'all' || cat === id;

  return (
    <div className="dock-pane">
      {targetCell && (
        <div className="target-pill">
          <Crosshair size={12} />
          <span>
            Inserting into cell C{targetCell.col + 1}:R{targetCell.row + 1}
          </span>
        </div>
      )}

      {/* Category Filter Strip */}
      <div className="cat-strip" role="group" aria-label="Module categories">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={cat === c.id}
            className={`cat-pill ${cat === c.id ? 'cat-pill--active' : ''}`}
            onClick={() => setCat(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Type */}
      {showSection('type') && (
        <div className="add-group">
          <div className="add-group__title">Typography & Labels</div>
          <div className="module-grid">
            <button
              type="button"
              className="module-tile"
              onClick={() => onQuickAdd('text', 'MICROSPEC', 2, 1)}
            >
              <Type size={18} />
              <span className="module-tile__name">Text Label</span>
              <span className="module-tile__meta">2×1</span>
            </button>
            <button
              type="button"
              className="module-tile"
              onClick={() =>
                onQuickAdd('text', 'SPEC-04', 2, 1)
              }
            >
              <Sparkles size={18} />
              <span className="module-tile__name">Spec Tag</span>
              <span className="module-tile__meta">2×1</span>
            </button>
          </div>
        </div>
      )}

      {/* Data */}
      {showSection('data') && (
        <div className="add-group">
          <div className="add-group__title">Technical Data & Codes</div>
          <div className="module-grid">
            <button
              type="button"
              className="module-tile"
              onClick={() =>
                onQuickAdd('datum', 'DATUM', 2, 1, {
                  dateFormat: 'eu-big',
                  subtitle: 'SPECIFIED',
                })
              }
            >
              <Calendar size={18} />
              <span className="module-tile__name">Datum</span>
              <span className="module-tile__meta">Date 2×1</span>
            </button>
            <button
              type="button"
              className="module-tile"
              onClick={() =>
                onQuickAdd('serial', generateSerial(randomSeed(), 'sn'), 2, 1)
              }
            >
              <Hash size={18} />
              <span className="module-tile__name">Serial No.</span>
              <span className="module-tile__meta">2×1</span>
            </button>
            <button
              type="button"
              className="module-tile"
              onClick={() =>
                onQuickAdd('geo', GEO_CITIES[0].coords, 2, 1)
              }
            >
              <MapPin size={18} />
              <span className="module-tile__name">Geo Coords</span>
              <span className="module-tile__meta">2×1</span>
            </button>
            <button
              type="button"
              className="module-tile"
              onClick={() =>
                onQuickAdd('measurement', 'SCALE', 3, 1, {
                  unit: 'MM',
                  orientation: 'horizontal',
                })
              }
            >
              <Ruler size={18} />
              <span className="module-tile__name">Scale Ruler</span>
              <span className="module-tile__meta">3×1</span>
            </button>
            <button
              type="button"
              className="module-tile"
              onClick={() =>
                onQuickAdd('qrcode', 'https://microspec.dirk-lankamp.com', 2, 2)
              }
            >
              <QrCode size={18} />
              <span className="module-tile__name">QR Matrix</span>
              <span className="module-tile__meta">2×2</span>
            </button>
            <button
              type="button"
              className="module-tile"
              onClick={() =>
                onQuickAdd('barcode', '4902778120', 3, 1, { showLabel: true })
              }
            >
              <ScanBarcode size={18} />
              <span className="module-tile__name">Barcode</span>
              <span className="module-tile__meta">3×1</span>
            </button>
          </div>
        </div>
      )}

      {/* Visualizations */}
      {showSection('viz') && (
        <div className="add-group">
          <div className="add-group__title">Visualizations & Pixel</div>
          <div className="module-grid">
            <button
              type="button"
              className="module-tile"
              onClick={() =>
                onQuickAdd('waveform', 'WAVE', 2, 1, { waveStyle: 'bars' })
              }
            >
              <Activity size={18} />
              <span className="module-tile__name">Waveform</span>
              <span className="module-tile__meta">2×1</span>
            </button>
            <button
              type="button"
              className="module-tile"
              onClick={() =>
                onQuickAdd('progress', 'LOAD', 2, 1, {
                  progress: 72,
                  progressStyle: 'segmented',
                })
              }
            >
              <BarChart3 size={18} />
              <span className="module-tile__name">Progress Bar</span>
              <span className="module-tile__meta">2×1</span>
            </button>
            <button
              type="button"
              className="module-tile"
              onClick={() =>
                onQuickAdd('radar', 'SCAN', 2, 2, { axes: 6 })
              }
            >
              <Radar size={18} />
              <span className="module-tile__name">Radar Graph</span>
              <span className="module-tile__meta">2×2</span>
            </button>
            <button
              type="button"
              className="module-tile"
              onClick={() =>
                onQuickAdd('pixel', PIXEL_PRESETS[0].name.toUpperCase(), 2, 2, {
                  pixelCols: 8,
                  pixelRows: 8,
                  pixels: PIXEL_PRESETS[0].pixels,
                })
              }
            >
              <Grid2x2 size={18} />
              <span className="module-tile__name">Pixel Sprite</span>
              <span className="module-tile__meta">8×8 Draw</span>
            </button>
          </div>
        </div>
      )}

      {/* Print & Patterns */}
      {showSection('print') && (
        <div className="add-group">
          <div className="add-group__title">Print & Patterns</div>
          <div className="module-grid">
            <button
              type="button"
              className="module-tile"
              onClick={() =>
                onQuickAdd('halftone', 'HALFTONE', 2, 2, {
                  halftonePattern: 'radial',
                  halftoneDensity: 7,
                })
              }
            >
              <span className="module-tile__badge">•••</span>
              <span className="module-tile__name">Halftone</span>
              <span className="module-tile__meta">2×2</span>
            </button>
            <button
              type="button"
              className="module-tile"
              onClick={() =>
                onQuickAdd('calibration', 'CMYK', 2, 1, { calMode: 'cmyk' })
              }
            >
              <span className="module-tile__badge">CMYK</span>
              <span className="module-tile__name">Color Bars</span>
              <span className="module-tile__meta">2×1</span>
            </button>
            <button
              type="button"
              className="module-tile"
              onClick={() =>
                onQuickAdd('calibration', 'REG', 1, 1, {
                  calMode: 'registration',
                })
              }
            >
              <Crosshair size={18} />
              <span className="module-tile__name">Reg Mark</span>
              <span className="module-tile__meta">1×1</span>
            </button>
            <button
              type="button"
              className="module-tile"
              onClick={() =>
                onQuickAdd('calibration', 'HATCH', 2, 1, { calMode: 'hatch' })
              }
            >
              <span className="module-tile__badge">///</span>
              <span className="module-tile__name">Hatch Fill</span>
              <span className="module-tile__meta">2×1</span>
            </button>
          </div>
        </div>
      )}

      {/* Lines */}
      {showSection('lines') && (
        <div className="add-group">
          <div className="add-group__title">Lines & Dividers</div>
          <div className="module-grid">
            <button
              type="button"
              aria-pressed={isLineDrawingMode}
              className={`module-tile ${isLineDrawingMode ? 'module-tile--active' : ''}`}
              onClick={onToggleLineMode}
            >
              <PenTool size={18} />
              <span className="module-tile__name">
                {isLineDrawingMode ? 'Drawing Active' : 'Free Line Tool'}
              </span>
              <span className="module-tile__meta">Sub-grid snap</span>
            </button>
            <button
              type="button"
              className="module-tile"
              onClick={() =>
                onQuickAdd('line', 'solid-down', 4, 0, { lineStyle: 'solid' })
              }
            >
              <Minus size={18} />
              <span className="module-tile__name">H-Divider</span>
              <span className="module-tile__meta">Full row rule</span>
            </button>
          </div>
        </div>
      )}

      {/* Wide Marks */}
      {showSection('wide') && (
        <div className="add-group">
          <div className="add-group__title">Wide Marks (2×1 & 3×1)</div>
          <div className="wide-icon-grid">
            {wideIcons.map((icon) => (
              <button
                key={icon.name}
                type="button"
                className="wide-icon-tile"
                onClick={() =>
                  onQuickAdd(
                    'icon',
                    icon.name,
                    icon.defaultW ?? 2,
                    icon.defaultH ?? 1
                  )
                }
              >
                <svg
                  viewBox={icon.viewBox ?? '0 0 48 24'}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="wide-icon-tile__svg"
                >
                  {icon.paths.map((d, i) => (
                    <path key={i} d={d} />
                  ))}
                  {icon.circles?.map((c, i) => (
                    <circle
                      key={i}
                      cx={c.cx}
                      cy={c.cy}
                      r={c.r}
                      fill={c.fill ? 'currentColor' : 'none'}
                    />
                  ))}
                  {icon.rects?.map((r, i) => (
                    <rect
                      key={i}
                      x={r.x}
                      y={r.y}
                      width={r.width}
                      height={r.height}
                      rx={r.rx ?? 0}
                    />
                  ))}
                </svg>
                <span className="wide-icon-tile__label">
                  {icon.label} ({icon.defaultW ?? 2}×1)
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 1x1 Symbols */}
      {showSection('symbols') && (
        <div className="add-group">
          <div className="add-group__title">Symbols ({standardIcons.length})</div>
          <div className="symbol-grid">
            {standardIcons.map((icon) => (
              <button
                key={icon.name}
                type="button"
                className="symbol-tile"
                title={icon.label}
                onClick={() => onQuickAdd('icon', icon.name, 1, 1)}
              >
                <svg
                  width={22}
                  height={22}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {icon.paths.map((d, i) => (
                    <path key={i} d={d} />
                  ))}
                  {icon.circles?.map((c, i) => (
                    <circle
                      key={i}
                      cx={c.cx}
                      cy={c.cy}
                      r={c.r}
                      fill={c.fill ? 'currentColor' : 'none'}
                    />
                  ))}
                  {icon.rects?.map((r, i) => (
                    <rect
                      key={i}
                      x={r.x}
                      y={r.y}
                      width={r.width}
                      height={r.height}
                      rx={r.rx ?? 0}
                    />
                  ))}
                </svg>
                <span className="symbol-tile__label">{icon.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
