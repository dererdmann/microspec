import type { Point2D, Quad2D } from '../data/composites';

/** 3x3 row-major projective homography matrix [h0..h7, 1] */
export type Homography = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

/**
 * Solves an 8x8 linear system A * x = b using Gaussian elimination with partial pivoting.
 */
function solveLinear8(A: number[][], b: number[]): number[] {
  const n = 8;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = r;
      }
    }

    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }

    const pivot = M[col][col];
    if (Math.abs(pivot) < 1e-12) {
      throw new Error('Degenerate homography quad');
    }

    for (let c = col; c <= n; c++) {
      M[col][c] /= pivot;
    }

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  return M.map((row) => row[n]);
}

/**
 * Computes the 3x3 projective homography mapping 4 source points to 4 destination points.
 */
export function solveHomography(src: Quad2D, dst: Quad2D): Homography {
  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const [sx, sy] = src[i];
    const [dx, dy] = dst[i];
    A.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
    b.push(dx);
    A.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
    b.push(dy);
  }

  const h = solveLinear8(A, b);
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}

export function applyHomography(H: Homography, x: number, y: number): Point2D {
  const w = H[6] * x + H[7] * y + H[8];
  return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w];
}

/**
 * Fits an arbitrary micrographic aspect ratio (width / height) cleanly inside
 * a surface plane quad (whose natural 3D width / height ratio is `planeAspect`)
 * while preserving true perspective geometry without stretching.
 */
export function fitAspectInPlaneQuad(
  planeQuad: Quad2D,
  aspectRatio: number,
  wideVerticalCenter: number = 0.5,
  planeAspect: number = 1
): Quad2D {
  const unitQuad: Quad2D = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  const H = solveHomography(unitQuad, planeQuad);

  const relAspect = aspectRatio / Math.max(0.01, planeAspect);

  let u0 = 0;
  let u1 = 1;
  let v0 = 0;
  let v1 = 1;

  if (relAspect > 1.001) {
    const vSpan = 1 / relAspect;
    const minV = 0;
    const maxV = 1 - vSpan;
    v0 = Math.max(minV, Math.min(maxV, wideVerticalCenter - vSpan / 2));
    v1 = v0 + vSpan;
  } else if (relAspect < 0.999) {
    const uSpan = relAspect;
    u0 = (1 - uSpan) / 2;
    u1 = u0 + uSpan;
  }

  return [
    applyHomography(H, u0, v0),
    applyHomography(H, u1, v0),
    applyHomography(H, u1, v1),
    applyHomography(H, u0, v1),
  ];
}

export function scaleQuad(
  quad: Quad2D,
  width: number,
  height: number
): Quad2D {
  return [
    [quad[0][0] * width, quad[0][1] * height],
    [quad[1][0] * width, quad[1][1] * height],
    [quad[2][0] * width, quad[2][1] * height],
    [quad[3][0] * width, quad[3][1] * height],
  ];
}

/**
 * Extends a quad downward along its own projective vertical axis (v from 0..1 to 0..vMax)
 * so gravity drips running below the bottom edge of a stencil stay aligned in 3D perspective.
 */
export function extendQuadBottom(quad: Quad2D, vMax: number): Quad2D {
  const unitQuad: Quad2D = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  const H = solveHomography(unitQuad, quad);
  return [
    quad[0],
    quad[1],
    applyHomography(H, 1, vMax),
    applyHomography(H, 0, vMax),
  ];
}

/**
 * Converts a 2D projective mapping from [0..srcW] x [0..srcH] to `dstQuadPx`
 * into an exact CSS `matrix3d(...)` transform string (for `transform-origin: 0 0`).
 */
export function homographyToCssMatrix3d(
  srcW: number,
  srcH: number,
  dstQuadPx: Quad2D
): string {
  const srcQuad: Quad2D = [
    [0, 0],
    [srcW, 0],
    [srcW, srcH],
    [0, srcH],
  ];
  const [a, b, c, d, e, f, g, h] = solveHomography(srcQuad, dstQuadPx);

  // Column-major 4x4 CSS matrix3d
  const vals = [
    a, d, 0, g,
    b, e, 0, h,
    0, 0, 1, 0,
    c, f, 0, 1,
  ];
  return `matrix3d(${vals.map((v) => Number(v.toFixed(8))).join(', ')})`;
}

/**
 * Warps `srcCanvas` onto a transparent `dstWidth x dstHeight` canvas matching `dstQuadPx`
 * using exact inverse projective homography with premultiplied-alpha bilinear filtering.
 */
export function warpCanvasPerspective(
  srcCanvas: HTMLCanvasElement,
  dstWidth: number,
  dstHeight: number,
  dstQuadPx: Quad2D
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = dstWidth;
  out.height = dstHeight;
  const outCtx = out.getContext('2d');
  const srcCtx = srcCanvas.getContext('2d');
  if (!outCtx || !srcCtx) return out;

  const srcW = srcCanvas.width;
  const srcH = srcCanvas.height;
  const srcData = srcCtx.getImageData(0, 0, srcW, srcH).data;

  const srcQuad: Quad2D = [
    [0, 0],
    [srcW, 0],
    [srcW, srcH],
    [0, srcH],
  ];
  const Hinv = solveHomography(dstQuadPx, srcQuad);

  const minX = Math.max(
    0,
    Math.floor(Math.min(dstQuadPx[0][0], dstQuadPx[1][0], dstQuadPx[2][0], dstQuadPx[3][0])) - 1
  );
  const maxX = Math.min(
    dstWidth - 1,
    Math.ceil(Math.max(dstQuadPx[0][0], dstQuadPx[1][0], dstQuadPx[2][0], dstQuadPx[3][0])) + 1
  );
  const minY = Math.max(
    0,
    Math.floor(Math.min(dstQuadPx[0][1], dstQuadPx[1][1], dstQuadPx[2][1], dstQuadPx[3][1])) - 1
  );
  const maxY = Math.min(
    dstHeight - 1,
    Math.ceil(Math.max(dstQuadPx[0][1], dstQuadPx[1][1], dstQuadPx[2][1], dstQuadPx[3][1])) + 1
  );

  if (maxX < minX || maxY < minY) return out;

  const boxW = maxX - minX + 1;
  const boxH = maxY - minY + 1;
  const dstImg = outCtx.createImageData(boxW, boxH);
  const dstData = dstImg.data;

  const h0 = Hinv[0], h1 = Hinv[1], h2 = Hinv[2];
  const h3 = Hinv[3], h4 = Hinv[4], h5 = Hinv[5];
  const h6 = Hinv[6], h7 = Hinv[7];
  const maxSrcX = srcW - 1;
  const maxSrcY = srcH - 1;

  for (let py = minY; py <= maxY; py++) {
    const syBase = h1 * py + h2;
    const tyBase = h4 * py + h5;
    const wBase = h7 * py + 1;
    const rowOffset = (py - minY) * boxW;

    for (let px = minX; px <= maxX; px++) {
      const denom = h6 * px + wBase;
      if (Math.abs(denom) < 1e-8) continue;

      const sx = (h0 * px + syBase) / denom - 0.5;
      const sy = (h3 * px + tyBase) / denom - 0.5;

      if (sx < -0.5 || sx > maxSrcX + 0.5 || sy < -0.5 || sy > maxSrcY + 0.5) {
        continue;
      }

      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const fx = sx - x0;
      const fy = sy - y0;
      const fx1 = 1 - fx;
      const fy1 = 1 - fy;

      const w00 = fx1 * fy1;
      const w10 = fx * fy1;
      const w01 = fx1 * fy;
      const w11 = fx * fy;

      let pr = 0;
      let pg = 0;
      let pb = 0;
      let pa = 0;

      // Sample 4 neighbors with premultiplied alpha weighting (out-of-bounds treated as alpha 0)
      if (x0 >= 0 && x0 <= maxSrcX && y0 >= 0 && y0 <= maxSrcY) {
        const idx = (y0 * srcW + x0) * 4;
        const a = srcData[idx + 3] * w00;
        pr += srcData[idx] * a;
        pg += srcData[idx + 1] * a;
        pb += srcData[idx + 2] * a;
        pa += a;
      }
      if (x0 + 1 >= 0 && x0 + 1 <= maxSrcX && y0 >= 0 && y0 <= maxSrcY) {
        const idx = (y0 * srcW + x0 + 1) * 4;
        const a = srcData[idx + 3] * w10;
        pr += srcData[idx] * a;
        pg += srcData[idx + 1] * a;
        pb += srcData[idx + 2] * a;
        pa += a;
      }
      if (x0 >= 0 && x0 <= maxSrcX && y0 + 1 >= 0 && y0 + 1 <= maxSrcY) {
        const idx = ((y0 + 1) * srcW + x0) * 4;
        const a = srcData[idx + 3] * w01;
        pr += srcData[idx] * a;
        pg += srcData[idx + 1] * a;
        pb += srcData[idx + 2] * a;
        pa += a;
      }
      if (x0 + 1 >= 0 && x0 + 1 <= maxSrcX && y0 + 1 >= 0 && y0 + 1 <= maxSrcY) {
        const idx = ((y0 + 1) * srcW + x0 + 1) * 4;
        const a = srcData[idx + 3] * w11;
        pr += srcData[idx] * a;
        pg += srcData[idx + 1] * a;
        pb += srcData[idx + 2] * a;
        pa += a;
      }

      if (pa > 0.5) {
        const outIdx = (rowOffset + (px - minX)) * 4;
        dstData[outIdx] = Math.round(pr / pa);
        dstData[outIdx + 1] = Math.round(pg / pa);
        dstData[outIdx + 2] = Math.round(pb / pa);
        dstData[outIdx + 3] = Math.min(255, Math.round(pa));
      }
    }
  }

  outCtx.putImageData(dstImg, minX, minY);
  return out;
}
