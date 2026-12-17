/**
 * Curated SVG symbol library for MicroSpec.
 * Standard icons use viewBox "0 0 24 24".
 * Wide marks use viewBox "0 0 48 24" (2x1) or "0 0 72 24" (3x1).
 */

export type IconCategory = 'technical' | 'geometric' | 'marks' | 'wide';

export type IconCircle = {
  cx: number;
  cy: number;
  r: number;
  fill?: boolean;
};

export type IconRect = {
  x: number;
  y: number;
  width: number;
  height: number;
  rx?: number;
  fill?: boolean;
};

export type IconDefinition = {
  name: string;
  label: string;
  category: IconCategory;
  viewBox?: string;
  defaultW?: number;
  defaultH?: number;
  paths: string[];
  circles?: IconCircle[];
  rects?: IconRect[];
};

export const ICON_LIBRARY: IconDefinition[] = [
  // ── Technical ────────────────────────────────────────────────
  {
    name: 'Crosshair',
    label: 'Crosshair',
    category: 'technical',
    paths: ['M12 2L12 6', 'M12 18L12 22', 'M2 12L6 12', 'M18 12L22 12'],
    circles: [{ cx: 12, cy: 12, r: 7 }],
  },
  {
    name: 'Target',
    label: 'Target',
    category: 'technical',
    paths: [],
    circles: [
      { cx: 12, cy: 12, r: 9.5 },
      { cx: 12, cy: 12, r: 5.5 },
      { cx: 12, cy: 12, r: 1.5, fill: true },
    ],
  },
  {
    name: 'Aperture',
    label: 'Aperture',
    category: 'technical',
    paths: [
      'M14.31 8l5.74 9.94',
      'M9.69 8h11.48',
      'M7.38 12l5.74-9.94',
      'M9.69 16L3.95 6.06',
      'M14.31 16H2.83',
      'M16.62 12l-5.74 9.94',
    ],
    circles: [{ cx: 12, cy: 12, r: 10 }],
  },
  {
    name: 'Globe',
    label: 'Globe',
    category: 'technical',
    paths: [
      'M2 12h20',
      'M12 2a14 14 0 0 1 4 10 14 14 0 0 1-4 10 14 14 0 0 1-4-10 14 14 0 0 1 4-10z',
    ],
    circles: [{ cx: 12, cy: 12, r: 10 }],
  },
  {
    name: 'Cpu',
    label: 'CPU',
    category: 'technical',
    paths: [
      'M9 2v3', 'M15 2v3', 'M9 19v3', 'M15 19v3',
      'M2 9h3', 'M2 15h3', 'M19 9h3', 'M19 15h3',
    ],
    rects: [
      { x: 5, y: 5, width: 14, height: 14, rx: 2 },
      { x: 9, y: 9, width: 6, height: 6 },
    ],
  },
  {
    name: 'Terminal',
    label: 'Terminal',
    category: 'technical',
    paths: ['M4 17l6-5-6-5', 'M12 19h8'],
  },
  {
    name: 'Activity',
    label: 'Pulse',
    category: 'technical',
    paths: ['M22 12h-4l-3 9L9 3l-3 9H2'],
  },
  {
    name: 'Zap',
    label: 'Bolt',
    category: 'technical',
    paths: ['M13 2L3 14h9l-1 8 10-12h-9l1-8z'],
  },
  {
    name: 'Compass',
    label: 'Compass',
    category: 'technical',
    paths: ['M16.24 7.76l-2.54 6.34-6.34 2.54 2.54-6.34 6.34-2.54z'],
    circles: [{ cx: 12, cy: 12, r: 10 }],
  },
  {
    name: 'Power',
    label: 'Power',
    category: 'technical',
    paths: ['M12 2v10', 'M18.36 6.64A9 9 0 1 1 5.64 6.64'],
  },
  {
    name: 'Maximize',
    label: 'Bounds',
    category: 'technical',
    paths: [
      'M8 3H5a2 2 0 0 0-2 2v3',
      'M21 8V5a2 2 0 0 0-2-2h-3',
      'M3 16v3a2 2 0 0 0 2 2h3',
      'M16 21h3a2 2 0 0 0 2-2v-3',
    ],
  },
  {
    name: 'Eye',
    label: 'Optic',
    category: 'technical',
    paths: ['M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z'],
    circles: [{ cx: 12, cy: 12, r: 3 }],
  },
  {
    name: 'Shield',
    label: 'Shield',
    category: 'technical',
    paths: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
  },

  // ── Geometric ────────────────────────────────────────────────
  {
    name: 'Box',
    label: 'Cube',
    category: 'geometric',
    paths: [
      'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z',
      'M3.27 6.96L12 12.01l8.73-5.05',
      'M12 22.08V12',
    ],
  },
  {
    name: 'Layers',
    label: 'Layers',
    category: 'geometric',
    paths: [
      'M12 2L2 7l10 5 10-5-10-5z',
      'M2 17l10 5 10-5',
      'M2 12l10 5 10-5',
    ],
  },
  {
    name: 'Grid',
    label: 'Grid',
    category: 'geometric',
    paths: [],
    rects: [
      { x: 3, y: 3, width: 7.5, height: 7.5 },
      { x: 13.5, y: 3, width: 7.5, height: 7.5 },
      { x: 13.5, y: 13.5, width: 7.5, height: 7.5 },
      { x: 3, y: 13.5, width: 7.5, height: 7.5 },
    ],
  },
  {
    name: 'Hexagon',
    label: 'Hex',
    category: 'geometric',
    paths: [
      'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z',
    ],
  },
  {
    name: 'Octagon',
    label: 'Octagon',
    category: 'geometric',
    paths: ['M7.86 2h8.28L22 7.86v8.28L16.14 22H7.86L2 16.14V7.86L7.86 2z'],
  },
  {
    name: 'Triangle',
    label: 'Delta',
    category: 'geometric',
    paths: ['M12 3L21 20H3L12 3z'],
  },
  {
    name: 'Circle',
    label: 'Circle',
    category: 'geometric',
    paths: [],
    circles: [{ cx: 12, cy: 12, r: 9.5 }],
  },
  {
    name: 'Square',
    label: 'Square',
    category: 'geometric',
    paths: [],
    rects: [{ x: 3, y: 3, width: 18, height: 18, rx: 1.5 }],
  },
  {
    name: 'Diamond',
    label: 'Diamond',
    category: 'geometric',
    paths: ['M12 2L22 12L12 22L2 12Z'],
  },
  {
    name: 'Star',
    label: 'Star',
    category: 'geometric',
    paths: [
      'M12 2l2.9 6.2 6.8.9-5 4.8 1.2 6.8L12 17.5l-5.9 3.2 1.2-6.8-5-4.8 6.8-.9L12 2z',
    ],
  },
  {
    name: 'ArrowUpRight',
    label: 'Vector',
    category: 'geometric',
    paths: ['M6 18L18 6', 'M8 6h10v10'],
  },
  {
    name: 'Hash',
    label: 'Hash',
    category: 'geometric',
    paths: ['M4 9h16', 'M4 15h16', 'M10 3l-2 18', 'M16 3l-2 18'],
  },
  {
    name: 'Infinity',
    label: 'Loop',
    category: 'geometric',
    paths: [
      'M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4zm0 0c2 2.67 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1.33-6 4z',
    ],
  },
  {
    name: 'Sun',
    label: 'Solar',
    category: 'geometric',
    paths: [
      'M12 1v2', 'M12 21v2',
      'M4.22 4.22l1.42 1.42', 'M18.36 18.36l1.42 1.42',
      'M1 12h2', 'M21 12h2',
      'M4.22 19.78l1.42-1.42', 'M18.36 5.64l1.42-1.42',
    ],
    circles: [{ cx: 12, cy: 12, r: 5 }],
  },
  {
    name: 'Moon',
    label: 'Lunar',
    category: 'geometric',
    paths: ['M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z'],
  },

  // ── Micro-Graphic Marks ──────────────────────────────────────
  {
    name: 'Asterisk',
    label: 'Asterisk',
    category: 'marks',
    paths: ['M12 2v20', 'M3.34 7l17.32 10', 'M20.66 7L3.34 17'],
  },
  {
    name: 'SwissCross',
    label: 'Plus',
    category: 'marks',
    paths: ['M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z'],
  },
  {
    name: 'Registration',
    label: 'Reg Mark',
    category: 'marks',
    paths: ['M12 1v22', 'M1 12h22', 'M12 5a7 7 0 0 1 7 7h-7V5z', 'M12 19a7 7 0 0 1-7-7h7v7z'],
    circles: [{ cx: 12, cy: 12, r: 7 }],
  },
  {
    name: 'Concentric',
    label: 'Rings',
    category: 'marks',
    paths: [],
    circles: [
      { cx: 12, cy: 12, r: 10 },
      { cx: 12, cy: 12, r: 6.5 },
      { cx: 12, cy: 12, r: 3 },
    ],
  },
  {
    name: 'HalfCircle',
    label: 'Phase',
    category: 'marks',
    paths: ['M12 2a10 10 0 0 1 0 20V2z'],
    circles: [{ cx: 12, cy: 12, r: 10 }],
  },
  {
    name: 'Orbit',
    label: 'Orbit',
    category: 'marks',
    paths: [
      'M4.93 19.07C2.5 16.64 4.1 11.1 8.5 6.7c4.4-4.4 9.94-6 12.37-3.57 2.43 2.43.83 7.97-3.57 12.37-4.4 4.4-9.94 6-12.37 3.57z',
    ],
    circles: [
      { cx: 12, cy: 12, r: 3 },
      { cx: 18, cy: 6, r: 1.5, fill: true },
    ],
  },
  {
    name: 'Hazard',
    label: 'Hazard',
    category: 'marks',
    paths: ['M12 3L21 19H3L12 3z', 'M12 9v4.5', 'M12 16.5v.5'],
  },
  {
    name: 'Spiral',
    label: 'Helix',
    category: 'marks',
    paths: [
      'M12 12c0-1.1.9-2 2-2s2 .9 2 2c0 2.2-1.8 4-4 4-3.3 0-6-2.7-6-6 0-4.4 3.6-8 8-8 5.5 0 10 4.5 10 10',
    ],
  },
  {
    name: 'ArrowCluster',
    label: 'Transit',
    category: 'marks',
    paths: ['M4 7h12', 'M12 3l4 4-4 4', 'M20 17H8', 'M12 13l-4 4 4 4'],
  },
  {
    name: 'CornerTicks',
    label: 'Reticle',
    category: 'marks',
    paths: [
      'M3 8V3h5', 'M16 3h5v5', 'M21 16v5h-5', 'M8 21H3v-5',
      'M9 12h6', 'M12 9v6',
    ],
  },
  {
    name: 'BioGrid',
    label: 'Matrix',
    category: 'marks',
    paths: [],
    circles: [
      { cx: 6, cy: 6, r: 1.5, fill: true },
      { cx: 12, cy: 6, r: 1.5, fill: true },
      { cx: 18, cy: 6, r: 1.5, fill: true },
      { cx: 6, cy: 12, r: 1.5, fill: true },
      { cx: 12, cy: 12, r: 3 },
      { cx: 18, cy: 12, r: 1.5, fill: true },
      { cx: 6, cy: 18, r: 1.5, fill: true },
      { cx: 12, cy: 18, r: 1.5, fill: true },
      { cx: 18, cy: 18, r: 1.5, fill: true },
    ],
  },
  {
    name: 'SignalWave',
    label: 'Signal',
    category: 'marks',
    paths: ['M2 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0', 'M2 12h20'],
  },

  // ── Wide Marks (2×1 & 3×1) ───────────────────────────────────
  {
    name: 'ChevronStrip',
    label: 'Chevrons',
    category: 'wide',
    viewBox: '0 0 48 24',
    defaultW: 2,
    defaultH: 1,
    paths: [
      'M6 5l7 7-7 7',
      'M16 5l7 7-7 7',
      'M26 5l7 7-7 7',
      'M36 5l7 7-7 7',
    ],
  },
  {
    name: 'InterlockRings',
    label: 'Venn',
    category: 'wide',
    viewBox: '0 0 48 24',
    defaultW: 2,
    defaultH: 1,
    paths: ['M4 12h40'],
    circles: [
      { cx: 17, cy: 12, r: 8 },
      { cx: 31, cy: 12, r: 8 },
      { cx: 24, cy: 12, r: 2, fill: true },
    ],
  },
  {
    name: 'DiagonalBars',
    label: 'Hazard Bar',
    category: 'wide',
    viewBox: '0 0 48 24',
    defaultW: 2,
    defaultH: 1,
    paths: [
      'M4 19L12 5',
      'M12 19L20 5',
      'M20 19L28 5',
      'M28 19L36 5',
      'M36 19L44 5',
    ],
    rects: [{ x: 2, y: 4, width: 44, height: 16 }],
  },
  {
    name: 'WaveBar',
    label: 'Harmonic',
    category: 'wide',
    viewBox: '0 0 48 24',
    defaultW: 2,
    defaultH: 1,
    paths: [
      'M2 12c3-8 6-8 9 0s6 8 9 0 6-8 9 0 6 8 9 0 6-8 8 0',
      'M2 12h44',
    ],
  },
  {
    name: 'GridMatrix',
    label: 'Node Array',
    category: 'wide',
    viewBox: '0 0 48 24',
    defaultW: 2,
    defaultH: 1,
    paths: ['M6 12h36', 'M18 4v16', 'M30 4v16'],
    rects: [{ x: 3, y: 4, width: 42, height: 16, rx: 2 }],
    circles: [
      { cx: 11, cy: 12, r: 2, fill: true },
      { cx: 24, cy: 12, r: 2.5 },
      { cx: 37, cy: 12, r: 2, fill: true },
    ],
  },
  {
    name: 'SplitSphere',
    label: 'Telemetry Orb',
    category: 'wide',
    viewBox: '0 0 48 24',
    defaultW: 2,
    defaultH: 1,
    paths: ['M4 12h40', 'M24 3v18'],
    circles: [
      { cx: 24, cy: 12, r: 8.5 },
      { cx: 10, cy: 12, r: 3 },
      { cx: 38, cy: 12, r: 3 },
    ],
  },
  {
    name: 'TripleArrows',
    label: 'Flow 3x1',
    category: 'wide',
    viewBox: '0 0 72 24',
    defaultW: 3,
    defaultH: 1,
    paths: [
      'M4 12h16', 'M15 7l5 5-5 5',
      'M28 12h16', 'M39 7l5 5-5 5',
      'M52 12h16', 'M63 7l5 5-5 5',
    ],
  },
  {
    name: 'TechnicalScaleMark',
    label: 'Vernier 3x1',
    category: 'wide',
    viewBox: '0 0 72 24',
    defaultW: 3,
    defaultH: 1,
    paths: [
      'M4 16h64',
      'M4 6v14', 'M12 11v5', 'M20 8v8', 'M28 11v5', 'M36 6v14',
      'M44 11v5', 'M52 8v8', 'M60 11v5', 'M68 6v14',
    ],
  },
];

// Curated micro-graphic labels for composition & randomizer
export const TEXT_OPTIONS = [
  'SPEC-04',
  'MICROSPEC',
  'MODULE',
  'ARCHIVE',
  'SYSTEM',
  'REV.02',
  'LABS',
  'UNIT-09',
  'TYO / BER',
  'PROTO',
  'INDEX',
  'SIGNAL',
  'ACTIVE',
  'FIELD',
  'CORE',
  'DATA',
  'MATRIX',
  'SYNC',
  'ATELIER',
  'PROOF',
];
