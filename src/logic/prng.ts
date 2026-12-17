// ─── Deterministic PRNG & Seeded Procedural Helpers ────────────

/**
 * Mulberry32 fast 32-bit seeded PRNG returning values in [0, 1).
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix: number, iy: number, seed: number): number {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed | 0, 1442695041);
  h = (h ^ (h >>> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * Smooth 2D value noise in [0, 1] for organic halftone fields.
 */
export function noise2D(x: number, y: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smoothstep(x - x0);
  const fy = smoothstep(y - y0);

  const v00 = hash2D(x0, y0, seed);
  const v10 = hash2D(x0 + 1, y0, seed);
  const v01 = hash2D(x0, y0 + 1, seed);
  const v11 = hash2D(x0 + 1, y0 + 1, seed);

  const nx0 = v00 + (v10 - v00) * fx;
  const nx1 = v01 + (v11 - v01) * fx;
  return nx0 + (nx1 - nx0) * fy;
}

export function seededPick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function seededShuffle<T>(rng: () => number, arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff) + 1;
}

// ─── Serial Number Generator ───────────────────────────────────

const SERIAL_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateSerial(seed: number, style: 'sn' | 'lot' | 'hex' = 'sn'): string {
  const rng = mulberry32(seed);
  const block = (len: number) =>
    Array.from({ length: len }, () => SERIAL_ALPHABET[Math.floor(rng() * SERIAL_ALPHABET.length)]).join('');

  if (style === 'lot') {
    const num = String(Math.floor(100 + rng() * 900));
    return `LOT-${num}/${block(4)}`;
  }
  if (style === 'hex') {
    const hex = () => Math.floor(rng() * 0xffff).toString(16).toUpperCase().padStart(4, '0');
    return `0x${hex()}-${hex()}`;
  }
  return `SN-${block(4)}-${block(4)}`;
}

// ─── Geo Coordinates ───────────────────────────────────────────

export type GeoCity = {
  name: string;
  coords: string;
};

export const GEO_CITIES: GeoCity[] = [
  { name: 'TOKYO', coords: '35.6762° N / 139.6503° E' },
  { name: 'BERLIN', coords: '52.5200° N / 13.4050° E' },
  { name: 'ZÜRICH', coords: '47.3769° N / 8.5417° E' },
  { name: 'SEOUL', coords: '37.5665° N / 126.9780° E' },
  { name: 'NEW YORK', coords: '40.7128° N / 74.0060° W' },
  { name: 'REYKJAVÍK', coords: '64.1466° N / 21.9426° W' },
  { name: 'LONDON', coords: '51.5072° N / 0.1276° W' },
  { name: 'KYOTO', coords: '35.0116° N / 135.7681° E' },
];

export function generateGeo(seed: number): string {
  const rng = mulberry32(seed);
  const lat = (rng() * 75).toFixed(4);
  const lon = (rng() * 170).toFixed(4);
  const ns = rng() > 0.35 ? 'N' : 'S';
  const ew = rng() > 0.45 ? 'E' : 'W';
  return `${lat}° ${ns} / ${lon}° ${ew}`;
}

// ─── Pixel Art 8×8 Presets ─────────────────────────────────────

export type PixelPreset = {
  id: string;
  name: string;
  cols: number;
  rows: number;
  pixels: string;
};

export const PIXEL_PRESETS: PixelPreset[] = [
  {
    id: 'invader',
    name: 'Invader',
    cols: 8,
    rows: 8,
    pixels:
      '00100100' +
      '00011000' +
      '00111100' +
      '01011010' +
      '11111111' +
      '10111101' +
      '10100101' +
      '00011000',
  },
  {
    id: 'spark',
    name: 'Spark',
    cols: 8,
    rows: 8,
    pixels:
      '00011000' +
      '00011000' +
      '00111100' +
      '11111111' +
      '11111111' +
      '00111100' +
      '00011000' +
      '00011000',
  },
  {
    id: 'arrow',
    name: 'Arrow',
    cols: 8,
    rows: 8,
    pixels:
      '00011111' +
      '00001111' +
      '00011111' +
      '00111011' +
      '01110001' +
      '11100000' +
      '11000000' +
      '10000000',
  },
  {
    id: 'smile',
    name: 'Smile',
    cols: 8,
    rows: 8,
    pixels:
      '00111100' +
      '01000010' +
      '10100101' +
      '10000001' +
      '10100101' +
      '10011001' +
      '01000010' +
      '00111100',
  },
  {
    id: 'checker',
    name: 'Checker',
    cols: 8,
    rows: 8,
    pixels:
      '10101010' +
      '01010101' +
      '10101010' +
      '01010101' +
      '10101010' +
      '01010101' +
      '10101010' +
      '01010101',
  },
  {
    id: 'cross',
    name: 'Cross',
    cols: 8,
    rows: 8,
    pixels:
      '00111100' +
      '00111100' +
      '11111111' +
      '11100111' +
      '11100111' +
      '11111111' +
      '00111100' +
      '00111100',
  },
];
