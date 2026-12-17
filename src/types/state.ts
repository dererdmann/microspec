// ─── Element Types ─────────────────────────────────────────────

export type ElementType =
  | 'icon'
  | 'text'
  | 'line'
  | 'qrcode'
  | 'barcode'
  | 'datum'
  | 'measurement'
  | 'waveform'
  | 'progress'
  | 'radar'
  | 'serial'
  | 'geo'
  | 'halftone'
  | 'calibration'
  | 'pixel';

export type ContainerStyle = 'none' | 'outline' | 'filled' | 'brackets' | 'pill';

export type ElementTone = 'primary' | 'accent' | 'muted';

export type DateFormatOption = 'iso' | 'eu-big' | 'editorial' | 'stamp' | 'week';
export type MeasurementUnit = 'MM' | 'PX' | 'CM' | 'IN';
export type WaveStyle = 'bars' | 'sine' | 'pulse' | 'steps';
export type ProgressStyle = 'solid' | 'segmented' | 'rail';
export type CalibrationMode = 'cmyk' | 'mono' | 'registration' | 'hatch';
export type HalftonePattern = 'radial' | 'wave' | 'noise' | 'diagonal';
export type LineStyle = 'solid' | 'dashed' | 'dotted';

export type ElementProps = {
  // Text
  fontOverride?: string;
  fontStyle?: 'normal' | 'italic';
  fontWeight?: number;
  uppercase?: boolean;
  // Icon
  rotation?: 0 | 90 | 180 | 270;
  // Datum
  dateFormat?: DateFormatOption;
  subtitle?: string;
  // Measurement
  unit?: MeasurementUnit;
  orientation?: 'horizontal' | 'vertical';
  // Waveform
  waveStyle?: WaveStyle;
  // Progress
  progress?: number;
  progressStyle?: ProgressStyle;
  // Radar
  axes?: 5 | 6 | 8;
  // Calibration
  calMode?: CalibrationMode;
  // Halftone
  halftonePattern?: HalftonePattern;
  halftoneDensity?: number;
  // Barcode / QR
  showLabel?: boolean;
  // Line
  lineStyle?: LineStyle;
  // Pixel Draw
  pixelCols?: number;
  pixelRows?: number;
  pixels?: string;
};

export type ElementNode = {
  id: string;
  type: ElementType;
  /** Icon name, text string, serial, coordinates, or data payload */
  content: string;
  /** Grid column index (0-based; half-integers supported for lines) */
  x: number;
  /** Grid row index (0-based; half-integers supported for lines) */
  y: number;
  /** Width in grid cells */
  w: number;
  /** Height in grid cells */
  h: number;
  /** Alignment for text/data content (defaults to center) */
  align?: 'left' | 'center' | 'right';
  /** Optional cell frame styling */
  container?: ContainerStyle;
  /** Ink tone selector */
  tone?: ElementTone;
  /** Deterministic seed for procedural graphics */
  seed: number;
  /** Element-specific configuration */
  props?: ElementProps;
};

// ─── Aspect Ratio ──────────────────────────────────────────────

export type AspectRatioId = '1:1' | '4:5' | '5:4' | '2:1' | '1:2';

export type AspectRatio = {
  id: AspectRatioId;
  w: number;
  h: number;
  label: string;
};

export const ASPECT_RATIOS: AspectRatio[] = [
  { id: '1:1', w: 1, h: 1, label: '1:1' },
  { id: '4:5', w: 4, h: 5, label: '4:5' },
  { id: '5:4', w: 5, h: 4, label: '5:4' },
  { id: '2:1', w: 2, h: 1, label: '2:1' },
  { id: '1:2', w: 1, h: 2, label: '1:2' },
];

// ─── Font Definitions ──────────────────────────────────────────

export type FontCategory = 'sans' | 'mono' | 'display' | 'editorial';

export type FontOption = {
  name: string;
  family: string;
  category: FontCategory;
};

export const FONT_OPTIONS: FontOption[] = [
  { name: '42dot Sans', family: "'42dot Sans', sans-serif", category: 'sans' },
  { name: 'IBM Plex Mono', family: "'IBM Plex Mono', monospace", category: 'mono' },
  { name: 'Special Gothic Exp', family: "'Special Gothic Expanded One', sans-serif", category: 'display' },
  { name: 'Instrument Serif', family: "'Instrument Serif', serif", category: 'editorial' },
  { name: 'Pinyon Script', family: "'Pinyon Script', cursive", category: 'editorial' },
  { name: 'Space Grotesk', family: "'Space Grotesk', sans-serif", category: 'sans' },
  { name: 'Inter', family: "'Inter', sans-serif", category: 'sans' },
  { name: 'JetBrains Mono', family: "'JetBrains Mono', monospace", category: 'mono' },
  { name: 'Silkscreen', family: "'Silkscreen', sans-serif", category: 'display' },
];

// ─── Color Palettes & Swatches ─────────────────────────────────

export type ColorPalette = {
  id: string;
  name: string;
  backgroundColor: string;
  primaryColor: string;
  accentColor: string;
};

export const COLOR_PALETTES: ColorPalette[] = [
  {
    id: 'field-paper',
    name: 'Field Paper',
    backgroundColor: '#F3F2EC',
    primaryColor: '#111111',
    accentColor: '#FF4D00',
  },
  {
    id: 'acid-volt',
    name: 'Acid Volt',
    backgroundColor: '#0B0B0D',
    primaryColor: '#F2F2EE',
    accentColor: '#D4FF00',
  },
  {
    id: 'tokyo-signal',
    name: 'Tokyo Signal',
    backgroundColor: '#FAFAFA',
    primaryColor: '#0E0E10',
    accentColor: '#E62E2D',
  },
  {
    id: 'signal-cyan',
    name: 'Signal Cyan',
    backgroundColor: '#0A0F14',
    primaryColor: '#E8F4F8',
    accentColor: '#38E8FF',
  },
  {
    id: 'atelier-sand',
    name: 'Atelier Sand',
    backgroundColor: '#EBE5DB',
    primaryColor: '#1B1917',
    accentColor: '#2552E8',
  },
  {
    id: 'obsidian-mono',
    name: 'Obsidian Mono',
    backgroundColor: '#09090B',
    primaryColor: '#EAEAE6',
    accentColor: '#FFFFFF',
  },
  {
    id: 'cobalt-blueprint',
    name: 'Cobalt Blueprint',
    backgroundColor: '#0F2B5B',
    primaryColor: '#F0F6FF',
    accentColor: '#63E6FF',
  },
  {
    id: 'phosphor-crt',
    name: 'Phosphor CRT',
    backgroundColor: '#050D08',
    primaryColor: '#3BFF8C',
    accentColor: '#C6FF6B',
  },
];

export const PRIMARY_COLORS = [
  '#111111',
  '#F2F2EE',
  '#E8F4F8',
  '#F0F6FF',
  '#3BFF8C',
  '#D4FF00',
  '#FF4D00',
  '#38E8FF',
];

export const ACCENT_COLORS = [
  '#FF4D00',
  '#D4FF00',
  '#E62E2D',
  '#38E8FF',
  '#2552E8',
  '#C6FF6B',
  '#845EF7',
  '#FFFFFF',
];

export const BG_COLORS = [
  '#0B0B0D',
  '#0A0F14',
  '#0F2B5B',
  '#050D08',
  '#F3F2EC',
  '#FAFAFA',
  '#EBE5DB',
  '#1A1A1D',
];

// ─── Global Grid State ─────────────────────────────────────────

export const CANVAS_BASE = 1000;

export type GridDensity = 1 | 2 | 3;

export type GridVariant = 'dots' | 'lines' | 'crosses' | 'double-lines' | 'dashes' | 'none';

export type TextureType =
  | 'none'
  | 'paper'
  | 'grain'
  | 'foil'
  | 'crt'
  | 'aluminum'
  | 'stencil';

export type CompositeType =
  | 'none'
  | 'car-window'
  | 'pcb-silkscreen'
  | 'tshirt-label'
  | 'esper-viewer'
  | 'concrete-stencil';

export type CompositionArchetype =
  | 'auto'
  | 'spec-plate'
  | 'swiss-editorial'
  | 'logistics-label'
  | 'telemetry-hud'
  | 'bento-modular'
  | 'minimal-mark';

export type GridState = {
  gridDensity: GridDensity;
  aspectRatio: AspectRatio;
  gridSpacing: number;
  cornerRadius: number;
  strokeWidth: number;
  lineThickness: number;
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  fontFamily: string;
  elements: ElementNode[];
  texture: TextureType;
  textureIntensity: number;
  composite?: CompositeType;
  gridVariant: GridVariant;
  showCropMarks: boolean;
};

export const DEFAULT_STATE: GridState = {
  gridDensity: 2,
  aspectRatio: ASPECT_RATIOS[0], // 1:1
  gridSpacing: 12,
  cornerRadius: 4,
  strokeWidth: 1.75,
  lineThickness: 2,
  primaryColor: '#111111',
  accentColor: '#FF4D00',
  backgroundColor: '#F3F2EC',
  fontFamily: "'42dot Sans', sans-serif",
  elements: [],
  texture: 'paper',
  textureIntensity: 55,
  composite: 'none',
  gridVariant: 'dots',
  showCropMarks: true,
};
