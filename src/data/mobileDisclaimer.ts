import type { GridState, GridVariant, TextureType } from '../types/state';
import { ASPECT_RATIOS } from '../types/state';

export const MOBILE_BREAKPOINT_PX = 900;
export const MOBILE_NOTICE_DISMISSED_KEY = 'microspec_mobile_notice_dismissed_v1';

export type MobileNoticeTheme = {
  id: string;
  name: string;
  backgroundColor: string;
  primaryColor: string;
  accentColor: string;
  gridVariant: GridVariant;
  texture: TextureType;
  textureIntensity: number;
  fontFamily: string;
};

export const MOBILE_NOTICE_THEMES: MobileNoticeTheme[] = [
  {
    id: 'field-advisory',
    name: 'Field Advisory',
    backgroundColor: '#F3F2EC',
    primaryColor: '#111111',
    accentColor: '#FF4D00',
    gridVariant: 'dots',
    texture: 'paper',
    textureIntensity: 55,
    fontFamily: "'42dot Sans', sans-serif",
  },
  {
    id: 'acid-volt',
    name: 'Acid Volt',
    backgroundColor: '#0B0B0D',
    primaryColor: '#F2F2EE',
    accentColor: '#D4FF00',
    gridVariant: 'crosses',
    texture: 'grain',
    textureIntensity: 60,
    fontFamily: "'42dot Sans', sans-serif",
  },
  {
    id: 'cobalt-spec',
    name: 'Cobalt Spec',
    backgroundColor: '#0F2B5B',
    primaryColor: '#F0F6FF',
    accentColor: '#63E6FF',
    gridVariant: 'double-lines',
    texture: 'stencil',
    textureIntensity: 42,
    fontFamily: "'IBM Plex Mono', monospace",
  },
  {
    id: 'phosphor-crt',
    name: 'Phosphor CRT',
    backgroundColor: '#050D08',
    primaryColor: '#3BFF8C',
    accentColor: '#C6FF6B',
    gridVariant: 'lines',
    texture: 'crt',
    textureIntensity: 72,
    fontFamily: "'IBM Plex Mono', monospace",
  },
];

// 8×8 pixel desktop monitor depicting MicroSpec's canvas + side inspector layout
const DESKTOP_MONITOR_PIXELS =
  '11111111' +
  '10000001' +
  '10110101' +
  '10110101' +
  '10000001' +
  '11111111' +
  '00011000' +
  '01111110';

export function getMobileDisclaimerProofSlug(
  viewportWidth: number,
  viewportHeight: number
): string {
  return `MICROSPEC ADVISORY // ${Math.round(viewportWidth)}×${Math.round(viewportHeight)}PX // DESKTOP RECOMMENDED`;
}

export function buildMobileDisclaimerState(
  viewportWidth: number,
  viewportHeight: number,
  themeIndex = 0
): GridState {
  const theme =
    MOBILE_NOTICE_THEMES[
      ((themeIndex % MOBILE_NOTICE_THEMES.length) + MOBILE_NOTICE_THEMES.length) %
        MOBILE_NOTICE_THEMES.length
    ];
  const aspectRatio =
    ASPECT_RATIOS.find((a) => a.id === '4:5') ?? ASPECT_RATIOS[1];

  const vw = Math.max(240, Math.round(viewportWidth));
  const vh = Math.max(240, Math.round(viewportHeight));
  const studioWidthPct = Math.max(
    12,
    Math.min(96, Math.round((vw / MOBILE_BREAKPOINT_PX) * 100))
  );

  return {
    gridDensity: 2,
    aspectRatio,
    gridSpacing: 10,
    cornerRadius: 4,
    strokeWidth: 1.75,
    lineThickness: 2,
    primaryColor: theme.primaryColor,
    accentColor: theme.accentColor,
    backgroundColor: theme.backgroundColor,
    fontFamily: theme.fontFamily,
    texture: theme.texture,
    textureIntensity: theme.textureIntensity,
    composite: 'none',
    gridVariant: theme.gridVariant,
    showCropMarks: true,
    elements: [
      // Header band (y = 0)
      {
        id: 'mob_adv_1',
        type: 'icon',
        content: 'Hazard',
        x: 0,
        y: 0,
        w: 1,
        h: 1,
        container: 'filled',
        tone: 'accent',
        seed: 901,
      },
      {
        id: 'mob_adv_2',
        type: 'text',
        content: 'ADVISORY',
        x: 1,
        y: 0,
        w: 3,
        h: 1,
        align: 'left',
        container: 'none',
        tone: 'primary',
        seed: 902,
        props: {
          fontOverride: "'Special Gothic Expanded One', sans-serif",
          uppercase: true,
        },
      },
      {
        id: 'mob_adv_3',
        type: 'serial',
        content: `${vw}×${vh}\nMOBILE`,
        x: 4,
        y: 0,
        w: 2,
        h: 1,
        align: 'center',
        container: 'filled',
        tone: 'primary',
        seed: 903,
      },
      {
        id: 'mob_adv_4',
        type: 'line',
        content: 'solid-down',
        x: 0,
        y: 1,
        w: 6,
        h: 0,
        tone: 'muted',
        seed: 904,
        props: { lineStyle: 'solid' },
      },

      // Hero band (y = 1..2)
      {
        id: 'mob_adv_5',
        type: 'pixel',
        content: 'DESKTOP',
        x: 0,
        y: 1,
        w: 2,
        h: 2,
        container: 'brackets',
        tone: 'primary',
        seed: 905,
        props: {
          pixelCols: 8,
          pixelRows: 8,
          pixels: DESKTOP_MONITOR_PIXELS,
        },
      },
      {
        id: 'mob_adv_6',
        type: 'text',
        content: 'BETTER ON\nDESKTOP',
        x: 2,
        y: 1,
        w: 4,
        h: 2,
        align: 'left',
        container: 'none',
        tone: 'primary',
        seed: 906,
        props: {
          fontOverride: "'Special Gothic Expanded One', sans-serif",
          uppercase: true,
        },
      },
      {
        id: 'mob_adv_7',
        type: 'line',
        content: 'solid-down',
        x: 0,
        y: 3,
        w: 6,
        h: 0,
        tone: 'muted',
        seed: 907,
        props: { lineStyle: 'solid' },
      },

      // Body band (y = 3..4)
      {
        id: 'mob_adv_8',
        type: 'text',
        content: 'Quick edits work here.\nDesktop unlocks the\nfull precision studio.',
        x: 0,
        y: 3,
        w: 4,
        h: 2,
        align: 'left',
        container: 'outline',
        tone: 'primary',
        seed: 908,
        props: {
          fontOverride: "'42dot Sans', sans-serif",
          fontWeight: 700,
          uppercase: false,
        },
      },
      {
        id: 'mob_adv_9',
        type: 'icon',
        content: 'DiagonalBars',
        x: 4,
        y: 3,
        w: 2,
        h: 1,
        container: 'none',
        tone: 'accent',
        seed: 909,
      },
      {
        id: 'mob_adv_10',
        type: 'icon',
        content: 'Maximize',
        x: 4,
        y: 4,
        w: 1,
        h: 1,
        container: 'filled',
        tone: 'primary',
        seed: 910,
      },
      {
        id: 'mob_adv_11',
        type: 'calibration',
        content: 'CROP',
        x: 5,
        y: 4,
        w: 1,
        h: 1,
        container: 'outline',
        tone: 'primary',
        seed: 911,
        props: { calMode: 'registration' },
      },
      {
        id: 'mob_adv_12',
        type: 'line',
        content: 'solid-down',
        x: 0,
        y: 5,
        w: 6,
        h: 0,
        tone: 'muted',
        seed: 912,
        props: { lineStyle: 'solid' },
      },

      // Live telemetry & print proof band (y = 5..7)
      {
        id: 'mob_adv_13',
        type: 'progress',
        content: 'STUDIO WIDTH',
        x: 0,
        y: 5,
        w: 4,
        h: 1,
        container: 'outline',
        tone: 'accent',
        seed: 913,
        props: { progress: studioWidthPct, progressStyle: 'segmented' },
      },
      {
        id: 'mob_adv_14',
        type: 'measurement',
        content: 'SCALE',
        x: 0,
        y: 6,
        w: 4,
        h: 1,
        container: 'none',
        tone: 'muted',
        seed: 914,
        props: { unit: 'PX', orientation: 'horizontal' },
      },
      {
        id: 'mob_adv_15',
        type: 'qrcode',
        content: 'https://microspec.dirk-lankamp.com',
        x: 4,
        y: 5,
        w: 2,
        h: 2,
        container: 'outline',
        tone: 'primary',
        seed: 915,
      },
      {
        id: 'mob_adv_16',
        type: 'barcode',
        content: 'DESKTOP-REC',
        x: 0,
        y: 7,
        w: 4,
        h: 1,
        container: 'none',
        tone: 'primary',
        seed: 916,
        props: { showLabel: true },
      },
      {
        id: 'mob_adv_17',
        type: 'calibration',
        content: 'CMYK',
        x: 4,
        y: 7,
        w: 2,
        h: 1,
        container: 'outline',
        tone: 'primary',
        seed: 917,
        props: { calMode: 'cmyk' },
      },
    ],
  };
}
