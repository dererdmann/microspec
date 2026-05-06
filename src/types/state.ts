// ─── Element Types ─────────────────────────────────────────────

export type ElementType = 'icon' | 'text' | 'line' | 'qrcode' | 'barcode';

export type ElementNode = {
  id: string;
  type: ElementType;
  /** Icon name (PascalCase key from icon registry) or text string */
  content: string;
  /** Grid column index (0-based) */
  x: number;
  /** Grid row index (0-based) */
  y: number;
  /** Width in grid cells */
  w: number;
  /** Height in grid cells */
  h: number;
  /** Text alignment: left, center, right (optional, defaults to center) */
  align?: 'left' | 'center' | 'right';
};

// ─── Aspect Ratio ──────────────────────────────────────────────

export type AspectRatio = {
  w: number;
  h: number;
  label: string;
};

export const ASPECT_RATIOS: AspectRatio[] = [
  { w: 1, h: 1, label: '1:1' },
  { w: 1, h: 2, label: '1:2' },
  { w: 2, h: 1, label: '2:1' },
  { w: 5, h: 4, label: '5:4' },
  { w: 4, h: 5, label: '4:5' },
];

// ─── Font Definitions ──────────────────────────────────────────

export type FontOption = {
  name: string;
  family: string;
};

export const FONT_OPTIONS: FontOption[] = [
  { name: 'Inter',        family: "'Inter', sans-serif" },
  { name: 'Space Grotesk', family: "'Space Grotesk', sans-serif" },
  { name: 'Outfit',       family: "'Outfit', sans-serif" },
  { name: 'DM Sans',      family: "'DM Sans', sans-serif" },
  { name: 'JetBrains Mono', family: "'JetBrains Mono', monospace" },
  { name: 'Fira Code',    family: "'Fira Code', monospace" },
  { name: 'IBM Plex Mono', family: "'IBM Plex Mono', monospace" },
  { name: 'Roboto Mono',  family: "'Roboto Mono', monospace" },
  { name: 'Silkscreen',   family: "'Silkscreen', cursive" },
  { name: 'Press Start 2P', family: "'Press Start 2P', cursive" },
  { name: 'VT323',        family: "'VT323', monospace" },
];

// ─── Color Palettes ────────────────────────────────────────────

export const PRIMARY_COLORS = [
  '#E0E0E0', // Silver
  '#00E5A0', // Mint
  '#FF6B35', // Tangerine
  '#845EF7', // Violet
  '#22D3EE', // Cyan
  '#FACC15', // Gold
  '#FF4D6D', // Coral
  '#FFFFFF', // White
];

export const BG_COLORS = [
  '#0A0A0A', // Almost Black
  '#121212', // Dark Grey
  '#1A1A2E', // Deep Navy
  '#0D1B2A', // Midnight Blue
  '#1B0A28', // Deep Purple
  '#0A1A0A', // Dark Forest
  '#FFFFFF', // White
  '#F5F5F0', // Off-White
];

// ─── Global State ──────────────────────────────────────────────

export const CANVAS_BASE = 1000; // base unit for SVG viewBox

export type TextureType = 'none' | 'crt' | 'foil' | 'grain';

export type GridState = {
  gridResolution: number;
  aspectRatio: AspectRatio;
  gridSpacing: number;
  strokeWidth: number;
  lineThickness: number;
  primaryColor: string;
  backgroundColor: string;
  fontFamily: string;
  elements: ElementNode[];
  texture: TextureType;
};

export const DEFAULT_STATE: GridState = {
  gridResolution: 4,
  aspectRatio: ASPECT_RATIOS[0], // 1:1
  gridSpacing: 16,
  strokeWidth: 2,
  lineThickness: 2,
  primaryColor: '#E0E0E0',
  backgroundColor: '#0A0A0A',
  fontFamily: "'Inter', sans-serif",
  elements: [],
  texture: 'none',
};
