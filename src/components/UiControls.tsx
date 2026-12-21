import { useId, type CSSProperties, type ReactNode } from 'react';

// ─── Slider Control ────────────────────────────────────────────

export function SliderControl({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}) {
  const sliderId = useId();
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min || 1)) * 100));

  return (
    <div className="ui-slider">
      <div className="ui-slider__header">
        <label htmlFor={sliderId} className="ui-label">
          {label}
        </label>
        <span className="ui-slider__value">
          {value}
          {unit}
        </span>
      </div>
      <input
        id={sliderId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--slider-pct': `${pct}%` } as CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
        className="ui-slider__input"
      />
    </div>
  );
}

// ─── Chip Selector ─────────────────────────────────────────────

export function ChipSelector<T>({
  label,
  options,
  activeValue,
  onChange,
  compareBy,
  renderOptionStyle,
}: {
  label?: string;
  options: { value: T; label: string }[];
  activeValue: T | null;
  onChange: (value: T) => void;
  compareBy?: (a: T, b: T) => boolean;
  renderOptionStyle?: (value: T) => React.CSSProperties | undefined;
}) {
  const isActive = (val: T) =>
    activeValue !== null &&
    (compareBy ? compareBy(val, activeValue) : val === activeValue);

  return (
    <div className="ui-chips">
      {label && <span className="ui-label">{label}</span>}
      <div className="ui-chips__grid" role="group" aria-label={label}>
        {options.map((opt, idx) => (
          <button
            key={idx}
            type="button"
            aria-pressed={isActive(opt.value)}
            className={`ui-chip ${isActive(opt.value) ? 'ui-chip--active' : ''}`}
            style={renderOptionStyle?.(opt.value)}
            onClick={() => onChange(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Color Swatches ────────────────────────────────────────────

export function ColorSwatches({
  label,
  colors,
  activeColor,
  onChange,
}: {
  label: string;
  colors: string[];
  activeColor: string;
  onChange: (color: string) => void;
}) {
  return (
    <div className="ui-swatches">
      <div className="ui-swatches__header">
        <span className="ui-label">{label}</span>
        <span className="ui-swatches__hex">{activeColor.toUpperCase()}</span>
      </div>
      <div className="ui-swatches__grid">
        {colors.map((color) => (
          <button
            key={color}
            type="button"
            aria-pressed={activeColor.toLowerCase() === color.toLowerCase()}
            className={`ui-swatch ${
              activeColor.toLowerCase() === color.toLowerCase()
                ? 'ui-swatch--active'
                : ''
            }`}
            style={{ backgroundColor: color }}
            onClick={() => onChange(color)}
            aria-label={`${label} ${color}`}
          />
        ))}
        <label className="ui-swatch ui-swatch--picker" title="Custom color">
          <input
            type="color"
            value={activeColor.startsWith('#') ? activeColor : '#ffffff'}
            onChange={(e) => onChange(e.target.value)}
            aria-label={`Custom ${label.toLowerCase()} color`}
            className="ui-swatch__input"
          />
          <span className="ui-swatch__plus">+</span>
        </label>
      </div>
    </div>
  );
}

// ─── Toggle Row ────────────────────────────────────────────────

export function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      className="ui-toggle-row"
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
    >
      <span className="ui-toggle-row__copy">
        <span className="ui-toggle-row__label">{label}</span>
        {hint && <span className="ui-toggle-row__hint">{hint}</span>}
      </span>
      <span className={`ui-switch ${checked ? 'ui-switch--on' : ''}`}>
        <span className="ui-switch__thumb" />
      </span>
    </button>
  );
}

// ─── Segmented Tabs ────────────────────────────────────────────

export function SegmentedTabs<T extends string>({
  items,
  active,
  onChange,
}: {
  items: { id: T; label: string; icon?: ReactNode }[];
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="ui-segmented" role="tablist">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={active === item.id}
          className={`ui-segmented__btn ${
            active === item.id ? 'ui-segmented__btn--active' : ''
          }`}
          onClick={() => onChange(item.id)}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  );
}
