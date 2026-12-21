import { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Copy,
  RefreshCw,
  RotateCw,
  Trash2,
} from 'lucide-react';
import type {
  CalibrationMode,
  ContainerStyle,
  DateFormatOption,
  ElementNode,
  ElementProps,
  ElementTone,
  GridState,
  HalftonePattern,
  LineStyle,
  MeasurementUnit,
  ProgressStyle,
  WaveStyle,
} from '../types/state';
import { FONT_OPTIONS } from '../types/state';
import { ICON_LIBRARY } from '../data/icons';
import { getCanvasDimensions } from '../logic/gridEngine';
import {
  GEO_CITIES,
  PIXEL_PRESETS,
  generateGeo,
  generateSerial,
  randomSeed,
} from '../logic/prng';
import { ChipSelector, SliderControl, ToggleRow } from './UiControls';

type DockEditProps = {
  state: GridState;
  selectedElement: ElementNode | null;
  onSelectElement: (id: string | null) => void;
  onUpdateElement: (id: string, patch: Partial<ElementNode>) => void;
  onUpdateElementProps: (id: string, propsPatch: Partial<ElementProps>) => void;
  onResizeElement: (id: string, newW: number, newH: number) => void;
  onDuplicateElement: (id: string) => void;
  onDeleteElement: (id: string) => void;
  onClearAll: () => void;
};

const ALL_SIZES: [number, number][] = [
  [1, 1],
  [2, 1],
  [3, 1],
  [4, 1],
  [1, 2],
  [2, 2],
  [3, 2],
  [4, 2],
];

function getAllowedSizes(el: ElementNode, cols: number, rows: number): [number, number][] {
  if (el.type === 'qrcode') {
    const maxS = Math.min(3, cols, rows);
    return Array.from({ length: maxS }, (_, i) => [i + 1, i + 1] as [number, number]);
  }
  if (el.type === 'barcode') {
    return ([
      [2, 1],
      [3, 1],
      [4, 1],
      [4, 2],
    ] as [number, number][]).filter(([w, h]) => w <= cols && h <= rows);
  }
  return ALL_SIZES.filter(([w, h]) => w <= cols && h <= rows);
}

export function DockEdit({
  state,
  selectedElement,
  onSelectElement,
  onUpdateElement,
  onUpdateElementProps,
  onResizeElement,
  onDuplicateElement,
  onDeleteElement,
  onClearAll,
}: DockEditProps) {
  const [isPaintingPixels, setIsPaintingPixels] = useState<'paint' | 'erase' | null>(null);

  // ── Empty Selection: Layers View ─────────────────────────────
  if (!selectedElement) {
    return (
      <div className="dock-pane">
        <div className="layers-header">
          <span className="ui-label">
            Canvas Layers ({state.elements.length})
          </span>
          {state.elements.length > 0 && (
            <button
              type="button"
              className="btn-text-danger"
              onClick={onClearAll}
            >
              Clear All
            </button>
          )}
        </div>

        {state.elements.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state__title">Canvas is empty</p>
            <p className="empty-state__desc">
              Switch to <strong>Add</strong> or tap <strong>Remix</strong> to populate the grid.
            </p>
          </div>
        ) : (
          <div className="layers-list">
            {state.elements.map((el) => (
              <div key={el.id} className="layer-row">
                <button
                  type="button"
                  className="layer-row__main"
                  onClick={() => onSelectElement(el.id)}
                >
                  <span className="layer-row__type">{el.type}</span>
                  <span className="layer-row__content">
                    {el.content.split('\n')[0]}
                  </span>
                  <span className="layer-row__size">
                    {el.type === 'line' ? 'LINE' : `${el.w}×${el.h}`}
                  </span>
                </button>
                <button
                  type="button"
                  className="layer-row__del"
                  onClick={() => onDeleteElement(el.id)}
                  aria-label="Delete layer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ── Element Selected Inspector ───────────────────────────────
  const dims = getCanvasDimensions(state);
  const el = selectedElement;
  const isProcedural =
    el.type === 'waveform' ||
    el.type === 'radar' ||
    el.type === 'halftone' ||
    el.type === 'serial' ||
    el.type === 'geo';

  const handleReseed = () => {
    const newSeed = randomSeed();
    if (el.type === 'serial') {
      onUpdateElement(el.id, { seed: newSeed, content: generateSerial(newSeed, 'sn') });
    } else if (el.type === 'geo') {
      onUpdateElement(el.id, { seed: newSeed, content: generateGeo(newSeed) });
    } else {
      onUpdateElement(el.id, { seed: newSeed });
    }
  };

  const togglePixel = (idx: number, mode?: 'paint' | 'erase') => {
    const cols = el.props?.pixelCols ?? 8;
    const rows = el.props?.pixelRows ?? 8;
    const cur = (el.props?.pixels ?? '0'.repeat(cols * rows)).split('');
    const nextVal = mode ? (mode === 'paint' ? '1' : '0') : cur[idx] === '1' ? '0' : '1';
    cur[idx] = nextVal;
    onUpdateElementProps(el.id, { pixels: cur.join('') });
  };

  const allowedSizes = el.type !== 'line' ? getAllowedSizes(el, dims.cols, dims.rows) : [];

  return (
    <div className="dock-pane">
      {/* Inspector Top Bar */}
      <div className="inspector-head">
        <div className="inspector-head__meta">
          <span className="inspector-badge">{el.type.toUpperCase()}</span>
          <span className="inspector-coords">
            C{el.x + 1}:R{el.y + 1} · {el.w}×{el.h}
          </span>
        </div>
        <div className="inspector-head__actions">
          {isProcedural && (
            <button
              type="button"
              className="icon-btn"
              onClick={handleReseed}
              title="Re-seed"
              aria-label="Re-seed element"
            >
              <RefreshCw size={14} />
            </button>
          )}
          {el.type !== 'line' && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => onDuplicateElement(el.id)}
              title="Duplicate"
              aria-label="Duplicate element"
            >
              <Copy size={14} />
            </button>
          )}
          <button
            type="button"
            className="icon-btn icon-btn--danger"
            onClick={() => onDeleteElement(el.id)}
            title="Delete"
            aria-label="Delete element"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Type-Specific Controls */}
      {el.type === 'text' && (
        <div className="inspector-section">
          <span className="ui-label">Text Content</span>
          <textarea
            className="ui-textarea"
            rows={2}
            maxLength={80}
            value={el.content}
            onChange={(e) => {
              const lines = e.target.value.split('\n');
              if (lines.length <= 4) {
                onUpdateElement(el.id, { content: e.target.value });
              }
            }}
          />
          <div className="inline-row">
            <div className="align-group" role="group" aria-label="Text alignment">
              {(['left', 'center', 'right'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-label={`Align ${a}`}
                  aria-pressed={(el.align ?? 'center') === a}
                  className={`ui-chip ${(el.align ?? 'center') === a ? 'ui-chip--active' : ''}`}
                  onClick={() => onUpdateElement(el.id, { align: a })}
                  title={`Align ${a}`}
                >
                  {a === 'left' ? (
                    <AlignLeft size={13} />
                  ) : a === 'center' ? (
                    <AlignCenter size={13} />
                  ) : (
                    <AlignRight size={13} />
                  )}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-pressed={el.props?.fontStyle === 'italic'}
              className={`ui-chip ${el.props?.fontStyle === 'italic' ? 'ui-chip--active' : ''}`}
              onClick={() =>
                onUpdateElementProps(el.id, {
                  fontStyle: el.props?.fontStyle === 'italic' ? 'normal' : 'italic',
                })
              }
            >
              Italic
            </button>
            <button
              type="button"
              aria-pressed={Boolean(el.props?.uppercase)}
              className={`ui-chip ${el.props?.uppercase ? 'ui-chip--active' : ''}`}
              onClick={() =>
                onUpdateElementProps(el.id, { uppercase: !el.props?.uppercase })
              }
            >
              AA
            </button>
          </div>
          <ChipSelector<string>
            label="Font Override"
            options={[
              { value: '', label: 'Default' },
              ...FONT_OPTIONS.map((f) => ({ value: f.family, label: f.name })),
            ]}
            activeValue={el.props?.fontOverride ?? ''}
            onChange={(val) =>
              onUpdateElementProps(el.id, {
                fontOverride: val || undefined,
              })
            }
            renderOptionStyle={(val) => (val ? { fontFamily: val } : undefined)}
          />
        </div>
      )}

      {el.type === 'icon' && (
        <div className="inspector-section">
          <div className="inline-row" style={{ justifyContent: 'space-between' }}>
            <span className="ui-label">Symbol: {el.content}</span>
            <button
              type="button"
              className="ui-chip"
              onClick={() =>
                onUpdateElementProps(el.id, {
                  rotation: (((el.props?.rotation ?? 0) + 90) % 360) as 0 | 90 | 180 | 270,
                })
              }
            >
              <RotateCw size={12} /> Rotate 90°
            </button>
          </div>
          <div className="swap-strip">
            {ICON_LIBRARY.map((icon) => (
              <button
                key={icon.name}
                type="button"
                aria-pressed={el.content === icon.name}
                className={`swap-tile ${el.content === icon.name ? 'swap-tile--active' : ''}`}
                title={icon.label}
                onClick={() => onUpdateElement(el.id, { content: icon.name })}
              >
                <svg
                  width={18}
                  height={18}
                  viewBox={icon.viewBox ?? '0 0 24 24'}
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
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}

      {el.type === 'datum' && (
        <div className="inspector-section">
          <ChipSelector<DateFormatOption>
            label="Date Format"
            options={[
              { value: 'eu-big', label: 'DD/MM' },
              { value: 'iso', label: 'YYYY.MM.DD' },
              { value: 'editorial', label: 'Editorial' },
              { value: 'stamp', label: 'Stamp' },
              { value: 'week', label: 'Week/Day' },
            ]}
            activeValue={el.props?.dateFormat ?? 'eu-big'}
            onChange={(val) => onUpdateElementProps(el.id, { dateFormat: val })}
          />
          <span className="ui-label">Subtitle</span>
          <input
            type="text"
            className="ui-input"
            maxLength={24}
            value={el.props?.subtitle ?? 'SPECIFIED'}
            onChange={(e) =>
              onUpdateElementProps(el.id, { subtitle: e.target.value })
            }
          />
        </div>
      )}

      {el.type === 'serial' && (
        <div className="inspector-section">
          <span className="ui-label">Serial Value</span>
          <input
            type="text"
            className="ui-input"
            maxLength={24}
            value={el.content}
            onChange={(e) =>
              onUpdateElement(el.id, { content: e.target.value.toUpperCase() })
            }
          />
          <div className="inline-row">
            {(['sn', 'lot', 'hex'] as const).map((style) => (
              <button
                key={style}
                type="button"
                className="ui-chip"
                onClick={() => {
                  const s = randomSeed();
                  onUpdateElement(el.id, {
                    seed: s,
                    content: generateSerial(s, style),
                  });
                }}
              >
                Roll {style.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      )}

      {el.type === 'geo' && (
        <div className="inspector-section">
          <span className="ui-label">Coordinates</span>
          <input
            type="text"
            className="ui-input"
            maxLength={32}
            value={el.content}
            onChange={(e) => onUpdateElement(el.id, { content: e.target.value })}
          />
          <div className="ui-chips__grid">
            {GEO_CITIES.map((c) => (
              <button
                key={c.name}
                type="button"
                className={`ui-chip ${el.content === c.coords ? 'ui-chip--active' : ''}`}
                onClick={() => onUpdateElement(el.id, { content: c.coords })}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {el.type === 'measurement' && (
        <div className="inspector-section">
          <ChipSelector<MeasurementUnit>
            label="Unit"
            options={[
              { value: 'MM', label: 'MM' },
              { value: 'PX', label: 'PX' },
              { value: 'CM', label: 'CM' },
              { value: 'IN', label: 'IN' },
            ]}
            activeValue={el.props?.unit ?? 'MM'}
            onChange={(val) => onUpdateElementProps(el.id, { unit: val })}
          />
          <ChipSelector<'horizontal' | 'vertical'>
            label="Orientation"
            options={[
              { value: 'horizontal', label: 'Horizontal' },
              { value: 'vertical', label: 'Vertical' },
            ]}
            activeValue={el.props?.orientation ?? 'horizontal'}
            onChange={(val) => onUpdateElementProps(el.id, { orientation: val })}
          />
        </div>
      )}

      {el.type === 'waveform' && (
        <div className="inspector-section">
          <ChipSelector<WaveStyle>
            label="Wave Style"
            options={[
              { value: 'bars', label: 'Bars' },
              { value: 'sine', label: 'Sine' },
              { value: 'pulse', label: 'Pulse' },
              { value: 'steps', label: 'Steps' },
            ]}
            activeValue={el.props?.waveStyle ?? 'bars'}
            onChange={(val) => onUpdateElementProps(el.id, { waveStyle: val })}
          />
        </div>
      )}

      {el.type === 'progress' && (
        <div className="inspector-section">
          <span className="ui-label">Label</span>
          <input
            type="text"
            className="ui-input"
            maxLength={20}
            value={el.content}
            onChange={(e) =>
              onUpdateElement(el.id, { content: e.target.value.toUpperCase() })
            }
          />
          <SliderControl
            label="Progress"
            value={el.props?.progress ?? 68}
            min={0}
            max={100}
            unit="%"
            onChange={(val) => onUpdateElementProps(el.id, { progress: val })}
          />
          <ChipSelector<ProgressStyle>
            label="Bar Style"
            options={[
              { value: 'segmented', label: 'Segmented' },
              { value: 'solid', label: 'Solid' },
              { value: 'rail', label: 'Rail' },
            ]}
            activeValue={el.props?.progressStyle ?? 'segmented'}
            onChange={(val) => onUpdateElementProps(el.id, { progressStyle: val })}
          />
        </div>
      )}

      {el.type === 'radar' && (
        <div className="inspector-section">
          <ChipSelector<5 | 6 | 8>
            label="Axes"
            options={[
              { value: 5, label: '5 Axes' },
              { value: 6, label: '6 Axes' },
              { value: 8, label: '8 Axes' },
            ]}
            activeValue={el.props?.axes ?? 6}
            onChange={(val) => onUpdateElementProps(el.id, { axes: val })}
          />
        </div>
      )}

      {el.type === 'calibration' && (
        <div className="inspector-section">
          <ChipSelector<CalibrationMode>
            label="Mode"
            options={[
              { value: 'cmyk', label: 'CMYK' },
              { value: 'mono', label: 'Mono Steps' },
              { value: 'registration', label: 'Reg Mark' },
              { value: 'hatch', label: 'Hatch' },
            ]}
            activeValue={el.props?.calMode ?? 'cmyk'}
            onChange={(val) => onUpdateElementProps(el.id, { calMode: val })}
          />
        </div>
      )}

      {el.type === 'halftone' && (
        <div className="inspector-section">
          <ChipSelector<HalftonePattern>
            label="Pattern"
            options={[
              { value: 'radial', label: 'Radial' },
              { value: 'wave', label: 'Wave' },
              { value: 'noise', label: 'Perlin Noise' },
              { value: 'diagonal', label: 'Gradient' },
            ]}
            activeValue={el.props?.halftonePattern ?? 'radial'}
            onChange={(val) =>
              onUpdateElementProps(el.id, { halftonePattern: val })
            }
          />
          <SliderControl
            label="Dot Density"
            value={el.props?.halftoneDensity ?? 7}
            min={4}
            max={12}
            onChange={(val) =>
              onUpdateElementProps(el.id, { halftoneDensity: val })
            }
          />
        </div>
      )}

      {el.type === 'qrcode' && (
        <div className="inspector-section">
          <span className="ui-label">QR Payload</span>
          <input
            type="text"
            className="ui-input"
            maxLength={120}
            value={el.content}
            onChange={(e) => onUpdateElement(el.id, { content: e.target.value })}
          />
        </div>
      )}

      {el.type === 'barcode' && (
        <div className="inspector-section">
          <span className="ui-label">Barcode Data</span>
          <input
            type="text"
            className="ui-input"
            maxLength={24}
            value={el.content}
            onChange={(e) => onUpdateElement(el.id, { content: e.target.value })}
          />
          <ToggleRow
            label="Show Text Caption"
            checked={el.props?.showLabel !== false}
            onChange={(checked) =>
              onUpdateElementProps(el.id, { showLabel: checked })
            }
          />
        </div>
      )}

      {el.type === 'line' && (
        <div className="inspector-section">
          <ChipSelector<LineStyle>
            label="Stroke Pattern"
            options={[
              { value: 'solid', label: 'Solid' },
              { value: 'dashed', label: 'Dashed' },
              { value: 'dotted', label: 'Dotted' },
            ]}
            activeValue={el.props?.lineStyle ?? 'solid'}
            onChange={(val) => onUpdateElementProps(el.id, { lineStyle: val })}
          />
          {el.w > 0 && el.h > 0 && (
            <button
              type="button"
              className="ui-chip"
              onClick={() =>
                onUpdateElement(el.id, {
                  content: el.content.includes('down') ? 'solid-up' : 'solid-down',
                })
              }
            >
              Flip Diagonal
            </button>
          )}
        </div>
      )}

      {el.type === 'pixel' && (() => {
        const pCols = el.props?.pixelCols ?? 8;
        const pRows = el.props?.pixelRows ?? 8;
        const bits = el.props?.pixels ?? '0'.repeat(pCols * pRows);

        return (
          <div className="inspector-section">
            <div className="inline-row" style={{ justifyContent: 'space-between' }}>
              <span className="ui-label">8×8 Pixel Draw</span>
              <div className="inline-row">
                <button
                  type="button"
                  className="ui-chip"
                  onClick={() =>
                    onUpdateElementProps(el.id, {
                      pixels: bits
                        .split('')
                        .map((b) => (b === '1' ? '0' : '1'))
                        .join(''),
                    })
                  }
                >
                  Invert
                </button>
                <button
                  type="button"
                  className="ui-chip"
                  onClick={() =>
                    onUpdateElementProps(el.id, {
                      pixels: '0'.repeat(pCols * pRows),
                    })
                  }
                >
                  Clear
                </button>
              </div>
            </div>

            <div
              className="pixel-pad"
              style={{ gridTemplateColumns: `repeat(${pCols}, 1fr)` }}
              onPointerUp={() => setIsPaintingPixels(null)}
              onPointerLeave={() => setIsPaintingPixels(null)}
            >
              {Array.from({ length: pCols * pRows }).map((_, i) => {
                const on = bits[i] === '1';
                return (
                  <button
                    key={i}
                    type="button"
                    className={`pixel-cell ${on ? 'pixel-cell--on' : ''}`}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      const mode = on ? 'erase' : 'paint';
                      setIsPaintingPixels(mode);
                      togglePixel(i, mode);
                    }}
                    onPointerEnter={() => {
                      if (isPaintingPixels) {
                        togglePixel(i, isPaintingPixels);
                      }
                    }}
                    aria-label={`Pixel ${i}`}
                  />
                );
              })}
            </div>

            <div className="ui-chips__grid">
              {PIXEL_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="ui-chip"
                  onClick={() =>
                    onUpdateElementProps(el.id, {
                      pixelCols: p.cols,
                      pixelRows: p.rows,
                      pixels: p.pixels,
                    })
                  }
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Universal Size, Container Frame & Ink Tone */}
      {el.type !== 'line' && (
        <div className="inspector-section">
          <ChipSelector<[number, number]>
            label="Cell Size"
            options={allowedSizes.map(([w, h]) => ({
              value: [w, h],
              label: `${w}×${h}`,
            }))}
            activeValue={[el.w, el.h]}
            compareBy={(a, b) => a[0] === b[0] && a[1] === b[1]}
            onChange={([w, h]) => onResizeElement(el.id, w, h)}
          />

          <ChipSelector<ContainerStyle>
            label="Container Frame"
            options={[
              { value: 'none', label: 'Bare' },
              { value: 'outline', label: 'Outline' },
              { value: 'filled', label: 'Filled' },
              { value: 'brackets', label: 'Brackets' },
              { value: 'pill', label: 'Pill' },
            ]}
            activeValue={el.container ?? 'none'}
            onChange={(val) => onUpdateElement(el.id, { container: val })}
          />
        </div>
      )}

      <div className="inspector-section">
        <ChipSelector<ElementTone>
          label="Ink Tone"
          options={[
            { value: 'primary', label: 'Primary' },
            { value: 'accent', label: 'Accent' },
            { value: 'muted', label: 'Muted' },
          ]}
          activeValue={el.tone ?? 'primary'}
          onChange={(val) => onUpdateElement(el.id, { tone: val })}
        />
      </div>
    </div>
  );
}
