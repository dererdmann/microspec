import type { CompositeStencilEffects } from '../data/composites';
import type { GridState } from '../types/state';
import { mulberry32, noise2D } from './prng';

/**
 * Computes a deterministic integer seed from the current micrographic layout
 * so live preview and raster export generate identical drips and spray imperfections.
 */
export function computeStencilSeed(state: GridState): number {
  let h = 2166136261 >>> 0;
  const mix = (n: number) => {
    h ^= n >>> 0;
    h = Math.imul(h, 16777619) >>> 0;
  };
  mix(state.gridDensity);
  mix(state.gridSpacing);
  mix(state.elements.length);
  for (const el of state.elements) {
    mix(el.seed);
    mix(Math.round(el.x * 10));
    mix(Math.round(el.y * 10));
    mix(el.w);
    mix(el.h);
    for (let i = 0; i < el.content.length; i++) {
      mix(el.content.charCodeAt(i));
    }
  }
  return h || 1337;
}

function hash2D(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smoothstep(v: number, e0: number, e1: number): number {
  const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 6) {
    return [
      Number.parseInt(clean.slice(0, 2), 16),
      Number.parseInt(clean.slice(2, 4), 16),
      Number.parseInt(clean.slice(4, 6), 16),
    ];
  }
  return [22, 23, 24];
}

type DripCandidate = {
  x: number;
  /** First open (non-ink) row directly below the heavy ink run */
  y: number;
  /** 0..1 heaviness combining vertical ink run thickness and local horizontal ink mass */
  mass: number;
  score: number;
};

/**
 * Applies deterministic graffiti spray-paint stencil imperfections onto a
 * rasterized micrographic canvas (the canvas should include transparent space
 * below the artwork so drips can run past the bottom edge):
 *
 * - Column-scans the ink map for thick ink runs ending over open wall (the
 *   highest-contrast heavy bottom edges) and grows gravity drips from them,
 *   weighted by how heavily that area was sprayed
 * - Chews up the vector edges with domain-warped stencil roughness, patchy
 *   paint creeping under the stencil, and a faint misregistered second coat
 * - Uneven rattle-can coverage with horizontal hand-pass banding
 * - Weathering: vertical rain fade, flaked chips and concrete pore dropouts
 * - Grainy aerosol overspray speckle and stray spit droplets
 */
export function applyGraffitiStencilEffects(
  canvas: HTMLCanvasElement,
  effects: CompositeStencilEffects,
  seed: number,
  inkHex: string = '#161718'
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  if (w < 8 || h < 8) return;

  const scale = Math.max(w, h) / 1000;
  const inv = 1 / Math.max(0.1, scale);
  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;
  const [inkR, inkG, inkB] = parseHexRgb(inkHex);
  const rng = mulberry32(seed);

  const edgeRoughness = effects.edgeRoughness ?? 0.6;
  const bleed = effects.bleed ?? 0.5;
  const ghostOpacity = effects.ghostOpacity ?? 0.1;
  const weathering = effects.weathering ?? 0.4;

  // 1. Ink coverage map (0..1); white knockouts and transparency map to 0
  const rawInk = new Float32Array(w * h);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const a = data[i + 3];
    if (a === 0) continue;
    const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
    rawInk[p] = (a / 255) * Math.max(0, 1 - lum);
  }

  // 2. Summed-area table for O(1) box averages
  const satW = w + 1;
  const sat = new Float32Array(satW * (h + 1));
  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    const rowIdx = y * w;
    const satRow = (y + 1) * satW;
    const prevSatRow = y * satW;
    for (let x = 0; x < w; x++) {
      rowSum += rawInk[rowIdx + x];
      sat[satRow + x + 1] = sat[prevSatRow + x + 1] + rowSum;
    }
  }

  const boxAvg = (x0: number, y0: number, x1: number, y1: number): number => {
    const cx0 = Math.max(0, Math.min(w, Math.round(x0)));
    const cy0 = Math.max(0, Math.min(h, Math.round(y0)));
    const cx1 = Math.max(cx0, Math.min(w, Math.round(x1)));
    const cy1 = Math.max(cy0, Math.min(h, Math.round(y1)));
    const area = (cx1 - cx0) * (cy1 - cy0);
    if (area <= 0) return 0;
    const sum =
      sat[cy1 * satW + cx1] -
      sat[cy0 * satW + cx1] -
      sat[cy1 * satW + cx0] +
      sat[cy0 * satW + cx0];
    return sum / area;
  };

  // Seeds for independent noise fields
  const sWarpA = seed ^ 0x1a2b;
  const sWarpB = seed ^ 0x2b3c;
  const sWarpC = seed ^ 0x3c4d;
  const sWarpD = seed ^ 0x4d5e;
  const sBleed = seed ^ 0x5e6f;
  const sGhost = seed ^ 0x6f70;
  const sMacro = seed ^ 0x7081;
  const sStreak = seed ^ 0x8192;
  const sMid = seed ^ 0x92a3;
  const sRain = seed ^ 0xa3b4;
  const sChipA = seed ^ 0xb4c5;
  const sChipB = seed ^ 0xc5d6;
  const sPitA = seed ^ 0xd6e7;
  const sPitB = seed ^ 0xe7f8;
  const sFine = seed ^ 0xf809;

  const U = effects.unevenness;
  const sweepTilt = (rng() - 0.5) * 0.5;

  /** Spray coverage multiplier: patchy passes + horizontal wrist-sweep banding */
  const coverageAt = (nx: number, ny: number): number => {
    const macro = noise2D(nx * 0.0065, ny * 0.0065, sMacro);
    const streak = noise2D((nx + ny * sweepTilt) * 0.0032, ny * 0.026, sStreak);
    const mid = noise2D(nx * 0.024, ny * 0.024, sMid);
    const dry =
      U *
      (0.66 * Math.pow(1 - macro, 1.6) +
        0.26 * smoothstep(streak, 0.52, 0.94) +
        0.18 * (1 - mid));
    return Math.max(0.32, Math.min(1, 1.06 - dry));
  };

  // 3. Drip analysis: vertical column scan for heavy ink runs ending over open wall
  const colStep = Math.max(2, Math.round(3 * scale));
  const minRun = 7 * scale;
  const runCap = 90 * scale;
  const minOpen = 10 * scale;
  const openCap = 40 * scale;
  const massHalfW = 12 * scale;
  const candidates: DripCandidate[] = [];

  for (let x = Math.ceil(massHalfW); x < w - massHalfW; x += colStep) {
    let run = 0;
    for (let y = 0; y < h - 2; y++) {
      if (rawInk[y * w + x] > 0.5) {
        run++;
        continue;
      }
      if (run >= minRun) {
        let open = 0;
        const yMax = Math.min(h, y + openCap);
        for (let yy = y; yy < yMax; yy++) {
          if (rawInk[yy * w + x] < 0.3) open++;
          else break;
        }
        if (open >= minOpen) {
          const runPx = Math.min(run, runCap);
          const horizMass = boxAvg(x - massHalfW, y - Math.min(runPx, 24 * scale), x + massHalfW, y);
          if (horizMass > 0.45) {
            const thickness = Math.pow(runPx / runCap, 0.55);
            const openness = Math.min(1, open / openCap);
            const mass = Math.min(1, thickness * 0.55 + horizMass * 0.45);
            // Heavier sprayed zones are more likely to run
            const cov = coverageAt(x * inv, (y - 6 * scale) * inv);
            const jitter = 0.7 + 0.6 * hash2D(x, y, seed ^ 0x51a3);
            const score = mass * (0.55 + 0.45 * openness) * (0.4 + 0.6 * cov) * jitter;
            candidates.push({ x, y, mass, score });
          }
        }
      }
      run = 0;
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const topScore = candidates.length > 0 ? candidates[0].score : 0;
  const selectedDrips: Array<DripCandidate & { isPrimary: boolean }> = [];
  const primaryQuota = Math.max(2, Math.ceil(effects.maxDrips * 0.45));

  for (const cand of candidates) {
    if (selectedDrips.length >= effects.maxDrips) break;
    if (cand.score < topScore * 0.32) break;
    const isPrimary = selectedDrips.length < primaryQuota;
    const minDx = (isPrimary ? 52 : 16) * scale;
    const tooClose = selectedDrips.some(
      (d) => Math.abs(d.x - cand.x) < minDx && Math.abs(d.y - cand.y) < 110 * scale
    );
    if (tooClose) continue;
    selectedDrips.push({ ...cand, isPrimary });
  }

  // Paint is visibly heavier/saturated right above where it ran
  const heavyZones = selectedDrips.map((d) => ({
    x: d.x * inv,
    y: d.y * inv - 10,
    rx: d.isPrimary ? 34 : 18,
    ry: 20,
  }));
  const heavyBoost = (nx: number, ny: number): number => {
    let b = 0;
    for (let i = 0; i < heavyZones.length; i++) {
      const z = heavyZones[i];
      const dx = (nx - z.x) / z.rx;
      const dy = (ny - z.y) / z.ry;
      const d2 = dx * dx + dy * dy;
      if (d2 < 1) b = Math.max(b, 1 - d2);
    }
    return b;
  };

  // 4. Imperfect stencil coverage buffer
  const outInk = new Float32Array(w * h);
  const nearR = Math.max(2, Math.round(3 * scale));
  const bleedR = Math.max(2, Math.round(3.2 * scale));
  const mistR = Math.max(5, Math.round(14 * scale));
  const warpAmp = edgeRoughness * 2.4 * scale;
  const ghostAngle = rng() * Math.PI * 2;
  const ghostDist = (3 + rng() * 3) * scale;
  const ghostDx = Math.round(Math.cos(ghostAngle) * ghostDist);
  const ghostDy = Math.round(Math.sin(ghostAngle) * ghostDist);

  for (let y = 0; y < h; y++) {
    const ny = y * inv;
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const nx = x * inv;
      const idx = rowOff + x;
      let base = rawInk[idx];

      const local = boxAvg(x - nearR, y - nearR, x + nearR + 1, y + nearR + 1);
      if (local > 0.002 && local < 0.998) {
        // Chewed, wobbly stencil edges via domain warp
        if (warpAmp > 0) {
          const ex =
            (noise2D(nx * 0.085, ny * 0.085, sWarpA) - 0.5) * 2 * warpAmp +
            (noise2D(nx * 0.33, ny * 0.33, sWarpB) - 0.5) * warpAmp * 0.9;
          const ey =
            (noise2D(nx * 0.085, ny * 0.085, sWarpC) - 0.5) * 2 * warpAmp +
            (noise2D(nx * 0.33, ny * 0.33, sWarpD) - 0.5) * warpAmp * 0.9;
          const sx = Math.max(0, Math.min(w - 1, Math.round(x + ex)));
          const sy = Math.max(0, Math.min(h - 1, Math.round(y + ey)));
          base = rawInk[sy * w + sx];
        }

        // Paint creeping under a lifted stencil edge (varies along the edges)
        if (bleed > 0) {
          const bleedMask = smoothstep(noise2D(nx * 0.011, ny * 0.011, sBleed), 0.42, 0.82);
          if (bleedMask > 0) {
            const soft = boxAvg(x - bleedR, y - bleedR, x + bleedR + 1, y + bleedR + 1);
            const grain = 0.65 + 0.35 * hash2D(x, y, sFine);
            base = Math.max(base, soft * bleedMask * bleed * 0.72 * grain);
          }
        }
      }

      // Faint misregistered second coat (stencil shifted between passes)
      if (ghostOpacity > 0) {
        const gx = x - ghostDx;
        const gy = y - ghostDy;
        if (gx >= 0 && gx < w && gy >= 0 && gy < h) {
          const g = rawInk[gy * w + gx];
          if (g > 0.05) {
            const ghostMask = smoothstep(noise2D(nx * 0.007, ny * 0.007, sGhost), 0.48, 0.78);
            base = Math.max(base, g * ghostMask * ghostOpacity);
          }
        }
      }

      const pitA = noise2D(nx * 0.145, ny * 0.145, sPitA);
      const pitB = noise2D(nx * 0.34, ny * 0.34, sPitB);
      const fineHash = hash2D(x, y, sFine);

      if (base > 0.04) {
        let cov = coverageAt(nx, ny);
        if (heavyZones.length > 0) {
          cov = Math.max(cov, 0.97 * heavyBoost(nx, ny) + cov * (1 - heavyBoost(nx, ny)));
        }
        let val = base * cov;

        // Weathering: vertical rain fade
        if (weathering > 0) {
          const rain = noise2D(nx * 0.06, ny * 0.0045, sRain);
          val *= 1 - weathering * 0.42 * smoothstep(rain, 0.55, 0.95);

          // Flaked / chipped paint patches
          const chip =
            noise2D(nx * 0.045, ny * 0.045, sChipA) * 0.7 +
            noise2D(nx * 0.16, ny * 0.16, sChipB) * 0.3;
          const chipStart = 0.8 - weathering * 0.06;
          if (chip > chipStart) {
            val *= 1 - Math.min(1, (chip - chipStart) / 0.05) * 0.9 * Math.min(1, weathering * 1.6);
          }
        }

        // Concrete pores and air-voids breaking through the paint
        if (effects.poreBreakthrough > 0) {
          const pitScore = pitA * 0.62 + pitB * 0.38;
          if (pitScore > 0.7) {
            val *= 1 - ((pitScore - 0.7) / 0.3) * effects.poreBreakthrough * 0.7;
          }
          if (fineHash > 0.985 - effects.poreBreakthrough * 0.02 && pitB > 0.5) {
            val *= 0.18;
          }
        }

        // Fine grainy aerosol stipple across the whole sprayed area
        val *= 0.9 + 0.1 * fineHash;

        outInk[idx] = Math.max(0, Math.min(1, val));
      } else if (effects.speckleStrength > 0) {
        // Aerosol overspray mist and micro-dots fanning out around dense ink
        const mistDensity = boxAvg(x - mistR, y - mistR, x + mistR + 1, y + mistR + 1);
        if (mistDensity > 0.06) {
          const mistPower = Math.pow(mistDensity, 1.3) * effects.speckleStrength;
          let speck = 0;
          if (mistDensity > 0.15 && pitA > 0.4) {
            speck = Math.min(0.17, (mistDensity - 0.13) * 0.24 * effects.speckleStrength * pitA);
          }
          const dotThreshold = 1 - Math.min(0.26, mistPower * 0.36);
          if (fineHash > dotThreshold && pitB > 0.33) {
            const dotIntensity = 0.24 + 0.6 * ((fineHash - dotThreshold) / (1 - dotThreshold));
            speck = Math.max(speck, dotIntensity * Math.min(1, mistDensity * 2.2));
          }
          if (speck > 0.01) outInk[idx] = Math.min(0.82, speck);
        }
      }
    }
  }

  // 5. Gravity drips from the analysed heavy bottom edges
  const stampCircle = (cx: number, cy: number, radius: number, strength: number) => {
    const rCeil = Math.ceil(radius + 1);
    const xStart = Math.max(0, Math.floor(cx - rCeil));
    const xEnd = Math.min(w - 1, Math.ceil(cx + rCeil));
    const yStart = Math.max(0, Math.floor(cy - rCeil));
    const yEnd = Math.min(h - 1, Math.ceil(cy + rCeil));
    for (let py = yStart; py <= yEnd; py++) {
      const dy = py - cy;
      const rowOff = py * w;
      for (let px = xStart; px <= xEnd; px++) {
        const dist = Math.hypot(px - cx, dy);
        if (dist > radius + 0.9) continue;
        const edgeAlpha =
          dist <= radius - 0.5 ? 1 : Math.max(0, 1 - (dist - (radius - 0.5)) / 1.4);
        const pit = noise2D(px * inv * 0.22, py * inv * 0.22, sPitA);
        const texMod = pit > 0.76 ? 1 - (pit - 0.76) * 1.5 : 1;
        const next = strength * edgeAlpha * texMod;
        if (next > outInk[rowOff + px]) outInk[rowOff + px] = Math.min(0.97, next);
      }
    }
  };

  for (let i = 0; i < selectedDrips.length; i++) {
    const d = selectedDrips[i];
    const dr = mulberry32(seed ^ Math.imul(i + 1, 2654435761));
    const rankT = i / Math.max(1, selectedDrips.length - 1);

    // Skewed length distribution: a few long runs, many medium/short ones, some stalled beads
    const lengthRoll = Math.pow(dr(), 1.7);
    const stalled = !d.isPrimary && dr() < 0.3;
    const baseLen = stalled
      ? 3 + dr() * 6
      : d.isPrimary
      ? (16 + d.mass * 60 + lengthRoll * 150) * (1 - rankT * 0.4)
      : 7 + d.mass * 20 + lengthRoll * 34;
    const lenPx = Math.min(h - d.y - 5 * scale, baseLen * effects.dripLengthScale * scale);
    if (lenPx < 2.5 * scale) continue;

    const baseRadius =
      (d.isPrimary ? 0.9 + d.mass * 1.5 + dr() * 0.9 : 0.75 + d.mass * 0.8 + dr() * 0.45) * scale;
    const inkStrength = 0.7 + d.mass * 0.12 + dr() * 0.08;
    const wanderFreq = 0.04 + dr() * 0.06;
    const wanderAmp = (0.4 + dr() * 1.4) * scale;
    const wanderPhase = dr() * Math.PI * 2;
    const drift = (dr() - 0.5) * 0.05;

    // Sagging paint bulge along the edge before it breaks away
    const sagW = baseRadius * (d.isPrimary ? 3.6 + dr() * 1.6 : 2.2 + dr());
    for (let sx = -sagW; sx <= sagW; sx += Math.max(0.8, 0.9 * scale)) {
      const t = 1 - Math.abs(sx) / sagW;
      const sagDepth = baseRadius * 1.2 * t * t;
      stampCircle(
        d.x + sx,
        d.y - 0.6 * scale + sagDepth * 0.5,
        Math.max(0.6 * scale, sagDepth * 0.8),
        inkStrength + 0.06
      );
    }

    // Main gravity run with wobble, pinching and thinning
    const stepPy = Math.max(0.75, 0.85 * scale);
    let curX = d.x;
    for (let dy = 0; dy <= lenPx; dy += stepPy) {
      const t = dy / lenPx;
      const wobble = Math.sin(dy * inv * wanderFreq + wanderPhase) * wanderAmp;
      curX = d.x + wobble * Math.min(1, t * 2.4) + dy * drift;
      const pinch = 1 - 0.4 * Math.sin(t * Math.PI);
      const undulate = 0.86 + 0.22 * Math.sin(t * 13 + wanderPhase);
      const r = Math.max(0.6 * scale, baseRadius * pinch * undulate);
      const strength = inkStrength * (0.9 + 0.1 * (1 - Math.sin(t * Math.PI)));
      stampCircle(curX, d.y + dy, r, strength);
    }

    // Teardrop bead at the tip
    const tipR = baseRadius * (stalled ? 1.5 : d.isPrimary ? 1.4 : 1.25);
    stampCircle(curX, d.y + lenPx + tipR * 0.3, tipR, Math.min(0.95, inkStrength + 0.1));
  }

  // 6. Stray aerosol spit droplets near heavy zones
  const spitCount = Math.round(34 * effects.speckleStrength);
  for (let i = 0; i < spitCount && selectedDrips.length > 0; i++) {
    const anchor = selectedDrips[Math.floor(rng() * selectedDrips.length)];
    const angle = rng() * Math.PI * 2;
    const dist = (10 + rng() * 64) * scale;
    const sx = anchor.x + Math.cos(angle) * dist;
    const sy = anchor.y + Math.sin(angle) * dist;
    if (sx < 2 || sx >= w - 2 || sy < 2 || sy >= h - 2) continue;
    stampCircle(sx, sy, (0.5 + rng() * 0.9) * scale, 0.35 + rng() * 0.45);
  }

  // 7. Write matte aerosol ink back as RGBA
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const ink = outInk[p];
    if (ink <= 0.004) {
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = 0;
    } else {
      data[i] = inkR;
      data[i + 1] = inkG;
      data[i + 2] = inkB;
      data[i + 3] = Math.min(255, Math.round(ink * 255));
    }
  }

  ctx.putImageData(img, 0, 0);
}
