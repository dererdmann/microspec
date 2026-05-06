/**
 * SVG path data for a curated set of Lucide-style icons.
 * Each icon is a 24x24 viewBox path.
 */

export type IconDefinition = {
  name: string;
  label: string;
  paths: string[];
  extras?: string;
};

// All icons are designed for a 24×24 viewBox with stroke, no fill.
export const ICON_LIBRARY: IconDefinition[] = [
  // ── Shapes ───────────────────────────────────────────────────
  {
    name: 'Crosshair',
    label: 'Crosshair',
    paths: ['M12 2L12 6', 'M12 18L12 22', 'M2 12L6 12', 'M18 12L22 12'],
    extras: '<circle cx="12" cy="12" r="8" fill="none"/>',
  },
  {
    name: 'Hexagon',
    label: 'Hexagon',
    paths: [
      'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z',
    ],
  },
  {
    name: 'Triangle',
    label: 'Triangle',
    paths: [
      'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z',
    ],
  },
  {
    name: 'Circle',
    label: 'Circle',
    paths: [],
    extras: '<circle cx="12" cy="12" r="10" fill="none"/>',
  },
  {
    name: 'Square',
    label: 'Square',
    paths: [],
    extras: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2" fill="none"/>',
  },
  {
    name: 'Star',
    label: 'Star',
    paths: [
      'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
    ],
  },
  {
    name: 'Diamond',
    label: 'Diamond',
    paths: [
      'M2.7 10.3a2.41 2.41 0 0 0 0 3.41l7.59 7.59a2.41 2.41 0 0 0 3.41 0l7.59-7.59a2.41 2.41 0 0 0 0-3.41l-7.59-7.59a2.41 2.41 0 0 0-3.41 0L2.7 10.3z',
    ],
  },
  {
    name: 'Octagon',
    label: 'Octagon',
    paths: [
      'M7.86 2h8.28L22 7.86v8.28L16.14 22H7.86L2 16.14V7.86L7.86 2z',
    ],
  },
  {
    name: 'Pentagon',
    label: 'Pentagon',
    paths: [
      'M12 2l9.5 6.9-3.6 11.1H6.1L2.5 8.9 12 2z',
    ],
  },

  // ── Tech & Data ──────────────────────────────────────────────
  {
    name: 'Zap',
    label: 'Bolt',
    paths: ['M13 2L3 14h9l-1 8 10-12h-9l1-8z'],
  },
  {
    name: 'Wifi',
    label: 'Signal',
    paths: [
      'M5 12.55a11 11 0 0 1 14.08 0',
      'M1.42 9a16 16 0 0 1 21.16 0',
      'M8.53 16.11a6 6 0 0 1 6.95 0',
    ],
    extras: '<circle cx="12" cy="20" r="1" fill="currentColor"/>',
  },
  {
    name: 'Activity',
    label: 'Pulse',
    paths: ['M22 12h-4l-3 9L9 3l-3 9H2'],
  },
  {
    name: 'Cpu',
    label: 'CPU',
    paths: [
      'M9 2v3', 'M15 2v3', 'M9 19v3', 'M15 19v3',
      'M2 9h3', 'M2 15h3', 'M19 9h3', 'M19 15h3',
    ],
    extras:
      '<rect x="5" y="5" width="14" height="14" rx="2" fill="none"/>' +
      '<rect x="9" y="9" width="6" height="6" fill="none"/>',
  },
  {
    name: 'Database',
    label: 'Database',
    paths: ['M12 8V22', 'M4 14h16', 'M4 8h16'],
    extras:
      '<ellipse cx="12" cy="5" rx="8" ry="3" fill="none"/>' +
      '<path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5" fill="none"/>',
  },
  {
    name: 'Server',
    label: 'Server',
    paths: ['M6 10h.01', 'M6 18h.01'],
    extras:
      '<rect x="2" y="2" width="20" height="8" rx="2" ry="2" fill="none"/>' +
      '<rect x="2" y="14" width="20" height="8" rx="2" ry="2" fill="none"/>',
  },
  {
    name: 'Terminal',
    label: 'Terminal',
    paths: ['M4 17l6-6-6-6', 'M12 19h8'],
  },
  {
    name: 'Code',
    label: 'Code',
    paths: ['M16 18l6-6-6-6', 'M8 6l-6 6 6 6'],
  },
  {
    name: 'Binary',
    label: 'Binary',
    paths: ['M10 4H6v6h4V4z', 'M18 14h-4v6h4v-6z'],
    extras:
      '<path d="M14 4h2v6" fill="none"/>' +
      '<path d="M6 14h2v6" fill="none"/>',
  },

  // ── Navigation & UI ──────────────────────────────────────────
  {
    name: 'Eye',
    label: 'Eye',
    paths: ['M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z'],
    extras: '<circle cx="12" cy="12" r="3" fill="none"/>',
  },
  {
    name: 'Globe',
    label: 'Globe',
    paths: [
      'M2 12h20',
      'M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z',
    ],
    extras: '<circle cx="12" cy="12" r="10" fill="none"/>',
  },
  {
    name: 'Shield',
    label: 'Shield',
    paths: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
  },
  {
    name: 'Target',
    label: 'Target',
    paths: [],
    extras:
      '<circle cx="12" cy="12" r="10" fill="none"/>' +
      '<circle cx="12" cy="12" r="6" fill="none"/>' +
      '<circle cx="12" cy="12" r="2" fill="none"/>',
  },
  {
    name: 'Compass',
    label: 'Compass',
    paths: ['M16.24 7.76l-2.54 6.34-6.34 2.54 2.54-6.34 6.34-2.54z'],
    extras: '<circle cx="12" cy="12" r="10" fill="none"/>',
  },
  {
    name: 'ArrowUpRight',
    label: 'Arrow',
    paths: ['M7 17L17 7', 'M7 7h10v10'],
  },
  {
    name: 'Hash',
    label: 'Hash',
    paths: ['M4 9h16', 'M4 15h16', 'M10 3l-2 18', 'M16 3l-2 18'],
  },
  {
    name: 'Navigation',
    label: 'Nav',
    paths: ['M3 11l19-9-9 19-2-8-8-2z'],
  },
  {
    name: 'MapPin',
    label: 'Pin',
    paths: ['M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z'],
    extras: '<circle cx="12" cy="10" r="3" fill="none"/>',
  },

  // ── 3D & Spatial ─────────────────────────────────────────────
  {
    name: 'Box',
    label: 'Cube',
    paths: [
      'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z',
      'M3.27 6.96L12 12.01l8.73-5.05',
      'M12 22.08V12',
    ],
  },
  {
    name: 'Layers',
    label: 'Layers',
    paths: [
      'M12 2L2 7l10 5 10-5-10-5z',
      'M2 17l10 5 10-5',
      'M2 12l10 5 10-5',
    ],
  },
  {
    name: 'Grid',
    label: 'Grid',
    paths: [],
    extras:
      '<rect x="3" y="3" width="7" height="7" fill="none"/>' +
      '<rect x="14" y="3" width="7" height="7" fill="none"/>' +
      '<rect x="14" y="14" width="7" height="7" fill="none"/>' +
      '<rect x="3" y="14" width="7" height="7" fill="none"/>',
  },
  {
    name: 'Maximize',
    label: 'Expand',
    paths: [
      'M8 3H5a2 2 0 0 0-2 2v3',
      'M21 8V5a2 2 0 0 0-2-2h-3',
      'M3 16v3a2 2 0 0 0 2 2h3',
      'M16 21h3a2 2 0 0 0 2-2v-3',
    ],
  },
  {
    name: 'Move',
    label: 'Move',
    paths: [
      'M5 9l-3 3 3 3',
      'M9 5l3-3 3 3',
      'M15 19l-3 3-3-3',
      'M19 9l3 3-3 3',
      'M2 12h20',
      'M12 2v20',
    ],
  },
  {
    name: 'RotateCw',
    label: 'Rotate',
    paths: ['M23 4v6h-6'],
    extras:
      '<path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" fill="none"/>',
  },

  // ── Abstract & Symbols ───────────────────────────────────────
  {
    name: 'Aperture',
    label: 'Aperture',
    paths: [
      'M14.31 8l5.74 9.94',
      'M9.69 8h11.48',
      'M7.38 12l5.74-9.94',
      'M9.69 16L3.95 6.06',
      'M14.31 16H2.83',
      'M16.62 12l-5.74 9.94',
    ],
    extras: '<circle cx="12" cy="12" r="10" fill="none"/>',
  },
  {
    name: 'Anchor',
    label: 'Anchor',
    paths: ['M12 8V22', 'M5 12H2a10 10 0 0 0 20 0h-3'],
    extras: '<circle cx="12" cy="5" r="3" fill="none"/>',
  },
  {
    name: 'Infinity',
    label: 'Infinity',
    paths: [
      'M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4zm0 0c2 2.67 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1.33-6 4z',
    ],
  },
  {
    name: 'AtSign',
    label: 'At',
    paths: ['M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94'],
    extras: '<circle cx="12" cy="12" r="4" fill="none"/>',
  },
  {
    name: 'Power',
    label: 'Power',
    paths: ['M12 2v10', 'M18.36 6.64A9 9 0 1 1 5.64 6.64'],
  },
  {
    name: 'Sun',
    label: 'Sun',
    paths: [
      'M12 1v2', 'M12 21v2',
      'M4.22 4.22l1.42 1.42', 'M18.36 18.36l1.42 1.42',
      'M1 12h2', 'M21 12h2',
      'M4.22 19.78l1.42-1.42', 'M18.36 5.64l1.42-1.42',
    ],
    extras: '<circle cx="12" cy="12" r="5" fill="none"/>',
  },
  {
    name: 'Moon',
    label: 'Moon',
    paths: ['M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z'],
  },
  {
    name: 'Droplet',
    label: 'Drop',
    paths: ['M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0L12 2.69z'],
  },
  {
    name: 'Flame',
    label: 'Flame',
    paths: [
      'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14 0-5.5 3-7 .5 2.5 2 4.9 4 6.5 3 2.5 3 5.5 1 8a6 6 0 0 1-11 0c-1-1.5-1-3.5 0-5',
    ],
  },
  {
    name: 'Heart',
    label: 'Heart',
    paths: [
      'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z',
    ],
  },
  {
    name: 'Music',
    label: 'Music',
    paths: ['M9 18V5l12-2v13'],
    extras:
      '<circle cx="6" cy="18" r="3" fill="none"/>' +
      '<circle cx="18" cy="16" r="3" fill="none"/>',
  },
  {
    name: 'Award',
    label: 'Award',
    paths: ['M8.21 13.89L7 23l5-3 5 3-1.21-9.12'],
    extras: '<circle cx="12" cy="8" r="7" fill="none"/>',
  },
  {
    name: 'Feather',
    label: 'Feather',
    paths: [
      'M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z',
      'M16 8L2 22',
      'M17.5 15H9',
    ],
  },
];

// Text content options for the randomizer
export const TEXT_OPTIONS = [
  'SYSTEM',
  'MODULE',
  'ANTI-GRAVITY',
  'v2.0',
  'ACTIVE',
  'READY',
  'NODE',
  'ALPHA',
  'DELTA',
  'STATUS',
  'UNIT',
  'CORE',
  'ZONE',
  'LINK',
  'DATA',
  'SCAN',
  'SYNC',
  'MARK',
  'AXIS',
  'GRID',
];
