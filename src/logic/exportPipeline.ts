import type { GridState } from '../types/state';
import { getCanvasDimensions } from './gridEngine';
import { TEXTURE_DEFS } from '../data/textures';
import type { CompositeDef } from '../data/composites';
import {
  extendQuadBottom,
  fitAspectInPlaneQuad,
  scaleQuad,
  warpCanvasPerspective,
} from './perspectiveMath';
import {
  applyGraffitiStencilEffects,
  computeStencilSeed,
} from './stencilProcessor';

// ─── Font Embedding Helpers ────────────────────────────────────

const GOOGLE_FONT_SPECS: Record<string, string> = {
  '42dot Sans': '42dot+Sans:wght@300;400;700;800',
  'IBM Plex Mono': 'IBM+Plex+Mono:wght@200;300;400;700',
  'Special Gothic Expanded One': 'Special+Gothic+Expanded+One',
  'Instrument Serif': 'Instrument+Serif:ital@0;1',
  'Pinyon Script': 'Pinyon+Script',
  'Space Grotesk': 'Space+Grotesk:wght@400;700',
  Inter: 'Inter:wght@400;600;700',
  'JetBrains Mono': 'JetBrains+Mono:wght@400;700',
  Silkscreen: 'Silkscreen:wght@400;700',
};

const fontCssCache = new Map<string, Promise<string>>();
const fontBinaryCache = new Map<string, Promise<string | null>>();

function extractKnownFamilies(
  rawFontList: string | null | undefined,
  target: Set<string>
): void {
  if (!rawFontList) return;
  for (const part of rawFontList.split(',')) {
    const cleaned = part.trim().replace(/^['"]|['"]$/g, '');
    if (cleaned && cleaned in GOOGLE_FONT_SPECS) {
      target.add(cleaned);
    }
  }
}

function collectUsedFontFamilies(
  svgElement: SVGSVGElement,
  extraFamilies: string[] = []
): string[] {
  const families = new Set<string>();
  for (const fam of extraFamilies) {
    extractKnownFamilies(fam, families);
  }

  extractKnownFamilies(svgElement.getAttribute('font-family'), families);
  extractKnownFamilies(svgElement.style.fontFamily, families);

  svgElement.querySelectorAll('[font-family], [style]').forEach((node) => {
    extractKnownFamilies(node.getAttribute('font-family'), families);
    const el = node as SVGElement;
    if (el.style?.fontFamily) {
      extractKnownFamilies(el.style.fontFamily, families);
    }
  });

  return Array.from(families);
}

function collectCodePoints(svgElement: SVGSVGElement): Set<number> {
  const cps = new Set<number>();
  // Always include basic printable ASCII so SVG exports remain editable for Latin text
  for (let cp = 0x20; cp <= 0x7e; cp++) {
    cps.add(cp);
  }
  const text = svgElement.textContent ?? '';
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (cp !== undefined) cps.add(cp);
  }
  return cps;
}

function parseUnicodeRangeToken(token: string): [number, number] | null {
  const trimmed = token.trim().replace(/^U\+/i, '');
  if (!trimmed) return null;

  if (trimmed.includes('-')) {
    const [startHex, endHex] = trimmed.split('-');
    const start = Number.parseInt(startHex, 16);
    const end = Number.parseInt(endHex, 16);
    if (Number.isNaN(start) || Number.isNaN(end)) return null;
    return [start, end];
  }

  if (trimmed.includes('?')) {
    const start = Number.parseInt(trimmed.replace(/\?/g, '0'), 16);
    const end = Number.parseInt(trimmed.replace(/\?/g, 'F'), 16);
    if (Number.isNaN(start) || Number.isNaN(end)) return null;
    return [start, end];
  }

  const single = Number.parseInt(trimmed, 16);
  if (Number.isNaN(single)) return null;
  return [single, single];
}

function blockMatchesCodePoints(block: string, codePoints: Set<number>): boolean {
  const match = block.match(/unicode-range\s*:\s*([^;]+);/i);
  if (!match) return true;

  const ranges: Array<[number, number]> = [];
  for (const token of match[1].split(',')) {
    const parsed = parseUnicodeRangeToken(token);
    if (parsed) ranges.push(parsed);
  }
  if (ranges.length === 0) return true;

  for (const cp of codePoints) {
    for (const [start, end] of ranges) {
      if (cp >= start && cp <= end) return true;
    }
  }
  return false;
}

function fetchGoogleFontCss(family: string): Promise<string> {
  const cached = fontCssCache.get(family);
  if (cached) return cached;

  const spec = GOOGLE_FONT_SPECS[family];
  const promise = (async () => {
    const res = await fetch(
      `https://fonts.googleapis.com/css2?family=${spec}&display=block`
    );
    if (!res.ok) {
      throw new Error(`Font CSS request failed (${res.status}) for ${family}`);
    }
    return res.text();
  })().catch(() => {
    fontCssCache.delete(family);
    return '';
  });

  fontCssCache.set(family, promise);
  return promise;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode font data URL'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader failed'));
    reader.readAsDataURL(blob);
  });
}

function fetchFontDataUri(url: string): Promise<string | null> {
  const cached = fontBinaryCache.get(url);
  if (cached) return cached;

  const promise = (async () => {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Font file request failed (${res.status})`);
    }
    const blob = await res.blob();
    return blobToDataUrl(blob);
  })().catch(() => {
    fontBinaryCache.delete(url);
    return null;
  });

  fontBinaryCache.set(url, promise);
  return promise;
}

async function buildEmbeddedFontCss(
  svgElement: SVGSVGElement,
  extraFamilies: string[] = []
): Promise<string> {
  const families = collectUsedFontFamilies(svgElement, extraFamilies);
  if (families.length === 0) return '';

  const codePoints = collectCodePoints(svgElement);
  const cssTexts = await Promise.all(families.map(fetchGoogleFontCss));

  const resolvedBlocks: string[] = [];

  await Promise.all(
    cssTexts.map(async (css) => {
      if (!css) return;
      const blocks = css.match(/@font-face\s*\{[^}]*\}/g) ?? [];
      const matchingBlocks = blocks.filter((b) =>
        blockMatchesCodePoints(b, codePoints)
      );

      await Promise.all(
        matchingBlocks.map(async (block) => {
          const urlMatches = [...block.matchAll(/url\((['"]?)(https:[^)'"]+)\1\)/g)];
          if (urlMatches.length === 0) return;

          let inlined = block.replace(/font-display\s*:\s*[^;]+;/gi, 'font-display: block;');
          let replacedAny = false;

          for (const match of urlMatches) {
            const fullMatch = match[0];
            const remoteUrl = match[2];
            const dataUri = await fetchFontDataUri(remoteUrl);
            if (dataUri) {
              inlined = inlined.replace(fullMatch, `url(${dataUri})`);
              replacedAny = true;
            }
          }

          if (replacedAny) {
            resolvedBlocks.push(inlined);
          }
        })
      );
    })
  );

  return resolvedBlocks.join('\n');
}

// ─── SVG Export ────────────────────────────────────────────────

export function exportSvgString(
  svgElement: SVGSVGElement,
  includeBackground: boolean = true,
  dimensions?: { width: number; height: number },
  embeddedFontCss?: string
): string {
  const clone = svgElement.cloneNode(true) as SVGSVGElement;

  clone.querySelectorAll('[data-export-ignore]').forEach((el) => el.remove());

  if (!includeBackground) {
    clone.querySelectorAll('[data-export-bg]').forEach((el) => el.remove());
  }

  if (embeddedFontCss) {
    const svgNs = 'http://www.w3.org/2000/svg';
    let defs = clone.querySelector('defs');
    if (!defs) {
      defs = document.createElementNS(svgNs, 'defs');
      clone.insertBefore(defs, clone.firstChild);
    }
    const styleEl = document.createElementNS(svgNs, 'style');
    styleEl.setAttribute('type', 'text/css');
    styleEl.textContent = embeddedFontCss;
    defs.insertBefore(styleEl, defs.firstChild);
  }

  if (dimensions) {
    clone.setAttribute('width', String(Math.round(dimensions.width)));
    clone.setAttribute('height', String(Math.round(dimensions.height)));
    clone.removeAttribute('style');
  }

  const serializer = new XMLSerializer();
  let svgString = serializer.serializeToString(clone);

  if (!svgString.startsWith('<?xml')) {
    svgString = '<?xml version="1.0" encoding="UTF-8"?>\n' + svgString;
  }

  return svgString;
}

export async function exportSvgStringWithFonts(
  svgElement: SVGSVGElement,
  state: GridState,
  includeBackground: boolean = true,
  dimensions?: { width: number; height: number }
): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const embeddedCss = await buildEmbeddedFontCss(svgElement, [state.fontFamily]);
  return exportSvgString(svgElement, includeBackground, dimensions, embeddedCss);
}

export async function downloadSvg(
  svgElement: SVGSVGElement,
  state: GridState
): Promise<void> {
  const dims = getCanvasDimensions(state);
  const svgString = await exportSvgStringWithFonts(svgElement, state, true, dims);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  downloadBlob(blob, `microspec-${Date.now()}.svg`);
}

// ─── Raster Export (PNG / JPG) ─────────────────────────────────

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number
): void {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const targetRatio = targetW / targetH;
  let drawW = targetW;
  let drawH = targetH;
  let dx = 0;
  let dy = 0;

  if (imgRatio > targetRatio) {
    drawW = targetH * imgRatio;
    dx = (targetW - drawW) / 2;
  } else {
    drawH = targetW / imgRatio;
    dy = (targetH - drawH) / 2;
  }

  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function drawCrtFinish(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  intensityRatio: number
): void {
  ctx.save();
  // Scanlines
  const lineStep = Math.max(4, Math.round(height / 240));
  ctx.fillStyle = `rgba(0, 0, 0, ${(0.34 * intensityRatio).toFixed(3)})`;
  for (let y = 0; y < height; y += lineStep * 2) {
    ctx.fillRect(0, y, width, lineStep);
  }

  // Soft vignette
  const grad = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.25,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.72
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(1, `rgba(0, 0, 0, ${(0.58 * intensityRatio).toFixed(3)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

export async function exportImage(
  svgElement: SVGSVGElement,
  state: GridState,
  format: 'png' | 'jpg',
  scale: number = 3,
  includeBackground: boolean = true
): Promise<void> {
  const dims = getCanvasDimensions(state);
  const width = Math.round(dims.width * scale);
  const height = Math.round(dims.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (includeBackground) {
    ctx.fillStyle = state.backgroundColor;
    ctx.fillRect(0, 0, width, height);
  }

  const svgString = await exportSvgStringWithFonts(svgElement, state, includeBackground, {
    width,
    height,
  });
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const svgImg = await loadImage(url);
    ctx.drawImage(svgImg, 0, 0, width, height);
  } finally {
    URL.revokeObjectURL(url);
  }

  // Composite active surface texture when background is included
  if (includeBackground && state.texture !== 'none' && state.textureIntensity > 0) {
    const intensityRatio = Math.max(0, Math.min(1, state.textureIntensity / 100));
    const texDef = TEXTURE_DEFS[state.texture];

    if (state.texture === 'crt') {
      drawCrtFinish(ctx, width, height, intensityRatio);
    } else if (texDef?.url) {
      try {
        const texImg = await loadImage(texDef.url);
        ctx.save();
        ctx.globalCompositeOperation = texDef.blendMode;
        ctx.globalAlpha = texDef.baseOpacity * intensityRatio;
        drawCoverImage(ctx, texImg, width, height);
        ctx.restore();
      } catch {
        // Skip texture compositing cleanly if texture fails to load
      }
    }
  }

  await new Promise<void>((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const ext = format === 'png' ? 'png' : 'jpg';
          const suffix = includeBackground ? '' : '-transparent';
          downloadBlob(blob, `microspec-${Date.now()}${suffix}.${ext}`);
        }
        resolve();
      },
      format === 'png' ? 'image/png' : 'image/jpeg',
      0.95
    );
  });
}

// ─── Composite Raster Export (PNG / JPG) ───────────────────────

function desaturateCanvas(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const lum = Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
    d[i] = lum;
    d[i + 1] = lum;
    d[i + 2] = lum;
  }
  ctx.putImageData(img, 0, 0);
}

function createCssAngleGradient(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  angleDeg: number
): CanvasGradient {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const halfLen = (Math.abs(width * dx) + Math.abs(height * dy)) / 2;
  const cx = width / 2;
  const cy = height / 2;
  return ctx.createLinearGradient(
    cx - dx * halfLen,
    cy - dy * halfLen,
    cx + dx * halfLen,
    cy + dy * halfLen
  );
}

function buildCanvasFilterString(
  blurPx: number,
  unitScale: number,
  ink: CompositeDef['ink']
): string {
  const parts: string[] = [];
  if (blurPx > 0) {
    parts.push(`blur(${(blurPx * unitScale).toFixed(2)}px)`);
  }
  if (
    ink.shadowBlur > 0 ||
    ink.shadowOffset[0] !== 0 ||
    ink.shadowOffset[1] !== 0
  ) {
    parts.push(
      `drop-shadow(${(ink.shadowOffset[0] * unitScale).toFixed(2)}px ${(ink.shadowOffset[1] * unitScale).toFixed(2)}px ${(ink.shadowBlur * unitScale).toFixed(2)}px ${ink.shadowColor})`
    );
  }
  if (ink.chromaticPx && ink.chromaticPx > 0) {
    const cx = (ink.chromaticPx * unitScale).toFixed(2);
    const cy = (ink.chromaticPx * 0.2 * unitScale).toFixed(2);
    const cb = (ink.chromaticPx * 0.75 * unitScale).toFixed(2);
    parts.push(
      `drop-shadow(${cx}px ${cy}px ${cb}px rgba(215, 72, 20, 0.34))`,
      `drop-shadow(-${cx}px -${cy}px ${cb}px rgba(26, 160, 170, 0.26))`
    );
  }
  if (ink.sprayOversprayPx && ink.sprayOversprayPx > 0) {
    const tight = (ink.sprayOversprayPx * unitScale).toFixed(2);
    const outer = (ink.sprayOversprayPx * 2.1 * unitScale).toFixed(2);
    const dy = (0.4 * unitScale).toFixed(2);
    parts.push(
      `drop-shadow(0 0 ${tight}px rgba(20, 21, 23, 0.42))`,
      `drop-shadow(0 ${dy}px ${outer}px rgba(20, 21, 23, 0.18))`
    );
  }
  return parts.join(' ');
}

function renderDofLayer(
  warpedCanvas: HTMLCanvasElement,
  width: number,
  height: number,
  filterStr: string,
  angleDeg: number,
  stops: Array<[number, number]>
): HTMLCanvasElement {
  const layer = document.createElement('canvas');
  layer.width = width;
  layer.height = height;
  const lCtx = layer.getContext('2d');
  if (!lCtx) return layer;

  lCtx.save();
  if (filterStr && 'filter' in lCtx) {
    lCtx.filter = filterStr;
  }
  lCtx.drawImage(warpedCanvas, 0, 0);
  lCtx.restore();

  lCtx.save();
  lCtx.globalCompositeOperation = 'destination-in';
  const grad = createCssAngleGradient(lCtx, width, height, angleDeg);
  for (const [offset, alpha] of stops) {
    grad.addColorStop(offset, `rgba(0, 0, 0, ${alpha})`);
  }
  lCtx.fillStyle = grad;
  lCtx.fillRect(0, 0, width, height);
  lCtx.restore();

  return layer;
}

export async function exportCompositeImage(
  compositeSvgElement: SVGSVGElement,
  graphicState: GridState,
  compositeDef: CompositeDef,
  format: 'png' | 'jpg'
): Promise<void> {
  const { width: outW, height: outH } = compositeDef.exportSize;
  const dims = getCanvasDimensions(graphicState);

  // 1. Rasterize the adapted micrographic SVG at high resolution with transparent bg
  const maxArtSide = 1400;
  const artScale = maxArtSide / Math.max(dims.width, dims.height);
  const artW = Math.max(1, Math.round(dims.width * artScale));
  const artH = Math.max(1, Math.round(dims.height * artScale));
  const dripOverflow = compositeDef.stencilEffects ? 0.14 : 0;
  const extraBottom = Math.round(artH * dripOverflow);

  const svgString = await exportSvgStringWithFonts(
    compositeSvgElement,
    graphicState,
    false,
    { width: artW, height: artH }
  );
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  const artCanvas = document.createElement('canvas');
  artCanvas.width = artW;
  artCanvas.height = artH + extraBottom;
  const artCtx = artCanvas.getContext('2d');
  if (!artCtx) {
    URL.revokeObjectURL(svgUrl);
    return;
  }

  let bgImg: HTMLImageElement;
  try {
    const [svgImg, loadedBg] = await Promise.all([
      loadImage(svgUrl),
      loadImage(compositeDef.imageUrl),
    ]);
    artCtx.drawImage(svgImg, 0, 0, artW, artH);
    bgImg = loadedBg;
  } finally {
    URL.revokeObjectURL(svgUrl);
  }

  if (compositeDef.stencilEffects) {
    const seed = computeStencilSeed(graphicState);
    applyGraffitiStencilEffects(
      artCanvas,
      compositeDef.stencilEffects,
      seed,
      compositeDef.ink.primaryColor
    );
  } else if (compositeDef.ink.desaturate) {
    desaturateCanvas(artCanvas);
  }

  // 2. Projective warp onto the composite scene's surface plane
  const aspect = dims.width / Math.max(1, dims.height);
  const baseNormQuad = fitAspectInPlaneQuad(
    compositeDef.quad,
    aspect,
    compositeDef.wideVerticalCenter ?? 0.5,
    compositeDef.planeAspect ?? 1
  );
  const normQuad =
    dripOverflow > 0
      ? extendQuadBottom(baseNormQuad, 1 + dripOverflow)
      : baseNormQuad;
  const pxQuad = scaleQuad(normQuad, outW, outH);
  const warpedCanvas = warpCanvasPerspective(artCanvas, outW, outH, pxQuad);

  // 3. Compose scene background + adapted graphic (with optional progressive macro DOF)
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  drawCoverImage(ctx, bgImg, outW, outH);

  const unitScale = outW / 520;
  const { blendMode, opacity, blurPx } = compositeDef.ink;

  if (compositeDef.dof) {
    const { angleDeg, sharpEndPct, midPct, farPct, midBlurPx, farBlurPx } =
      compositeDef.dof;
    const s0 = sharpEndPct / 100;
    const s1 = midPct / 100;
    const s2 = farPct / 100;

    const sharpLayer = renderDofLayer(
      warpedCanvas,
      outW,
      outH,
      buildCanvasFilterString(blurPx, unitScale, compositeDef.ink),
      angleDeg,
      [
        [0, 1],
        [s0, 1],
        [s1, 0],
        [1, 0],
      ]
    );
    const midLayer = renderDofLayer(
      warpedCanvas,
      outW,
      outH,
      buildCanvasFilterString(midBlurPx, unitScale, compositeDef.ink),
      angleDeg,
      [
        [0, 0],
        [s0, 0],
        [s1, 1],
        [s2, 0],
        [1, 0],
      ]
    );
    const farLayer = renderDofLayer(
      warpedCanvas,
      outW,
      outH,
      buildCanvasFilterString(farBlurPx, unitScale, compositeDef.ink),
      angleDeg,
      [
        [0, 0],
        [s1, 0],
        [s2, 1],
        [1, 1],
      ]
    );

    const dofCombined = document.createElement('canvas');
    dofCombined.width = outW;
    dofCombined.height = outH;
    const dCtx = dofCombined.getContext('2d');
    if (dCtx) {
      dCtx.globalCompositeOperation = 'lighter';
      dCtx.drawImage(sharpLayer, 0, 0);
      dCtx.drawImage(midLayer, 0, 0);
      dCtx.drawImage(farLayer, 0, 0);

      ctx.save();
      ctx.globalCompositeOperation = blendMode;
      ctx.globalAlpha = opacity;
      ctx.drawImage(dofCombined, 0, 0);
      ctx.restore();
    }
  } else {
    ctx.save();
    ctx.globalCompositeOperation = blendMode;
    ctx.globalAlpha = opacity;
    const filterStr = buildCanvasFilterString(blurPx, unitScale, compositeDef.ink);
    if (filterStr && 'filter' in ctx) {
      ctx.filter = filterStr;
    }
    ctx.drawImage(warpedCanvas, 0, 0);
    ctx.restore();
  }

  if (compositeDef.analogScreen) {
    const { apertureQuad, scanlineOpacity, vignetteOpacity, glareOpacity } =
      compositeDef.analogScreen;
    const ap = scaleQuad(apertureQuad, outW, outH);
    const cx = (ap[0][0] + ap[1][0] + ap[2][0] + ap[3][0]) / 4;
    const cy = (ap[0][1] + ap[1][1] + ap[2][1] + ap[3][1]) / 4;
    const radius = Math.max(
      Math.hypot(ap[1][0] - ap[0][0], ap[1][1] - ap[0][1]),
      Math.hypot(ap[3][0] - ap[0][0], ap[3][1] - ap[0][1])
    ) * 0.72;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ap[0][0], ap[0][1]);
    ctx.lineTo(ap[1][0], ap[1][1]);
    ctx.lineTo(ap[2][0], ap[2][1]);
    ctx.lineTo(ap[3][0], ap[3][1]);
    ctx.closePath();
    ctx.clip();

    // 1. Fine Fresnel / optical microfiche scanlines aligned to the screen plane
    if (scanlineOpacity > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      const angleRad = Math.atan2(ap[1][1] - ap[0][1], ap[1][0] - ap[0][0]);
      ctx.translate(cx, cy);
      ctx.rotate(angleRad);
      const step = Math.max(4, Math.round(outH / 340));
      const span = Math.ceil(Math.hypot(outW, outH));
      ctx.fillStyle = `rgba(38, 26, 12, ${scanlineOpacity.toFixed(3)})`;
      for (let y = -span / 2; y < span / 2; y += step * 2) {
        ctx.fillRect(-span / 2, y, span, Math.max(1, Math.round(step * 0.7)));
      }
      ctx.restore();
    }

    // 2. Recessed ground-glass inner vignette
    if (vignetteOpacity > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      const vig = ctx.createRadialGradient(cx, cy, radius * 0.32, cx, cy, radius);
      vig.addColorStop(0, 'rgba(255, 245, 225, 0)');
      vig.addColorStop(1, `rgba(28, 18, 8, ${vignetteOpacity.toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, outW, outH);
      ctx.restore();
    }

    // 3. Warm diagonal optical glass reflection
    if (glareOpacity > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = glareOpacity;
      const glare = ctx.createLinearGradient(ap[0][0], ap[0][1], ap[2][0], ap[2][1]);
      glare.addColorStop(0, 'rgba(255, 224, 175, 0.42)');
      glare.addColorStop(0.32, 'rgba(255, 232, 196, 0.0)');
      glare.addColorStop(0.68, 'rgba(255, 214, 155, 0.24)');
      glare.addColorStop(1, 'rgba(255, 235, 200, 0.0)');
      ctx.fillStyle = glare;
      ctx.fillRect(0, 0, outW, outH);
      ctx.restore();
    }

    ctx.restore();
  }

  if (compositeDef.glassSheen) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = compositeDef.glassSheen.opacity;
    const grad = ctx.createLinearGradient(0, 0, outW, outH);
    grad.addColorStop(0.0, 'rgba(220, 245, 236, 0.0)');
    grad.addColorStop(0.28, 'rgba(220, 245, 236, 0.38)');
    grad.addColorStop(0.46, 'rgba(255, 255, 255, 0.0)');
    grad.addColorStop(0.72, 'rgba(205, 236, 226, 0.28)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, outW, outH);
    ctx.restore();
  }

  await new Promise<void>((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const ext = format === 'png' ? 'png' : 'jpg';
          downloadBlob(blob, `microspec-${compositeDef.id}-${Date.now()}.${ext}`);
        }
        resolve();
      },
      format === 'png' ? 'image/png' : 'image/jpeg',
      0.95
    );
  });
}

// ─── Utility ───────────────────────────────────────────────────

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
