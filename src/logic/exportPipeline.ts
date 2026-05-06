import type { GridState } from '../types/state';
import { getCanvasDimensions } from './gridEngine';

// ─── SVG Export ────────────────────────────────────────────────

/**
 * Serializes an SVG element to a clean string for export.
 * Removes any data- attributes and React internals.
 */
export function exportSvgString(svgElement: SVGSVGElement): string {
  const clone = svgElement.cloneNode(true) as SVGSVGElement;

  // Remove any cursor/selection UI elements
  clone.querySelectorAll('[data-export-ignore]').forEach(el => el.remove());

  const serializer = new XMLSerializer();
  let svgString = serializer.serializeToString(clone);

  // Add XML declaration for compatibility with Illustrator
  if (!svgString.startsWith('<?xml')) {
    svgString = '<?xml version="1.0" encoding="UTF-8"?>\n' + svgString;
  }

  return svgString;
}

/**
 * Triggers a download of the SVG as a file.
 */
export function downloadSvg(svgElement: SVGSVGElement): void {
  const svgString = exportSvgString(svgElement);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  downloadBlob(blob, 'anti-gravity-export.svg');
}

// ─── Raster Export (PNG / JPG) ─────────────────────────────────

export async function exportImage(
  svgElement: SVGSVGElement,
  state: GridState,
  format: 'png' | 'jpg',
  scale: number = 3
): Promise<void> {
  const dims = getCanvasDimensions(state);
  const width = dims.width * scale;
  const height = dims.height * scale;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // For JPG, paint the background color first
  if (format === 'jpg') {
    ctx.fillStyle = state.backgroundColor;
    ctx.fillRect(0, 0, width, height);
  }

  const svgString = exportSvgString(svgElement);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  return new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);

      canvas.toBlob(
        (blob) => {
          if (blob) {
            const ext = format === 'png' ? 'png' : 'jpg';
            downloadBlob(blob, `anti-gravity-export.${ext}`);
          }
          resolve();
        },
        format === 'png' ? 'image/png' : 'image/jpeg',
        0.95
      );
    };
    img.onerror = reject;
    img.src = url;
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
