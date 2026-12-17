import type { CompositeType, GridState, TextureType } from '../types/state';
import { ASPECT_RATIOS, FONT_OPTIONS } from '../types/state';
import { PIXEL_PRESETS } from '../logic/prng';
import { TEXTURE_DEFS } from './textures';
import { COMPOSITE_DEFS } from './composites';

export type Preset = {
  id: string;
  name: string;
  description: string;
  state: GridState;
  isUser?: boolean;
};

const ar = (id: GridState['aspectRatio']['id']) =>
  ASPECT_RATIOS.find((a) => a.id === id) ?? ASPECT_RATIOS[0];

const font = (name: string) =>
  FONT_OPTIONS.find((f) => f.name === name)?.family ?? FONT_OPTIONS[0].family;

const pxPreset = (id: string) =>
  PIXEL_PRESETS.find((p) => p.id === id) ?? PIXEL_PRESETS[0];

export const PRESETS: Preset[] = [
  {
    id: 'microspec-default',
    name: 'MicroSpec Proof',
    description: 'Default 6×6 proof sheet with diagonal halftone, archive date, scale & QR.',
    state: {
      gridDensity: 2,
      aspectRatio: ar('1:1'),
      gridSpacing: 12,
      cornerRadius: 4,
      strokeWidth: 1.75,
      lineThickness: 2,
      primaryColor: '#111111',
      accentColor: '#FF4D00',
      backgroundColor: '#F3F2EC',
      fontFamily: font('42dot Sans'),
      texture: 'grain',
      textureIntensity: 60,
      composite: 'none',
      gridVariant: 'double-lines',
      showCropMarks: true,
      elements: [
        { id: 'def_1', type: 'text', content: 'MICROSPEC', x: 0, y: 0, w: 6, h: 1, align: 'left', container: 'none', tone: 'primary', seed: 1001, props: { fontOverride: font('Special Gothic Exp'), uppercase: true } },
        { id: 'def_2', type: 'line', content: 'solid-down', x: 0, y: 1, w: 6, h: 0, tone: 'muted', seed: 1002, props: { lineStyle: 'solid' } },
        { id: 'def_3', type: 'halftone', content: 'HALFTONE', x: 0, y: 1, w: 3, h: 3, container: 'filled', tone: 'primary', seed: 1003, props: { halftonePattern: 'diagonal', halftoneDensity: 11 } },
        { id: 'def_4', type: 'icon', content: 'HalfCircle', x: 3, y: 1, w: 2, h: 2, container: 'filled', tone: 'accent', seed: 1004 },
        { id: 'def_5', type: 'calibration', content: 'CROP', x: 5, y: 1, w: 1, h: 1, container: 'outline', tone: 'primary', seed: 1005, props: { calMode: 'registration' } },
        { id: 'def_6', type: 'qrcode', content: 'https://microspec.dirk-lankamp.com', x: 5, y: 2, w: 1, h: 1, container: 'none', tone: 'primary', seed: 1006 },
        { id: 'def_7', type: 'datum', content: 'DATUM', x: 3, y: 3, w: 2, h: 1, container: 'none', tone: 'primary', seed: 1007, props: { dateFormat: 'editorial', subtitle: 'ARCHIVE' } },
        { id: 'def_8', type: 'measurement', content: 'SCALE', x: 0, y: 4, w: 3, h: 1, container: 'none', tone: 'muted', seed: 1008, props: { unit: 'MM', orientation: 'horizontal' } },
        { id: 'def_9', type: 'line', content: 'solid-down', x: 0, y: 5, w: 6, h: 0, tone: 'muted', seed: 1009, props: { lineStyle: 'solid' } },
        { id: 'def_10', type: 'text', content: 'https://microspec.dirk-lankamp.com', x: 0, y: 5, w: 6, h: 1, align: 'center', container: 'filled', tone: 'primary', seed: 1010, props: { fontOverride: font('Special Gothic Exp'), uppercase: false } },
      ],
    },
  },
  {
    id: 'field-spec-01',
    name: 'Field Spec 01',
    description: 'Warm field paper, safety orange accent, crop proof marks.',
    state: {
      gridDensity: 2,
      aspectRatio: ar('1:1'),
      gridSpacing: 12,
      cornerRadius: 4,
      strokeWidth: 1.75,
      lineThickness: 2,
      primaryColor: '#111111',
      accentColor: '#FF4D00',
      backgroundColor: '#F3F2EC',
      fontFamily: font('42dot Sans'),
      texture: 'paper',
      textureIntensity: 50,
      gridVariant: 'dots',
      showCropMarks: true,
      elements: [
        { id: 'p1_1', type: 'text', content: 'MICROSPEC', x: 0, y: 0, w: 4, h: 1, align: 'left', container: 'none', tone: 'primary', seed: 101 },
        { id: 'p1_2', type: 'text', content: 'SPEC-04', x: 4, y: 0, w: 2, h: 1, align: 'center', container: 'filled', tone: 'accent', seed: 102 },
        { id: 'p1_3', type: 'line', content: 'solid-down', x: 0, y: 1, w: 6, h: 0, tone: 'muted', seed: 103 },
        { id: 'p1_4', type: 'icon', content: 'Crosshair', x: 0, y: 1, w: 2, h: 2, container: 'brackets', tone: 'primary', seed: 104 },
        { id: 'p1_5', type: 'datum', content: 'DATUM', x: 2, y: 1, w: 2, h: 1, container: 'outline', tone: 'primary', seed: 105, props: { dateFormat: 'eu-big', subtitle: 'ISSUED' } },
        { id: 'p1_6', type: 'serial', content: 'SN-8F2K-0491', x: 4, y: 1, w: 2, h: 1, align: 'right', container: 'none', tone: 'muted', seed: 106 },
        { id: 'p1_7', type: 'icon', content: 'ChevronStrip', x: 2, y: 2, w: 2, h: 1, container: 'none', tone: 'accent', seed: 107 },
        { id: 'p1_8', type: 'icon', content: 'Registration', x: 4, y: 2, w: 1, h: 1, container: 'outline', tone: 'primary', seed: 108 },
        { id: 'p1_9', type: 'calibration', content: 'MONO', x: 5, y: 2, w: 1, h: 1, container: 'outline', tone: 'primary', seed: 109, props: { calMode: 'mono' } },
        { id: 'p1_10', type: 'line', content: 'solid-down', x: 0, y: 3, w: 6, h: 0, tone: 'muted', seed: 110 },
        { id: 'p1_11', type: 'progress', content: 'SYSTEM LOAD', x: 0, y: 3, w: 3, h: 1, container: 'outline', tone: 'primary', seed: 111, props: { progress: 78, progressStyle: 'segmented' } },
        { id: 'p1_12', type: 'measurement', content: 'SCALE', x: 3, y: 3, w: 3, h: 1, container: 'none', tone: 'primary', seed: 112, props: { unit: 'MM', orientation: 'horizontal' } },
        { id: 'p1_13', type: 'geo', content: '35.6762° N / 139.6503° E', x: 0, y: 4, w: 2, h: 1, align: 'left', container: 'none', tone: 'muted', seed: 113 },
        { id: 'p1_14', type: 'waveform', content: 'OSC', x: 2, y: 4, w: 2, h: 1, container: 'outline', tone: 'primary', seed: 114, props: { waveStyle: 'bars' } },
        { id: 'p1_15', type: 'qrcode', content: 'https://microspec.dirk-lankamp.com/spec01', x: 4, y: 4, w: 2, h: 2, container: 'outline', tone: 'primary', seed: 115 },
        { id: 'p1_16', type: 'barcode', content: '4902778120', x: 0, y: 5, w: 4, h: 1, container: 'none', tone: 'primary', seed: 116, props: { showLabel: true } },
      ],
    },
  },
  {
    id: 'acid-editorial',
    name: 'Acid Editorial',
    description: 'Instrument Serif italic + Special Gothic with acid volt halftone.',
    state: {
      gridDensity: 2,
      aspectRatio: ar('4:5'),
      gridSpacing: 12,
      cornerRadius: 6,
      strokeWidth: 1.75,
      lineThickness: 2,
      primaryColor: '#F2F2EE',
      accentColor: '#D4FF00',
      backgroundColor: '#0B0B0D',
      fontFamily: font('IBM Plex Mono'),
      texture: 'grain',
      textureIntensity: 65,
      gridVariant: 'none',
      showCropMarks: false,
      elements: [
        { id: 'p2_1', type: 'text', content: 'Form & System', x: 0, y: 0, w: 6, h: 1, align: 'left', container: 'none', tone: 'primary', seed: 201, props: { fontOverride: font('Instrument Serif'), fontStyle: 'italic', uppercase: false } },
        { id: 'p2_2', type: 'line', content: 'solid-down', x: 0, y: 1, w: 6, h: 0, tone: 'muted', seed: 202 },
        { id: 'p2_3', type: 'halftone', content: 'HALFTONE', x: 0, y: 1, w: 3, h: 3, container: 'outline', tone: 'accent', seed: 203, props: { halftonePattern: 'wave', halftoneDensity: 8 } },
        { id: 'p2_4', type: 'icon', content: 'Aperture', x: 3, y: 1, w: 3, h: 2, container: 'filled', tone: 'accent', seed: 204 },
        { id: 'p2_5', type: 'datum', content: 'DATE', x: 3, y: 3, w: 3, h: 1, container: 'none', tone: 'primary', seed: 205, props: { dateFormat: 'editorial', subtitle: 'ARCHIVE' } },
        { id: 'p2_6', type: 'line', content: 'solid-down', x: 0, y: 4, w: 6, h: 0, tone: 'muted', seed: 206 },
        { id: 'p2_7', type: 'text', content: 'EDITION 26', x: 0, y: 4, w: 4, h: 1, align: 'left', container: 'none', tone: 'primary', seed: 207, props: { fontOverride: font('Special Gothic Exp'), uppercase: true } },
        { id: 'p2_8', type: 'text', content: 'NO. 04', x: 4, y: 4, w: 2, h: 1, align: 'center', container: 'pill', tone: 'accent', seed: 208 },
        { id: 'p2_9', type: 'radar', content: 'SCAN', x: 0, y: 5, w: 2, h: 2, container: 'brackets', tone: 'primary', seed: 209, props: { axes: 6 } },
        { id: 'p2_10', type: 'waveform', content: 'WAVE', x: 2, y: 5, w: 4, h: 1, container: 'outline', tone: 'primary', seed: 210, props: { waveStyle: 'sine' } },
        { id: 'p2_11', type: 'serial', content: 'LOT-408/XK9A', x: 2, y: 6, w: 2, h: 1, align: 'left', container: 'none', tone: 'muted', seed: 211 },
        { id: 'p2_12', type: 'calibration', content: 'CMYK', x: 4, y: 6, w: 2, h: 1, container: 'outline', tone: 'primary', seed: 212, props: { calMode: 'cmyk' } },
        { id: 'p2_13', type: 'measurement', content: 'SCALE', x: 0, y: 7, w: 4, h: 1, container: 'none', tone: 'muted', seed: 213, props: { unit: 'MM', orientation: 'horizontal' } },
        { id: 'p2_14', type: 'icon', content: 'SplitSphere', x: 4, y: 7, w: 2, h: 1, container: 'none', tone: 'accent', seed: 214 },
      ],
    },
  },
  {
    id: 'tokyo-transit',
    name: 'Tokyo Transit',
    description: 'High-contrast white cargo sticker with crimson accents & barcode.',
    state: {
      gridDensity: 2,
      aspectRatio: ar('4:5'),
      gridSpacing: 10,
      cornerRadius: 2,
      strokeWidth: 1.75,
      lineThickness: 2,
      primaryColor: '#0E0E10',
      accentColor: '#E62E2D',
      backgroundColor: '#FAFAFA',
      fontFamily: font('IBM Plex Mono'),
      texture: 'paper',
      textureIntensity: 45,
      gridVariant: 'crosses',
      showCropMarks: true,
      elements: [
        { id: 'p3_1', type: 'text', content: 'TYO — BER // 09', x: 0, y: 0, w: 5, h: 1, align: 'left', container: 'filled', tone: 'primary', seed: 301 },
        { id: 'p3_2', type: 'calibration', content: 'CMYK', x: 5, y: 0, w: 1, h: 1, container: 'outline', tone: 'primary', seed: 302, props: { calMode: 'cmyk' } },
        { id: 'p3_3', type: 'datum', content: 'DISPATCH', x: 0, y: 1, w: 3, h: 1, container: 'outline', tone: 'accent', seed: 303, props: { dateFormat: 'stamp', subtitle: 'DISPATCH' } },
        { id: 'p3_4', type: 'icon', content: 'Registration', x: 3, y: 1, w: 1, h: 1, container: 'none', tone: 'primary', seed: 304 },
        { id: 'p3_5', type: 'qrcode', content: 'TYO-BER-2026-09', x: 4, y: 1, w: 2, h: 2, container: 'outline', tone: 'primary', seed: 305 },
        { id: 'p3_6', type: 'geo', content: '35.6762° N / 139.6503° E', x: 0, y: 2, w: 4, h: 1, align: 'left', container: 'none', tone: 'primary', seed: 306 },
        { id: 'p3_7', type: 'line', content: 'solid-down', x: 0, y: 3, w: 6, h: 0, tone: 'muted', seed: 307 },
        { id: 'p3_8', type: 'icon', content: 'ArrowCluster', x: 0, y: 3, w: 2, h: 1, container: 'filled', tone: 'accent', seed: 308 },
        { id: 'p3_9', type: 'text', content: 'PRIORITY', x: 2, y: 3, w: 4, h: 1, align: 'right', container: 'none', tone: 'primary', seed: 309 },
        { id: 'p3_10', type: 'icon', content: 'Box', x: 0, y: 4, w: 2, h: 2, container: 'brackets', tone: 'primary', seed: 310 },
        { id: 'p3_11', type: 'serial', content: 'SN-TYO9-4420', x: 2, y: 4, w: 4, h: 1, align: 'center', container: 'outline', tone: 'primary', seed: 311 },
        { id: 'p3_12', type: 'progress', content: 'TRANSIT', x: 2, y: 5, w: 4, h: 1, container: 'none', tone: 'accent', seed: 312, props: { progress: 92, progressStyle: 'solid' } },
        { id: 'p3_13', type: 'line', content: 'solid-down', x: 0, y: 6, w: 6, h: 0, tone: 'muted', seed: 313, props: { lineStyle: 'dashed' } },
        { id: 'p3_14', type: 'barcode', content: '8901425008', x: 0, y: 6, w: 4, h: 2, container: 'outline', tone: 'primary', seed: 314, props: { showLabel: true } },
        { id: 'p3_15', type: 'icon', content: 'ChevronStrip', x: 4, y: 6, w: 2, h: 1, container: 'none', tone: 'accent', seed: 315 },
        { id: 'p3_16', type: 'text', content: 'FRAGILE', x: 4, y: 7, w: 2, h: 1, align: 'center', container: 'pill', tone: 'primary', seed: 316 },
      ],
    },
  },
  {
    id: 'signal-telemetry',
    name: 'Signal Telemetry',
    description: 'Wide 2:1 instrument panel with radar, waveform, and live coordinates.',
    state: {
      gridDensity: 2,
      aspectRatio: ar('2:1'),
      gridSpacing: 12,
      cornerRadius: 4,
      strokeWidth: 1.5,
      lineThickness: 1.75,
      primaryColor: '#E8F4F8',
      accentColor: '#38E8FF',
      backgroundColor: '#0A0F14',
      fontFamily: font('JetBrains Mono'),
      texture: 'grain',
      textureIntensity: 35,
      gridVariant: 'dots',
      showCropMarks: false,
      elements: [
        { id: 'p4_1', type: 'radar', content: 'SCAN', x: 0, y: 0, w: 2, h: 2, container: 'brackets', tone: 'accent', seed: 401, props: { axes: 8 } },
        { id: 'p4_2', type: 'text', content: 'TELEMETRY HUD', x: 2, y: 0, w: 3, h: 1, align: 'left', container: 'none', tone: 'primary', seed: 402 },
        { id: 'p4_3', type: 'waveform', content: 'OSC', x: 5, y: 0, w: 3, h: 1, container: 'outline', tone: 'accent', seed: 403, props: { waveStyle: 'bars' } },
        { id: 'p4_4', type: 'progress', content: 'UPLINK', x: 2, y: 1, w: 3, h: 1, container: 'none', tone: 'primary', seed: 404, props: { progress: 74, progressStyle: 'segmented' } },
        { id: 'p4_5', type: 'serial', content: '0x4A9F-C021', x: 5, y: 1, w: 3, h: 1, align: 'center', container: 'pill', tone: 'primary', seed: 405 },
        { id: 'p4_6', type: 'line', content: 'solid-down', x: 0, y: 2, w: 8, h: 0, tone: 'muted', seed: 406 },
        { id: 'p4_7', type: 'measurement', content: 'SCALE', x: 0, y: 2, w: 3, h: 1, container: 'none', tone: 'primary', seed: 407, props: { unit: 'PX', orientation: 'horizontal' } },
        { id: 'p4_8', type: 'geo', content: '52.5200° N / 13.4050° E', x: 3, y: 2, w: 3, h: 1, align: 'center', container: 'outline', tone: 'muted', seed: 408 },
        { id: 'p4_9', type: 'qrcode', content: 'SIGNAL:OK', x: 6, y: 2, w: 2, h: 2, container: 'outline', tone: 'accent', seed: 409 },
        { id: 'p4_10', type: 'icon', content: 'SplitSphere', x: 0, y: 3, w: 2, h: 1, container: 'none', tone: 'accent', seed: 410 },
        { id: 'p4_11', type: 'barcode', content: '7391042811', x: 2, y: 3, w: 4, h: 1, container: 'none', tone: 'primary', seed: 411, props: { showLabel: true } },
      ],
    },
  },
  {
    id: 'atelier-script',
    name: 'Atelier Script',
    description: 'Warm sand paper pairing Pinyon Script with crisp 42dot Sans.',
    state: {
      gridDensity: 2,
      aspectRatio: ar('1:1'),
      gridSpacing: 14,
      cornerRadius: 8,
      strokeWidth: 1.75,
      lineThickness: 1.75,
      primaryColor: '#1B1917',
      accentColor: '#2552E8',
      backgroundColor: '#EBE5DB',
      fontFamily: font('42dot Sans'),
      texture: 'paper',
      textureIntensity: 45,
      gridVariant: 'none',
      showCropMarks: true,
      elements: [
        { id: 'p5_1', type: 'text', content: 'Atelier Proof', x: 0, y: 0, w: 6, h: 1, align: 'center', container: 'none', tone: 'primary', seed: 501, props: { fontOverride: font('Pinyon Script'), uppercase: false } },
        { id: 'p5_2', type: 'line', content: 'solid-down', x: 0, y: 1, w: 6, h: 0, tone: 'muted', seed: 502 },
        { id: 'p5_3', type: 'icon', content: 'Orbit', x: 0, y: 1, w: 2, h: 2, container: 'brackets', tone: 'accent', seed: 503 },
        { id: 'p5_4', type: 'datum', content: 'DATE', x: 2, y: 1, w: 4, h: 1, container: 'none', tone: 'primary', seed: 504, props: { dateFormat: 'editorial', subtitle: 'STUDIO ARCHIVE' } },
        { id: 'p5_5', type: 'text', content: 'NO. 08', x: 2, y: 2, w: 2, h: 1, align: 'center', container: 'filled', tone: 'accent', seed: 505 },
        { id: 'p5_6', type: 'calibration', content: 'REG', x: 4, y: 2, w: 2, h: 1, container: 'none', tone: 'primary', seed: 506, props: { calMode: 'registration' } },
        { id: 'p5_7', type: 'halftone', content: 'DOTS', x: 0, y: 3, w: 3, h: 2, container: 'outline', tone: 'primary', seed: 507, props: { halftonePattern: 'radial', halftoneDensity: 7 } },
        { id: 'p5_8', type: 'text', content: 'OBJECT STUDY', x: 3, y: 3, w: 3, h: 1, align: 'right', container: 'none', tone: 'primary', seed: 508 },
        { id: 'p5_9', type: 'icon', content: 'TripleArrows', x: 3, y: 4, w: 3, h: 1, container: 'none', tone: 'accent', seed: 509 },
        { id: 'p5_10', type: 'serial', content: 'LOT-024/ATEL', x: 0, y: 5, w: 3, h: 1, align: 'left', container: 'none', tone: 'muted', seed: 510 },
        { id: 'p5_11', type: 'measurement', content: 'SCALE', x: 3, y: 5, w: 3, h: 1, container: 'none', tone: 'primary', seed: 511, props: { unit: 'CM', orientation: 'horizontal' } },
      ],
    },
  },
  {
    id: 'monolith-bento',
    name: 'Monolith Bento',
    description: 'High-density monochrome modular tiles with custom 8×8 pixel mark.',
    state: {
      gridDensity: 2,
      aspectRatio: ar('1:1'),
      gridSpacing: 10,
      cornerRadius: 6,
      strokeWidth: 1.75,
      lineThickness: 2,
      primaryColor: '#EAEAE6',
      accentColor: '#FFFFFF',
      backgroundColor: '#09090B',
      fontFamily: font('Special Gothic Exp'),
      texture: 'aluminum',
      textureIntensity: 40,
      gridVariant: 'lines',
      showCropMarks: false,
      elements: [
        { id: 'p6_1', type: 'text', content: 'MONOLITH', x: 0, y: 0, w: 4, h: 1, align: 'left', container: 'filled', tone: 'primary', seed: 601 },
        { id: 'p6_2', type: 'pixel', content: 'SPARK', x: 4, y: 0, w: 2, h: 2, container: 'outline', tone: 'accent', seed: 602, props: { pixelCols: 8, pixelRows: 8, pixels: pxPreset('spark').pixels } },
        { id: 'p6_3', type: 'icon', content: 'SwissCross', x: 0, y: 1, w: 2, h: 2, container: 'outline', tone: 'primary', seed: 603 },
        { id: 'p6_4', type: 'calibration', content: 'HATCH', x: 2, y: 1, w: 2, h: 1, container: 'outline', tone: 'primary', seed: 604, props: { calMode: 'hatch' } },
        { id: 'p6_5', type: 'waveform', content: 'STEPS', x: 2, y: 2, w: 2, h: 1, container: 'filled', tone: 'accent', seed: 605, props: { waveStyle: 'steps' } },
        { id: 'p6_6', type: 'serial', content: 'SN-0001-MONO', x: 4, y: 2, w: 2, h: 1, align: 'center', container: 'outline', tone: 'primary', seed: 606 },
        { id: 'p6_7', type: 'icon', content: 'GridMatrix', x: 0, y: 3, w: 2, h: 1, container: 'outline', tone: 'primary', seed: 607 },
        { id: 'p6_8', type: 'halftone', content: 'NOISE', x: 2, y: 3, w: 2, h: 2, container: 'outline', tone: 'primary', seed: 608, props: { halftonePattern: 'noise', halftoneDensity: 6 } },
        { id: 'p6_9', type: 'progress', content: 'CORE', x: 4, y: 3, w: 2, h: 1, container: 'pill', tone: 'primary', seed: 609, props: { progress: 74, progressStyle: 'rail' } },
        { id: 'p6_10', type: 'icon', content: 'Concentric', x: 0, y: 4, w: 2, h: 1, container: 'brackets', tone: 'primary', seed: 610 },
        { id: 'p6_11', type: 'qrcode', content: 'MONOLITH-CORE', x: 4, y: 4, w: 2, h: 2, container: 'filled', tone: 'primary', seed: 611 },
        { id: 'p6_12', type: 'barcode', content: '1010101010', x: 0, y: 5, w: 4, h: 1, container: 'outline', tone: 'primary', seed: 612, props: { showLabel: false } },
      ],
    },
  },
  {
    id: 'cobalt-blueprint',
    name: 'Cobalt Blueprint',
    description: 'Architectural 5:4 schematic plate with double-line grid & crop marks.',
    state: {
      gridDensity: 2,
      aspectRatio: ar('5:4'),
      gridSpacing: 10,
      cornerRadius: 2,
      strokeWidth: 1.5,
      lineThickness: 1.75,
      primaryColor: '#F0F6FF',
      accentColor: '#63E6FF',
      backgroundColor: '#0F2B5B',
      fontFamily: font('IBM Plex Mono'),
      texture: 'stencil',
      textureIntensity: 38,
      gridVariant: 'double-lines',
      showCropMarks: true,
      elements: [
        { id: 'p7_1', type: 'text', content: 'STRUCTURAL REV.04', x: 0, y: 0, w: 5, h: 1, align: 'left', container: 'none', tone: 'primary', seed: 701 },
        { id: 'p7_2', type: 'datum', content: 'DATE', x: 5, y: 0, w: 3, h: 1, container: 'outline', tone: 'accent', seed: 702, props: { dateFormat: 'iso', subtitle: 'BLUEPRINT' } },
        { id: 'p7_3', type: 'line', content: 'solid-down', x: 0, y: 1, w: 8, h: 0, tone: 'muted', seed: 703 },
        { id: 'p7_4', type: 'radar', content: 'AXIS', x: 0, y: 1, w: 3, h: 3, container: 'brackets', tone: 'accent', seed: 704, props: { axes: 8 } },
        { id: 'p7_5', type: 'icon', content: 'Box', x: 3, y: 1, w: 3, h: 2, container: 'outline', tone: 'primary', seed: 705 },
        { id: 'p7_6', type: 'icon', content: 'Registration', x: 6, y: 1, w: 2, h: 1, container: 'none', tone: 'accent', seed: 706 },
        { id: 'p7_7', type: 'serial', content: 'SN-BLU8-2044', x: 6, y: 2, w: 2, h: 1, align: 'center', container: 'none', tone: 'primary', seed: 707 },
        { id: 'p7_8', type: 'measurement', content: 'MM', x: 3, y: 3, w: 5, h: 1, container: 'none', tone: 'primary', seed: 708, props: { unit: 'MM', orientation: 'horizontal' } },
        { id: 'p7_9', type: 'waveform', content: 'WAVE', x: 0, y: 4, w: 4, h: 1, container: 'outline', tone: 'accent', seed: 709, props: { waveStyle: 'sine' } },
        { id: 'p7_10', type: 'icon', content: 'InterlockRings', x: 4, y: 4, w: 2, h: 1, container: 'none', tone: 'primary', seed: 710 },
        { id: 'p7_11', type: 'qrcode', content: 'BLUEPRINT-04', x: 6, y: 4, w: 2, h: 2, container: 'outline', tone: 'primary', seed: 711 },
        { id: 'p7_12', type: 'progress', content: 'TOLERANCE', x: 0, y: 5, w: 3, h: 1, container: 'outline', tone: 'primary', seed: 712, props: { progress: 60, progressStyle: 'segmented' } },
        { id: 'p7_13', type: 'geo', content: '47.3769° N / 8.5417° E', x: 3, y: 5, w: 3, h: 1, align: 'left', container: 'none', tone: 'muted', seed: 713 },
      ],
    },
  },
  {
    id: 'phosphor-crt',
    name: 'Phosphor CRT',
    description: 'Retro terminal phosphor green with CRT scanlines & pixel sprite.',
    state: {
      gridDensity: 2,
      aspectRatio: ar('1:1'),
      gridSpacing: 12,
      cornerRadius: 4,
      strokeWidth: 1.75,
      lineThickness: 2,
      primaryColor: '#3BFF8C',
      accentColor: '#C6FF6B',
      backgroundColor: '#050D08',
      fontFamily: font('Silkscreen'),
      texture: 'crt',
      textureIntensity: 75,
      gridVariant: 'lines',
      showCropMarks: false,
      elements: [
        { id: 'p8_1', type: 'text', content: 'SYS://NODE', x: 0, y: 0, w: 4, h: 1, align: 'left', container: 'none', tone: 'primary', seed: 801 },
        { id: 'p8_2', type: 'text', content: 'ONLINE', x: 4, y: 0, w: 2, h: 1, align: 'center', container: 'filled', tone: 'accent', seed: 802 },
        { id: 'p8_3', type: 'line', content: 'solid-down', x: 0, y: 1, w: 6, h: 0, tone: 'muted', seed: 803, props: { lineStyle: 'dashed' } },
        { id: 'p8_4', type: 'pixel', content: 'INVADER', x: 0, y: 1, w: 2, h: 2, container: 'brackets', tone: 'accent', seed: 804, props: { pixelCols: 8, pixelRows: 8, pixels: pxPreset('invader').pixels } },
        { id: 'p8_5', type: 'waveform', content: 'PULSE', x: 2, y: 1, w: 4, h: 1, container: 'outline', tone: 'primary', seed: 805, props: { waveStyle: 'pulse' } },
        { id: 'p8_6', type: 'progress', content: 'MEMORY', x: 2, y: 2, w: 4, h: 1, container: 'outline', tone: 'accent', seed: 806, props: { progress: 84, progressStyle: 'segmented' } },
        { id: 'p8_7', type: 'serial', content: '0xFF00-8C3B', x: 0, y: 3, w: 3, h: 1, align: 'left', container: 'none', tone: 'primary', seed: 807 },
        { id: 'p8_8', type: 'datum', content: 'UPTIME', x: 3, y: 3, w: 3, h: 1, container: 'outline', tone: 'primary', seed: 808, props: { dateFormat: 'week', subtitle: 'UPTIME' } },
        { id: 'p8_9', type: 'radar', content: 'SONAR', x: 0, y: 4, w: 2, h: 2, container: 'outline', tone: 'accent', seed: 809, props: { axes: 6 } },
        { id: 'p8_10', type: 'geo', content: '37.5665° N / 126.9780° E', x: 2, y: 4, w: 4, h: 1, align: 'left', container: 'none', tone: 'muted', seed: 810 },
        { id: 'p8_11', type: 'measurement', content: 'PX', x: 2, y: 5, w: 4, h: 1, container: 'none', tone: 'primary', seed: 811, props: { unit: 'PX', orientation: 'horizontal' } },
      ],
    },
  },
];

// ─── User Presets Persistence ──────────────────────────────────

const USER_PRESETS_KEY = 'microspec_user_presets_v1';

export function loadUserPresets(): Preset[] {
  try {
    const raw = localStorage.getItem(USER_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((p: Preset) => {
      const tex = p?.state?.texture;
      const safeTexture: TextureType =
        tex && tex in TEXTURE_DEFS ? tex : 'none';
      const comp = p?.state?.composite;
      const safeComposite: CompositeType =
        comp && comp !== 'none' && comp in COMPOSITE_DEFS ? comp : 'none';
      return p?.state
        ? { ...p, state: { ...p.state, texture: safeTexture, composite: safeComposite } }
        : p;
    });
  } catch {
    return [];
  }
}

export function saveUserPreset(preset: Preset): Preset[] {
  const existing = loadUserPresets();
  const next = [{ ...preset, isUser: true }, ...existing];
  try {
    localStorage.setItem(USER_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function deleteUserPreset(id: string): Preset[] {
  const next = loadUserPresets().filter((p) => p.id !== id);
  try {
    localStorage.setItem(USER_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}
