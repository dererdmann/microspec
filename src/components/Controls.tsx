import { useRef, useCallback } from 'react';

// ─── Bottom Sheet ──────────────────────────────────────────────

type BottomSheetProps = {
  children: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
};

/**
 * A mobile-optimized bottom sheet drawer.
 * Supports touch-based drag to expand/collapse.
 */
export function BottomSheet({ children, isOpen, onToggle }: BottomSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({
    startY: 0,
    currentY: 0,
    isDragging: false,
  });

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    dragRef.current.startY = e.touches[0].clientY;
    dragRef.current.isDragging = true;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!dragRef.current.isDragging) return;
    dragRef.current.currentY = e.touches[0].clientY;
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (!dragRef.current.isDragging) return;
    const delta = dragRef.current.currentY - dragRef.current.startY;
    dragRef.current.isDragging = false;

    if (Math.abs(delta) > 50) {
      if (delta > 0 && isOpen) onToggle();
      if (delta < 0 && !isOpen) onToggle();
    }
  }, [isOpen, onToggle]);

  return (
    <div
      className={`bottom-sheet ${isOpen ? 'bottom-sheet--open' : ''}`}
      ref={sheetRef}
    >
      <div
        className="bottom-sheet__handle"
        onClick={onToggle}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="bottom-sheet__bar" />
        <span className="bottom-sheet__label">
          {isOpen ? 'Controls' : 'Tap to Edit'}
        </span>
      </div>

      <div className="bottom-sheet__content">
        {children}
      </div>
    </div>
  );
}

// ─── Slider Control ────────────────────────────────────────────

type SliderControlProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
};

export function SliderControl({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: SliderControlProps) {
  return (
    <div className="slider-control">
      <div className="slider-control__header">
        <span className="slider-control__label">{label}</span>
        <span className="slider-control__value">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="slider-control__input"
      />
    </div>
  );
}

// ─── Color Swatches ────────────────────────────────────────────

type ColorSwatchesProps = {
  label: string;
  colors: string[];
  activeColor: string;
  onChange: (color: string) => void;
};

export function ColorSwatches({
  label,
  colors,
  activeColor,
  onChange,
}: ColorSwatchesProps) {
  return (
    <div className="color-swatches">
      <span className="color-swatches__label">{label}</span>
      <div className="color-swatches__grid">
        {colors.map((color) => (
          <button
            key={color}
            className={`color-swatch ${
              activeColor === color ? 'color-swatch--active' : ''
            }`}
            style={{ backgroundColor: color }}
            onClick={() => onChange(color)}
            aria-label={`Select color ${color}`}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Chip Selector ─────────────────────────────────────────────

type ChipSelectorProps<T> = {
  label: string;
  options: { value: T; label: string }[];
  activeValue: T;
  onChange: (value: T) => void;
  compareBy?: (a: T, b: T) => boolean;
};

export function ChipSelector<T>({
  label,
  options,
  activeValue,
  onChange,
  compareBy,
}: ChipSelectorProps<T>) {
  const isActive = (val: T) =>
    compareBy ? compareBy(val, activeValue) : val === activeValue;

  return (
    <div className="chip-selector">
      <span className="chip-selector__label">{label}</span>
      <div className="chip-selector__grid">
        {options.map((option, i) => (
          <button
            key={i}
            className={`chip ${isActive(option.value) ? 'chip--active' : ''}`}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
