import type {
  ColorPalette,
  CompositionArchetype,
  ContainerStyle,
  ElementNode,
  ElementProps,
  ElementTone,
  ElementType,
  GridState,
} from '../types/state';
import { COLOR_PALETTES, FONT_OPTIONS } from '../types/state';
import { ICON_LIBRARY, TEXT_OPTIONS } from '../data/icons';
import { getCanvasDimensions, isValidPlacement, findBestSlot } from './gridEngine';
import {
  GEO_CITIES,
  PIXEL_PRESETS,
  generateGeo,
  generateSerial,
  mulberry32,
  randomSeed,
  seededPick,
  seededShuffle,
} from './prng';

// ─── ID & Allocation Helpers ───────────────────────────────────

let _elSeq = 0;
function makeId(): string {
  return `el_${Date.now().toString(36)}_${(_elSeq++).toString(36)}`;
}

const STANDARD_ICONS = ICON_LIBRARY.filter((i) => i.category !== 'wide');
const WIDE_ICONS = ICON_LIBRARY.filter((i) => i.category === 'wide');

const SHORT_BADGES = [
  'SPEC-04',
  'REV.02',
  'MK-IV',
  'CLASS A',
  'VER 2.4',
  'BATCH 09',
  'PROTO',
  'UNIT-01',
  'PASS',
  'SERIES X',
];

const EDITORIAL_WORDS = [
  'Form & System',
  'Atelier No.04',
  'Studio Proof',
  'Edition 26',
  'Signal Index',
  'Object Study',
  'Mono Graphic',
  'Micro System',
];

const LOGISTICS_CODES = ['TYO—BER', 'ZRH—NYC', 'SEL—LDN', 'KYO—PAR', 'BER—TYO'];

class BoardAllocator {
  readonly cols: number;
  readonly rows: number;
  readonly elements: ElementNode[] = [];

  constructor(cols: number, rows: number) {
    this.cols = cols;
    this.rows = rows;
  }

  tryPlace(
    spec: Omit<ElementNode, 'id' | 'seed'> & { seed?: number }
  ): boolean {
    const candidate: ElementNode = {
      ...spec,
      id: makeId(),
      seed: spec.seed ?? Math.floor(Math.random() * 0x7fffffff) + 1,
    };

    if (
      isValidPlacement(
        candidate,
        { cols: this.cols, rows: this.rows },
        this.elements,
        undefined,
        candidate.type
      )
    ) {
      this.elements.push(candidate);
      return true;
    }
    return false;
  }

  placeInOpenSlot(
    w: number,
    h: number,
    factory: (slot: { x: number; y: number; w: number; h: number }) => Omit<ElementNode, 'id' | 'seed'> & { seed?: number },
    fallbacks: [number, number][] = []
  ): boolean {
    const slot = findBestSlot(w, h, { cols: this.cols, rows: this.rows }, this.elements, fallbacks);
    if (!slot) return false;
    return this.tryPlace(factory(slot));
  }

  addDividerH(y: number, x = 0, w = this.cols): void {
    if (y <= 0 || y >= this.rows || w <= 0) return;
    this.tryPlace({
      type: 'line',
      content: 'solid-down',
      x,
      y,
      w: Math.min(w, this.cols - x),
      h: 0,
      tone: 'muted',
      props: { lineStyle: 'solid' },
    });
  }

  addDividerV(x: number, y = 0, h = this.rows): void {
    if (x <= 0 || x >= this.cols || h <= 0) return;
    this.tryPlace({
      type: 'line',
      content: 'solid-down',
      x,
      y,
      w: 0,
      h: Math.min(h, this.rows - y),
      tone: 'muted',
      props: { lineStyle: 'solid' },
    });
  }
}

function nextInt(rng: () => number): number {
  return Math.floor(rng() * 0x7fffffff) + 1;
}

function makeBarcodeNum(rng: () => number): string {
  return Array.from({ length: 10 }, () => Math.floor(rng() * 10)).join('');
}

// ─── Archetypes ────────────────────────────────────────────────

function buildSpecPlate(board: BoardAllocator, rng: () => number): void {
  const { cols, rows } = board;
  const icons = seededShuffle(rng, STANDARD_ICONS);
  const hero = icons[0];
  const secondary = icons[1];
  const title = seededPick(rng, TEXT_OPTIONS);
  const badge = seededPick(rng, SHORT_BADGES);
  const wide = seededPick(rng, WIDE_ICONS);

  // Header row
  const badgeW = cols >= 5 ? 2 : 1;
  const titleW = Math.max(2, cols - badgeW);
  board.tryPlace({
    type: 'text',
    content: title,
    x: 0,
    y: 0,
    w: titleW,
    h: 1,
    align: 'left',
    container: 'none',
    tone: 'primary',
    seed: nextInt(rng),
  });
  board.tryPlace({
    type: 'text',
    content: badge,
    x: cols - badgeW,
    y: 0,
    w: badgeW,
    h: 1,
    align: 'center',
    container: 'filled',
    tone: 'accent',
    seed: nextInt(rng),
  });

  board.addDividerH(1);

  // Hero block (rows 1..3)
  const heroSize = cols >= 4 && rows >= 4 ? 2 : 1;
  const heroContainer: ContainerStyle = rng() > 0.45 ? 'brackets' : 'outline';
  board.tryPlace({
    type: 'icon',
    content: hero.name,
    x: 0,
    y: 1,
    w: heroSize,
    h: heroSize,
    container: heroContainer,
    tone: 'primary',
    seed: nextInt(rng),
  });

  // Side column specs next to hero
  if (cols - heroSize >= 2 && rows >= 3) {
    const sideW = cols - heroSize;
    board.tryPlace({
      type: 'datum',
      content: 'DATUM',
      x: heroSize,
      y: 1,
      w: Math.min(2, sideW),
      h: 1,
      container: 'outline',
      tone: 'primary',
      seed: nextInt(rng),
      props: { dateFormat: rng() > 0.5 ? 'iso' : 'eu-big', subtitle: 'ISSUED' },
    });
    if (rows >= 4) {
      board.tryPlace({
        type: 'serial',
        content: generateSerial(nextInt(rng), 'sn'),
        x: heroSize,
        y: 2,
        w: Math.min(2, sideW),
        h: 1,
        align: 'left',
        container: 'none',
        tone: 'muted',
        seed: nextInt(rng),
      });
    }
    if (sideW >= 3) {
      board.tryPlace({
        type: 'calibration',
        content: 'REG',
        x: cols - 1,
        y: 1,
        w: 1,
        h: 1,
        container: 'none',
        tone: 'accent',
        seed: nextInt(rng),
        props: { calMode: 'registration' },
      });
      if (rows >= 4) {
        board.tryPlace({
          type: 'icon',
          content: secondary.name,
          x: cols - 1,
          y: 2,
          w: 1,
          h: 1,
          container: 'outline',
          tone: 'primary',
          seed: nextInt(rng),
        });
      }
    }
  }

  // Lower band
  if (rows >= 4) {
    const bottomY = rows - 1;
    board.addDividerH(bottomY);
    if (cols >= 3) {
      board.tryPlace({
        type: 'barcode',
        content: makeBarcodeNum(rng),
        x: 0,
        y: bottomY,
        w: Math.min(3, cols - 1),
        h: 1,
        container: 'none',
        tone: 'primary',
        seed: nextInt(rng),
        props: { showLabel: true },
      });
      board.tryPlace({
        type: 'qrcode',
        content: `https://microspec.dirk-lankamp.com/${title.toLowerCase()}`,
        x: cols - 1,
        y: bottomY,
        w: 1,
        h: 1,
        container: 'none',
        tone: 'primary',
        seed: nextInt(rng),
      });
    }
  }

  // Middle band filler for taller grids (6x6, 8x8, 6x8, etc.)
  if (rows >= 5) {
    const midY = 3;
    board.placeInOpenSlot(
      Math.min(3, cols),
      1,
      (slot) => ({
        type: 'progress',
        content: 'INTEGRITY',
        ...slot,
        container: 'outline',
        tone: 'primary',
        props: { progress: Math.round(45 + rng() * 50), progressStyle: 'segmented' },
      }),
      [[2, 1]]
    );
    if (midY < rows - 1 && cols >= 4) {
      board.placeInOpenSlot(
        Math.min(wide.defaultW ?? 2, cols),
        1,
        (slot) => ({
          type: 'icon',
          content: wide.name,
          ...slot,
          container: 'none',
          tone: 'accent',
        }),
        [[2, 1], [1, 1]]
      );
    }
  }

  fillRemainingAccents(board, rng, 0.72);
}

function buildSwissEditorial(board: BoardAllocator, rng: () => number): void {
  const { cols, rows } = board;
  const icons = seededShuffle(rng, STANDARD_ICONS);
  const editorialFonts = FONT_OPTIONS.filter(
    (f) => f.category === 'editorial' || f.category === 'display'
  );
  const headlineFont = seededPick(rng, editorialFonts);
  const headline = seededPick(rng, EDITORIAL_WORDS);

  // Full-width display/serif headline at top
  board.tryPlace({
    type: 'text',
    content: headline,
    x: 0,
    y: 0,
    w: cols,
    h: 1,
    align: 'left',
    container: 'none',
    tone: 'primary',
    seed: nextInt(rng),
    props: {
      fontOverride: headlineFont.family,
      fontStyle: headlineFont.name === 'Instrument Serif' ? 'italic' : 'normal',
      uppercase: headlineFont.category === 'display',
    },
  });

  board.addDividerH(1);

  // Large halftone artwork block
  const halfW = Math.min(Math.max(2, Math.floor(cols / 2)), cols - 1);
  const halfH = Math.min(Math.max(2, Math.floor(rows / 2)), rows - 1);
  board.tryPlace({
    type: 'halftone',
    content: 'HALFTONE',
    x: 0,
    y: 1,
    w: halfW,
    h: halfH,
    container: 'outline',
    tone: rng() > 0.4 ? 'primary' : 'accent',
    seed: nextInt(rng),
    props: {
      halftonePattern: seededPick(rng, ['radial', 'wave', 'noise', 'diagonal'] as const),
      halftoneDensity: 7,
    },
  });

  // Right column editorial metadata + emblem
  if (cols - halfW >= 1) {
    const rightX = halfW;
    const rightW = cols - halfW;
    board.tryPlace({
      type: 'icon',
      content: icons[0].name,
      x: rightX,
      y: 1,
      w: Math.min(2, rightW),
      h: Math.min(2, rows - 1),
      container: 'filled',
      tone: 'accent',
      seed: nextInt(rng),
    });

    if (rows >= 4) {
      board.placeInOpenSlot(
        Math.min(2, rightW),
        1,
        (slot) => ({
          type: 'datum',
          content: 'DATE',
          ...slot,
          container: 'none',
          tone: 'primary',
          props: { dateFormat: 'editorial', subtitle: 'ARCHIVE' },
        }),
        [[1, 1]]
      );
    }
  }

  // Bottom bar: measurement + calibration + stamp text
  if (rows >= 4) {
    board.addDividerH(rows - 1);
    board.placeInOpenSlot(
      Math.min(3, cols),
      1,
      (slot) => ({
        type: 'measurement',
        content: 'SCALE',
        ...slot,
        container: 'none',
        tone: 'muted',
        props: { unit: 'MM', orientation: 'horizontal' },
      }),
      [[2, 1]]
    );
    board.placeInOpenSlot(1, 1, (slot) => ({
      type: 'calibration',
      content: 'MONO',
      ...slot,
      container: 'outline',
      tone: 'primary',
      props: { calMode: 'registration' },
    }));
  }

  fillRemainingAccents(board, rng, 0.65);
}

function buildLogisticsLabel(board: BoardAllocator, rng: () => number): void {
  const { cols, rows } = board;
  const route = seededPick(rng, LOGISTICS_CODES);
  const city = seededPick(rng, GEO_CITIES);

  // Bold inverted shipping header
  board.tryPlace({
    type: 'text',
    content: route,
    x: 0,
    y: 0,
    w: Math.max(2, cols - 1),
    h: 1,
    align: 'left',
    container: 'filled',
    tone: 'primary',
    seed: nextInt(rng),
  });

  board.tryPlace({
    type: 'calibration',
    content: 'CMYK',
    x: cols - 1,
    y: 0,
    w: 1,
    h: 1,
    container: 'outline',
    tone: 'primary',
    seed: nextInt(rng),
    props: { calMode: 'cmyk' },
  });

  // QR code block
  const qrSize = cols >= 4 && rows >= 4 ? 2 : 1;
  board.tryPlace({
    type: 'qrcode',
    content: `SHIP:${route}:${nextInt(rng)}`,
    x: cols - qrSize,
    y: 1,
    w: qrSize,
    h: qrSize,
    container: 'outline',
    tone: 'primary',
    seed: nextInt(rng),
  });

  // Left stacked shipping blocks
  const leftW = Math.max(1, cols - qrSize);
  board.tryPlace({
    type: 'datum',
    content: 'DISPATCH',
    x: 0,
    y: 1,
    w: Math.min(2, leftW),
    h: 1,
    container: 'outline',
    tone: 'accent',
    seed: nextInt(rng),
    props: { dateFormat: 'stamp', subtitle: 'DISPATCH' },
  });

  if (rows >= 3) {
    board.placeInOpenSlot(
      Math.min(3, leftW),
      1,
      (slot) => ({
        type: 'geo',
        content: city.coords,
        ...slot,
        container: 'none',
        tone: 'primary',
      }),
      [[Math.min(2, leftW), 1], [1, 1]]
    );
  }

  // Wide barcode strip
  const barW = Math.min(4, Math.max(2, cols - 1));
  board.placeInOpenSlot(
    barW,
    1,
    (slot) => ({
      type: 'barcode',
      content: makeBarcodeNum(rng),
      ...slot,
      container: 'outline',
      tone: 'primary',
      props: { showLabel: true },
    }),
    [[2, 1]]
  );

  // Serial tag
  board.placeInOpenSlot(
    Math.min(2, cols),
    1,
    (slot) => ({
      type: 'serial',
      content: generateSerial(nextInt(rng), 'lot'),
      ...slot,
      container: 'pill',
      tone: 'accent',
    }),
    [[1, 1]]
  );

  fillRemainingAccents(board, rng, 0.78);
}

function buildTelemetryHud(board: BoardAllocator, rng: () => number): void {
  const { cols, rows } = board;
  const radarSize = cols >= 4 && rows >= 4 ? 2 : 1;

  board.tryPlace({
    type: 'radar',
    content: 'SCAN',
    x: 0,
    y: 0,
    w: radarSize,
    h: radarSize,
    container: 'brackets',
    tone: 'accent',
    seed: nextInt(rng),
    props: { axes: seededPick(rng, [5, 6, 8] as const) },
  });

  // Waveform beside radar
  if (cols - radarSize >= 2) {
    board.tryPlace({
      type: 'waveform',
      content: 'OSC',
      x: radarSize,
      y: 0,
      w: cols - radarSize,
      h: 1,
      container: 'outline',
      tone: 'primary',
      seed: nextInt(rng),
      props: { waveStyle: seededPick(rng, ['bars', 'sine', 'pulse', 'steps'] as const) },
    });

    if (radarSize >= 2) {
      board.tryPlace({
        type: 'progress',
        content: 'SYNC',
        x: radarSize,
        y: 1,
        w: cols - radarSize,
        h: 1,
        container: 'none',
        tone: 'primary',
        seed: nextInt(rng),
        props: { progress: Math.round(55 + rng() * 40), progressStyle: 'segmented' },
      });
    }
  }

  // Ruler + geo + serial below
  if (rows >= 3) {
    board.addDividerH(radarSize);
    board.placeInOpenSlot(
      Math.min(3, cols),
      1,
      (slot) => ({
        type: 'measurement',
        content: 'RANGE',
        ...slot,
        container: 'none',
        tone: 'primary',
        props: { unit: 'PX', orientation: 'horizontal' },
      }),
      [[2, 1]]
    );
    board.placeInOpenSlot(
      Math.min(2, cols),
      1,
      (slot) => ({
        type: 'geo',
        content: generateGeo(nextInt(rng)),
        ...slot,
        container: 'outline',
        tone: 'muted',
      }),
      [[1, 1]]
    );
  }

  if (rows >= 4) {
    board.placeInOpenSlot(
      Math.min(2, cols),
      1,
      (slot) => ({
        type: 'serial',
        content: generateSerial(nextInt(rng), 'hex'),
        ...slot,
        container: 'filled',
        tone: 'primary',
      }),
      [[1, 1]]
    );
  }

  fillRemainingAccents(board, rng, 0.72);
}

function buildBentoModular(board: BoardAllocator, rng: () => number): void {
  const { cols, rows } = board;
  const icons = seededShuffle(rng, STANDARD_ICONS);
  const containers: ContainerStyle[] = ['outline', 'filled', 'brackets', 'pill'];
  const pxPreset = seededPick(rng, PIXEL_PRESETS);

  // Place 1 hero 2x2 module if space allows
  if (cols >= 4 && rows >= 4) {
    const usePixel = rng() > 0.45;
    const x = rng() > 0.5 ? 0 : Math.min(2, cols - 2);
    board.tryPlace(
      usePixel
        ? {
            type: 'pixel',
            content: pxPreset.name.toUpperCase(),
            x,
            y: 0,
            w: 2,
            h: 2,
            container: 'outline',
            tone: 'accent',
            seed: nextInt(rng),
            props: {
              pixelCols: pxPreset.cols,
              pixelRows: pxPreset.rows,
              pixels: pxPreset.pixels,
            },
          }
        : {
            type: 'halftone',
            content: 'DOTS',
            x,
            y: 0,
            w: 2,
            h: 2,
            container: 'outline',
            tone: 'primary',
            seed: nextInt(rng),
            props: { halftonePattern: 'noise', halftoneDensity: 6 },
          }
    );
  }

  // Wide title card
  board.placeInOpenSlot(
    Math.min(3, cols),
    1,
    (slot) => ({
      type: 'text',
      content: seededPick(rng, TEXT_OPTIONS),
      ...slot,
      align: 'center',
      container: 'filled',
      tone: 'primary',
    }),
    [[2, 1], [1, 1]]
  );

  // Wide waveform
  board.placeInOpenSlot(
    2,
    1,
    (slot) => ({
      type: 'waveform',
      content: 'WAVE',
      ...slot,
      container: 'outline',
      tone: 'accent',
      props: { waveStyle: 'bars' },
    }),
    [[1, 1]]
  );

  // Wide graphic mark
  const wideMark = seededPick(rng, WIDE_ICONS);
  board.placeInOpenSlot(
    wideMark.defaultW ?? 2,
    1,
    (slot) => ({
      type: 'icon',
      content: wideMark.name,
      ...slot,
      container: 'outline',
      tone: 'primary',
    }),
    [[2, 1], [1, 1]]
  );

  // Progress bar
  board.placeInOpenSlot(
    2,
    1,
    (slot) => ({
      type: 'progress',
      content: 'LOAD',
      ...slot,
      container: 'pill',
      tone: 'primary',
      props: { progress: Math.round(35 + rng() * 60), progressStyle: 'rail' },
    }),
    [[1, 1]]
  );

  // Calibration hatch or CMYK
  board.placeInOpenSlot(
    2,
    1,
    (slot) => ({
      type: 'calibration',
      content: 'CAL',
      ...slot,
      container: 'outline',
      tone: 'primary',
      props: { calMode: rng() > 0.5 ? 'hatch' : 'cmyk' },
    }),
    [[1, 1]]
  );

  // Fill remaining cells densely with clean bento tiles
  let iconIdx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (rng() > 0.85) continue; // subtle breathing room
      const icon = icons[iconIdx % icons.length];
      iconIdx++;
      const style = seededPick(rng, containers);
      const tone: ElementTone = rng() > 0.72 ? 'accent' : 'primary';
      board.tryPlace({
        type: 'icon',
        content: icon.name,
        x: c,
        y: r,
        w: 1,
        h: 1,
        container: style,
        tone,
        seed: nextInt(rng),
      });
    }
  }
}

function buildMinimalMark(board: BoardAllocator, rng: () => number): void {
  const { cols, rows } = board;
  const hero = seededPick(rng, STANDARD_ICONS);
  const word = seededPick(rng, TEXT_OPTIONS);

  const heroW = cols >= 4 && rows >= 4 ? 2 : 1;
  const heroH = heroW;
  const cx = Math.floor((cols - heroW) / 2);
  const cy = Math.max(0, Math.floor((rows - heroH) / 2) - (rows >= 4 ? 1 : 0));

  board.tryPlace({
    type: rng() > 0.3 ? 'icon' : 'radar',
    content: hero.name,
    x: cx,
    y: cy,
    w: heroW,
    h: heroH,
    container: rng() > 0.5 ? 'brackets' : 'none',
    tone: rng() > 0.6 ? 'accent' : 'primary',
    seed: nextInt(rng),
    props: { axes: 6 },
  });

  // Centered wordmark below hero
  const textW = Math.min(cols, Math.max(2, cols - 2));
  const textX = Math.floor((cols - textW) / 2);
  const textY = Math.min(rows - 1, cy + heroH);
  board.tryPlace({
    type: 'text',
    content: word,
    x: textX,
    y: textY,
    w: textW,
    h: 1,
    align: 'center',
    container: 'none',
    tone: 'primary',
    seed: nextInt(rng),
  });

  // Subtle corner framing marks
  if (cols >= 4 && rows >= 4) {
    board.tryPlace({
      type: 'calibration',
      content: 'REG',
      x: 0,
      y: 0,
      w: 1,
      h: 1,
      container: 'none',
      tone: 'muted',
      seed: nextInt(rng),
      props: { calMode: 'registration' },
    });
    board.tryPlace({
      type: 'serial',
      content: generateSerial(nextInt(rng), 'sn'),
      x: cols - 2,
      y: rows - 1,
      w: 2,
      h: 1,
      align: 'right',
      container: 'none',
      tone: 'muted',
      seed: nextInt(rng),
    });
  }
}

function fillRemainingAccents(
  board: BoardAllocator,
  rng: () => number,
  targetFillRatio: number
): void {
  const { cols, rows } = board;
  const totalCells = cols * rows;
  const icons = seededShuffle(rng, STANDARD_ICONS);
  let iconIdx = 0;

  const occupiedCount = () =>
    board.elements
      .filter((e) => e.type !== 'line')
      .reduce((sum, e) => sum + e.w * e.h, 0);

  if (occupiedCount() / totalCells >= targetFillRatio) return;

  // Prefer filling 2x1 wide icons first if room
  if (rng() > 0.35 && occupiedCount() / totalCells < targetFillRatio - 0.1) {
    const wide = seededPick(rng, WIDE_ICONS);
    board.placeInOpenSlot(wide.defaultW ?? 2, 1, (slot) => ({
      type: 'icon',
      content: wide.name,
      ...slot,
      container: rng() > 0.5 ? 'outline' : 'none',
      tone: 'primary',
    }));
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (occupiedCount() / totalCells >= targetFillRatio) return;
      if (rng() > 0.55) continue;

      const icon = icons[iconIdx % icons.length];
      iconIdx++;
      const useHatch = rng() > 0.78;
      const type: ElementType = useHatch ? 'calibration' : 'icon';
      const props: ElementProps | undefined = useHatch
        ? { calMode: rng() > 0.5 ? 'hatch' : 'mono' }
        : undefined;

      board.tryPlace({
        type,
        content: useHatch ? 'CALIB' : icon.name,
        x: c,
        y: r,
        w: 1,
        h: 1,
        container: rng() > 0.65 ? 'outline' : 'none',
        tone: rng() > 0.8 ? 'accent' : 'primary',
        seed: nextInt(rng),
        props,
      });
    }
  }
}

// ─── Public API ────────────────────────────────────────────────

const ARCHETYPE_LIST: Exclude<CompositionArchetype, 'auto'>[] = [
  'spec-plate',
  'swiss-editorial',
  'logistics-label',
  'telemetry-hud',
  'bento-modular',
  'minimal-mark',
];

export function composeGrid(
  state: Pick<
    GridState,
    'gridDensity' | 'aspectRatio' | 'gridSpacing' | 'showCropMarks'
  >,
  archetype: CompositionArchetype = 'auto',
  seed: number = randomSeed()
): ElementNode[] {
  const dims = getCanvasDimensions(state);
  const rng = mulberry32(seed);
  const board = new BoardAllocator(dims.cols, dims.rows);

  const chosen =
    archetype === 'auto' ? seededPick(rng, ARCHETYPE_LIST) : archetype;

  switch (chosen) {
    case 'spec-plate':
      buildSpecPlate(board, rng);
      break;
    case 'swiss-editorial':
      buildSwissEditorial(board, rng);
      break;
    case 'logistics-label':
      buildLogisticsLabel(board, rng);
      break;
    case 'telemetry-hud':
      buildTelemetryHud(board, rng);
      break;
    case 'bento-modular':
      buildBentoModular(board, rng);
      break;
    case 'minimal-mark':
      buildMinimalMark(board, rng);
      break;
  }

  return board.elements;
}

/**
 * Re-places existing elements cleanly into fresh grid cells without losing
 * their content or styling.
 */
export function shuffleLayout(state: GridState): ElementNode[] {
  const dims = getCanvasDimensions(state);
  const rng = mulberry32(randomSeed());
  const lines = state.elements.filter((el) => el.type === 'line');
  const blocks = seededShuffle(
    rng,
    state.elements.filter((el) => el.type !== 'line')
  ).sort((a, b) => b.w * b.h - a.w * a.h);

  const placed: ElementNode[] = [];
  const allCells: { x: number; y: number }[] = [];
  for (let r = 0; r < dims.rows; r++) {
    for (let c = 0; c < dims.cols; c++) {
      allCells.push({ x: c, y: r });
    }
  }

  for (const el of blocks) {
    const shuffledCells = seededShuffle(rng, allCells);
    let placedHere = false;
    for (const pos of shuffledCells) {
      const candidate = { x: pos.x, y: pos.y, w: el.w, h: el.h };
      if (isValidPlacement(candidate, dims, placed)) {
        placed.push({ ...el, x: pos.x, y: pos.y });
        placedHere = true;
        break;
      }
    }
    if (!placedHere) {
      const slot = findBestSlot(el.w, el.h, dims, placed, [[1, 1]]);
      if (slot) {
        placed.push({ ...el, x: slot.x, y: slot.y, w: slot.w, h: slot.h });
      }
    }
  }

  return [...placed, ...lines];
}

/**
 * Cycles to the next curated color palette smoothly.
 */
export function nextPalette(
  currentBg: string,
  currentPrimary: string
): ColorPalette {
  const idx = COLOR_PALETTES.findIndex(
    (p) =>
      p.backgroundColor.toLowerCase() === currentBg.toLowerCase() &&
      p.primaryColor.toLowerCase() === currentPrimary.toLowerCase()
  );
  return COLOR_PALETTES[(idx + 1) % COLOR_PALETTES.length];
}
