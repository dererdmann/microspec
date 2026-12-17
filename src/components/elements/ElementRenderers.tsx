import { memo, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import bwipjs from 'bwip-js/browser';
import type { ElementNode, GridState } from '../../types/state';
import type { CanvasDimensions, ElementRect } from '../../logic/gridEngine';
import type { IconDefinition } from '../../data/icons';
import { ICON_LIBRARY } from '../../data/icons';
import { mulberry32, noise2D } from '../../logic/prng';

// ─── Icon Registry ─────────────────────────────────────────────

const ICON_MAP = new Map<string, IconDefinition>();
for (const icon of ICON_LIBRARY) {
  ICON_MAP.set(icon.name, icon);
}

// ─── Text Width Measurement (No Glyph Squashing) ───────────────

let measureCtx: CanvasRenderingContext2D | null = null;

function measureTextWidth(
  text: string,
  fontFamily: string,
  fontStyle: string,
  fontWeight: number
): number {
  if (typeof document === 'undefined') {
    return text.length * 64;
  }
  if (!measureCtx) {
    const canvas = document.createElement('canvas');
    measureCtx = canvas.getContext('2d');
  }
  if (!measureCtx) {
    return text.length * 64;
  }
  measureCtx.font = `${fontStyle} ${fontWeight} 100px ${fontFamily}`;
  const metrics = measureCtx.measureText(text);
  return Math.max(metrics.width, text.length * 24);
}

// ─── Sub-Renderers ─────────────────────────────────────────────

const IconRenderer = memo(function IconRenderer({
  content,
  w,
  h,
  color,
  baseStroke,
  rotation,
}: {
  content: string;
  w: number;
  h: number;
  color: string;
  baseStroke: number;
  rotation: number;
}) {
  const icon = ICON_MAP.get(content);
  if (!icon) return null;

  const vb = icon.viewBox ?? '0 0 24 24';
  const parts = vb.split(' ').map(Number);
  const vbW = parts[2] || 24;
  const vbH = parts[3] || 24;

  const pad = Math.min(w, h) * 0.1;
  const drawW = Math.max(4, w - pad * 2);
  const drawH = Math.max(4, h - pad * 2);
  const iconScale = Math.min(drawW / vbW, drawH / vbH);
  const strokeInVb = Math.max(0.2, (baseStroke * 1.05) / Math.max(0.1, iconScale));

  return (
    <g
      transform={
        rotation
          ? `rotate(${rotation} ${w / 2} ${h / 2})`
          : undefined
      }
    >
      <svg
        x={pad}
        y={pad}
        width={drawW}
        height={drawH}
        viewBox={vb}
        preserveAspectRatio="xMidYMid meet"
        fill="none"
        stroke={color}
        strokeWidth={strokeInVb}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {icon.paths.map((d, i) => (
          <path key={i} d={d} />
        ))}
        {icon.circles?.map((c, i) => (
          <circle
            key={`c-${i}`}
            cx={c.cx}
            cy={c.cy}
            r={c.r}
            fill={c.fill ? color : 'none'}
            stroke={c.fill ? 'none' : color}
          />
        ))}
        {icon.rects?.map((r, i) => (
          <rect
            key={`r-${i}`}
            x={r.x}
            y={r.y}
            width={r.width}
            height={r.height}
            rx={r.rx ?? 0}
            fill={r.fill ? color : 'none'}
            stroke={r.fill ? 'none' : color}
          />
        ))}
      </svg>
    </g>
  );
});

const TextRenderer = memo(function TextRenderer({
  element,
  w,
  h,
  color,
  defaultFont,
}: {
  element: ElementNode;
  w: number;
  h: number;
  color: string;
  defaultFont: string;
}) {
  const props = element.props;
  const fontFamily = props?.fontOverride || defaultFont;
  const fontStyle = props?.fontStyle || 'normal';
  const fontWeight = props?.fontWeight || 700;
  const uppercase = props?.uppercase ?? false;

  const rawText = uppercase ? element.content.toUpperCase() : element.content;
  const lines = rawText.split('\n').slice(0, 4);
  const lineCount = Math.max(1, lines.length);

  const isScript = fontFamily.toLowerCase().includes('pinyon');
  const padX = w * 0.04;
  const availW = Math.max(8, w - padX * 2) * (isScript ? 0.88 : 0.94);
  const availH = Math.max(8, h * 0.84);

  const maxMeasured100 = Math.max(
    ...lines.map(
      (l) => measureTextWidth(l || ' ', fontFamily, fontStyle, fontWeight) + l.length * 4
    ),
    24
  );

  const maxByWidth = availW / (maxMeasured100 / 100);
  const lineLeading = 1.12;
  const maxByHeight = availH / (lineCount * lineLeading);
  const fontSize = Math.max(6, Math.min(maxByWidth, maxByHeight));
  const lineHeight = fontSize * lineLeading;

  const align = element.align || 'center';
  const textX =
    align === 'left' ? padX : align === 'right' ? w - padX : w / 2;
  const textAnchor =
    align === 'left' ? 'start' : align === 'right' ? 'end' : 'middle';
  const startY = h / 2 - ((lineCount - 1) * lineHeight) / 2;

  return (
    <text
      x={textX}
      y={startY}
      textAnchor={textAnchor}
      dominantBaseline="central"
      fill={color}
      fontFamily={fontFamily}
      fontStyle={fontStyle}
      fontWeight={fontWeight}
      fontSize={fontSize}
      letterSpacing={isScript ? '0.01em' : '0.04em'}
    >
      {lines.map((line, i) => (
        <tspan key={i} x={textX} dy={i === 0 ? 0 : lineHeight}>
          {line}
        </tspan>
      ))}
    </text>
  );
});

const QrRenderer = memo(function QrRenderer({
  content,
  w,
  h,
  color,
}: {
  content: string;
  w: number;
  h: number;
  color: string;
}) {
  const modules = useMemo(() => {
    try {
      const qr = QRCode.create(content || 'MICROSPEC', { errorCorrectionLevel: 'L' });
      return qr.modules;
    } catch {
      return null;
    }
  }, [content]);

  if (!modules) return null;

  const count = modules.size;
  const side = Math.min(w, h);
  const pad = side * 0.06;
  const drawSize = Math.max(4, side - pad * 2);
  const offsetX = (w - side) / 2 + pad;
  const offsetY = (h - side) / 2 + pad;
  const mod = drawSize / count;

  const paths: string[] = [];
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (modules.get(c, r)) {
        paths.push(
          `M${(offsetX + c * mod).toFixed(2)},${(offsetY + r * mod).toFixed(2)} h${mod.toFixed(2)} v${mod.toFixed(2)} h-${mod.toFixed(2)} z`
        );
      }
    }
  }

  return <path d={paths.join(' ')} fill={color} shapeRendering="crispEdges" />;
});

type ParsedBarcodeSvg = {
  viewBox: string;
  paths: { d: string; strokeWidth: string }[];
};

const BarcodeRenderer = memo(function BarcodeRenderer({
  content,
  w,
  h,
  color,
  fontFamily,
  showLabel,
}: {
  content: string;
  w: number;
  h: number;
  color: string;
  fontFamily: string;
  showLabel: boolean;
}) {
  const safeText = content.trim() || '4902778120';

  const parsedSvg = useMemo((): ParsedBarcodeSvg | null => {
    try {
      const svgStr = bwipjs.toSVG({
        bcid: 'code128',
        text: safeText,
        height: 12,
        includetext: false,
        barcolor: color.replace('#', ''),
      });
      const vbMatch = svgStr.match(/viewBox="([^"]+)"/);
      const viewBox = vbMatch?.[1] ?? '0 0 120 48';
      const paths: { d: string; strokeWidth: string }[] = [];
      const pathRe = /<path[^>]*stroke-width="([^"]+)"[^>]*d="([^"]+)"[^>]*\/>/g;
      let m: RegExpExecArray | null;
      while ((m = pathRe.exec(svgStr)) !== null) {
        paths.push({ strokeWidth: m[1], d: m[2] });
      }
      if (paths.length === 0) {
        // Check alternate attribute ordering just in case
        const altRe = /<path[^>]*d="([^"]+)"[^>]*stroke-width="([^"]+)"[^>]*\/>/g;
        while ((m = altRe.exec(svgStr)) !== null) {
          paths.push({ d: m[1], strokeWidth: m[2] });
        }
      }
      return paths.length > 0 ? { viewBox, paths } : null;
    } catch {
      return null;
    }
  }, [safeText, color]);

  const padX = w * 0.04;
  const padY = h * 0.08;
  const labelH = showLabel ? Math.min(h * 0.24, 18) : 0;
  const barW = Math.max(8, w - padX * 2);
  const barH = Math.max(8, h - padY * 2 - labelH);

  return (
    <g>
      {parsedSvg && (
        <svg
          x={padX}
          y={padY}
          width={barW}
          height={barH}
          viewBox={parsedSvg.viewBox}
          preserveAspectRatio="none"
        >
          {parsedSvg.paths.map((p, i) => (
            <path
              key={i}
              d={p.d}
              stroke={color}
              strokeWidth={p.strokeWidth}
              fill="none"
              shapeRendering="crispEdges"
            />
          ))}
        </svg>
      )}
      {showLabel && (
        <text
          x={w / 2}
          y={h - padY * 0.6}
          textAnchor="middle"
          dominantBaseline="auto"
          fill={color}
          fontFamily={fontFamily}
          fontSize={Math.max(7, labelH * 0.72)}
          fontWeight={600}
          letterSpacing="0.16em"
        >
          {safeText}
        </text>
      )}
    </g>
  );
});

const DatumRenderer = memo(function DatumRenderer({
  element,
  w,
  h,
  color,
  fontFamily,
  baseStroke,
}: {
  element: ElementNode;
  w: number;
  h: number;
  color: string;
  fontFamily: string;
  baseStroke: number;
}) {
  const [now] = useState(() => new Date());
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = String(now.getFullYear());
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const monStr = months[now.getMonth()];
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const weekNum = String(
    Math.ceil(((now.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7)
  ).padStart(2, '0');

  const format = element.props?.dateFormat ?? 'eu-big';
  const subtitle = (element.props?.subtitle || 'SPECIFIED').toUpperCase();
  const padX = w * 0.08;
  const padY = h * 0.1;

  if (format === 'iso') {
    const fs = Math.min(w * 0.13, h * 0.3);
    return (
      <g>
        <text x={padX} y={h * 0.32} fill={color} opacity={0.65} fontFamily={fontFamily} fontSize={fs * 0.55} fontWeight={600} letterSpacing="0.14em">
          {subtitle}
        </text>
        <text x={padX} y={h * 0.68} fill={color} fontFamily={fontFamily} fontSize={fs} fontWeight={700} letterSpacing="0.06em">
          {year}.{month}.{day}
        </text>
      </g>
    );
  }

  if (format === 'editorial') {
    const fs = Math.min(w * 0.11, h * 0.28);
    return (
      <g>
        <text x={padX} y={h * 0.34} fill={color} opacity={0.65} fontFamily={fontFamily} fontSize={fs * 0.62} letterSpacing="0.16em">
          {subtitle}
        </text>
        <line x1={padX} y1={h * 0.48} x2={w - padX} y2={h * 0.48} stroke={color} strokeOpacity={0.35} strokeWidth={Math.max(0.75, baseStroke * 0.5)} />
        <text x={padX} y={h * 0.74} fill={color} fontFamily={fontFamily} fontSize={fs} fontWeight={700} letterSpacing="0.08em">
          {day} {monStr} {year}
        </text>
      </g>
    );
  }

  if (format === 'stamp') {
    const bigFs = Math.min(w * 0.2, h * 0.42);
    return (
      <g>
        <text x={padX} y={h * 0.46} fill={color} fontFamily={fontFamily} fontSize={bigFs} fontWeight={800}>
          {day}.{month}
        </text>
        <text x={w - padX} y={h * 0.36} textAnchor="end" fill={color} opacity={0.7} fontFamily={fontFamily} fontSize={bigFs * 0.42} fontWeight={700} letterSpacing="0.1em">
          {year}
        </text>
        <text x={padX} y={h * 0.8} fill={color} opacity={0.75} fontFamily={fontFamily} fontSize={bigFs * 0.38} fontWeight={600} letterSpacing="0.16em">
          {subtitle}
        </text>
      </g>
    );
  }

  if (format === 'week') {
    const fs = Math.min(w * 0.16, h * 0.34);
    return (
      <g>
        <text x={padX} y={h * 0.34} fill={color} opacity={0.65} fontFamily={fontFamily} fontSize={fs * 0.45} letterSpacing="0.14em">
          {subtitle} // {year}
        </text>
        <text x={padX} y={h * 0.72} fill={color} fontFamily={fontFamily} fontSize={fs} fontWeight={700}>
          W{weekNum} · D{day}
        </text>
      </g>
    );
  }

  // Default: eu-big
  const bigFs = Math.min(w * 0.24, h * 0.44);
  return (
    <g>
      <text x={padX} y={padY + bigFs * 0.85} fill={color} fontFamily={fontFamily} fontSize={bigFs} fontWeight={800}>
        {day}
      </text>
      <text x={padX + bigFs * 1.45} y={padY + bigFs * 0.55} fill={color} opacity={0.75} fontFamily={fontFamily} fontSize={bigFs * 0.48} fontWeight={600}>
        /{month}
      </text>
      <line x1={padX} y1={h * 0.62} x2={w - padX} y2={h * 0.62} stroke={color} strokeOpacity={0.35} strokeWidth={Math.max(0.75, baseStroke * 0.5)} />
      <text x={padX} y={h * 0.84} fill={color} opacity={0.75} fontFamily={fontFamily} fontSize={Math.max(7, bigFs * 0.32)} letterSpacing="0.16em">
        {year} {subtitle}
      </text>
    </g>
  );
});

const MeasurementRenderer = memo(function MeasurementRenderer({
  element,
  w,
  h,
  color,
  fontFamily,
  baseStroke,
}: {
  element: ElementNode;
  w: number;
  h: number;
  color: string;
  fontFamily: string;
  baseStroke: number;
}) {
  const unit = element.props?.unit ?? 'MM';
  const orientation = element.props?.orientation ?? 'horizontal';
  const sw = Math.max(0.75, baseStroke * 0.65);

  if (orientation === 'vertical') {
    const padY = h * 0.08;
    const axisX = w * 0.35;
    const span = h - padY * 2;
    const ticks = Math.max(6, element.h * 4);
    const step = span / ticks;
    const maxVal = element.h * 50;
    const fs = Math.min(w * 0.24, 14);

    return (
      <g>
        <line x1={axisX} y1={padY} x2={axisX} y2={h - padY} stroke={color} strokeWidth={sw} />
        {Array.from({ length: ticks + 1 }).map((_, i) => {
          const y = padY + i * step;
          const isMajor = i % 4 === 0;
          const tickLen = isMajor ? w * 0.24 : w * 0.12;
          return (
            <g key={i}>
              <line x1={axisX - tickLen / 2} y1={y} x2={axisX + tickLen / 2} y2={y} stroke={color} strokeWidth={sw} />
              {isMajor && (
                <text x={axisX + tickLen * 0.75} y={y} dominantBaseline="central" fill={color} fontFamily={fontFamily} fontSize={fs} fontWeight={600}>
                  {Math.round((i / ticks) * maxVal)}{i === ticks ? unit : ''}
                </text>
              )}
            </g>
          );
        })}
      </g>
    );
  }

  const padX = w * 0.04;
  const axisY = h * 0.42;
  const span = w - padX * 2;
  const ticks = Math.max(8, element.w * 4);
  const step = span / ticks;
  const maxVal = element.w * 40;
  const tickH = Math.min(h * 0.28, 18);
  const fs = Math.min(w * 0.055, h * 0.2, 14);

  return (
    <g>
      <line x1={padX} y1={axisY} x2={w - padX} y2={axisY} stroke={color} strokeWidth={sw} />
      {Array.from({ length: ticks + 1 }).map((_, i) => {
        const x = padX + i * step;
        const isMajor = i % 4 === 0;
        const th = isMajor ? tickH : tickH * 0.5;
        return (
          <g key={i}>
            <line x1={x} y1={axisY - th / 2} x2={x} y2={axisY + th / 2} stroke={color} strokeWidth={sw} />
            {isMajor && (
              <text
                x={x}
                y={axisY + tickH + fs * 0.7}
                textAnchor={i === 0 ? 'start' : i === ticks ? 'end' : 'middle'}
                fill={color}
                fontFamily={fontFamily}
                fontSize={fs}
                fontWeight={600}
                letterSpacing="0.06em"
              >
                {Math.round((i / ticks) * maxVal)}
                {i === ticks ? ` ${unit}` : ''}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
});

const WaveformRenderer = memo(function WaveformRenderer({
  element,
  w,
  h,
  color,
  baseStroke,
}: {
  element: ElementNode;
  w: number;
  h: number;
  color: string;
  baseStroke: number;
}) {
  const style = element.props?.waveStyle ?? 'bars';
  const rng = mulberry32(element.seed);
  const padX = w * 0.06;
  const padY = h * 0.14;
  const drawW = Math.max(8, w - padX * 2);
  const drawH = Math.max(8, h - padY * 2);
  const midY = h / 2;

  if (style === 'bars') {
    const count = Math.max(8, Math.round(element.w * 7));
    const slotW = drawW / count;
    const barW = Math.max(1.5, slotW * 0.58);
    return (
      <g>
        {Array.from({ length: count }).map((_, i) => {
          const env = Math.sin(((i + 0.5) / count) * Math.PI);
          const amp = (0.18 + rng() * 0.78) * (0.45 + 0.55 * env);
          const bh = Math.max(3, drawH * amp);
          return (
            <rect
              key={i}
              x={padX + i * slotW + (slotW - barW) / 2}
              y={midY - bh / 2}
              width={barW}
              height={bh}
              rx={barW * 0.35}
              fill={color}
            />
          );
        })}
      </g>
    );
  }

  if (style === 'steps') {
    const count = Math.max(8, Math.round(element.w * 6));
    const stepW = drawW / count;
    const pts: string[] = [];
    for (let i = 0; i < count; i++) {
      const y = midY + (rng() - 0.5) * drawH * 0.85;
      const x0 = padX + i * stepW;
      const x1 = x0 + stepW;
      pts.push(`${x0.toFixed(1)},${y.toFixed(1)} ${x1.toFixed(1)},${y.toFixed(1)}`);
    }
    return (
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth={Math.max(1, baseStroke)}
        strokeLinejoin="miter"
      />
    );
  }

  if (style === 'pulse') {
    const count = Math.max(10, Math.round(element.w * 8));
    const pts: string[] = [];
    for (let i = 0; i <= count; i++) {
      const x = padX + (i / count) * drawW;
      const spike = i % 3 === 0 ? (rng() - 0.5) * drawH * 0.92 : (rng() - 0.5) * drawH * 0.2;
      pts.push(`${x.toFixed(1)},${(midY + spike).toFixed(1)}`);
    }
    return (
      <g>
        <line x1={padX} y1={midY} x2={w - padX} y2={midY} stroke={color} strokeOpacity={0.25} strokeWidth={Math.max(0.75, baseStroke * 0.5)} />
        <polyline
          points={pts.join(' ')}
          fill="none"
          stroke={color}
          strokeWidth={Math.max(1, baseStroke)}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </g>
    );
  }

  // Sine
  const samples = Math.max(24, Math.round(element.w * 16));
  const freq = 1.5 + rng() * 2.5;
  const phase = rng() * Math.PI * 2;
  const pts: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = padX + t * drawW;
    const env = Math.sin(t * Math.PI);
    const y = midY + Math.sin(t * Math.PI * 2 * freq + phase) * (drawH * 0.44) * (0.35 + 0.65 * env);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return (
    <g>
      <line x1={padX} y1={midY} x2={w - padX} y2={midY} stroke={color} strokeOpacity={0.25} strokeWidth={Math.max(0.75, baseStroke * 0.5)} />
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth={Math.max(1, baseStroke * 1.1)}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
});

const ProgressRenderer = memo(function ProgressRenderer({
  element,
  w,
  h,
  color,
  fontFamily,
  baseStroke,
}: {
  element: ElementNode;
  w: number;
  h: number;
  color: string;
  fontFamily: string;
  baseStroke: number;
}) {
  const pct = Math.max(0, Math.min(100, element.props?.progress ?? 68));
  const style = element.props?.progressStyle ?? 'segmented';
  const label = (element.content || 'LOAD').toUpperCase();

  const padX = w * 0.08;
  const innerW = Math.max(12, w - padX * 2);
  const fs = Math.min(w * 0.08, h * 0.22, 16);
  const barY = h * 0.48;
  const barH = Math.max(6, Math.min(h * 0.26, 28));
  const sw = Math.max(0.75, baseStroke * 0.7);

  return (
    <g>
      <text x={padX} y={barY - fs * 0.55} fill={color} fontFamily={fontFamily} fontSize={fs} fontWeight={700} letterSpacing="0.1em">
        {label}
      </text>
      <text x={w - padX} y={barY - fs * 0.55} textAnchor="end" fill={color} fontFamily={fontFamily} fontSize={fs} fontWeight={700}>
        {Math.round(pct)}%
      </text>

      {style === 'segmented' ? (
        (() => {
          const segs = Math.max(8, element.w * 4);
          const gap = Math.max(2, innerW * 0.02);
          const segW = (innerW - gap * (segs - 1)) / segs;
          const activeCount = Math.round((pct / 100) * segs);
          return Array.from({ length: segs }).map((_, i) => (
            <rect
              key={i}
              x={padX + i * (segW + gap)}
              y={barY}
              width={segW}
              height={barH}
              rx={1}
              fill={color}
              fillOpacity={i < activeCount ? 1 : 0.18}
            />
          ));
        })()
      ) : style === 'rail' ? (
        <g>
          <rect x={padX} y={barY + barH * 0.3} width={innerW} height={barH * 0.4} rx={barH * 0.2} fill={color} fillOpacity={0.2} />
          <rect x={padX} y={barY + barH * 0.3} width={(innerW * pct) / 100} height={barH * 0.4} rx={barH * 0.2} fill={color} />
          <circle cx={padX + (innerW * pct) / 100} cy={barY + barH * 0.5} r={barH * 0.42} fill={color} />
        </g>
      ) : (
        <g>
          <rect x={padX} y={barY} width={innerW} height={barH} fill="none" stroke={color} strokeWidth={sw} rx={2} />
          <rect x={padX + sw * 1.5} y={barY + sw * 1.5} width={Math.max(0, (innerW - sw * 3) * (pct / 100))} height={Math.max(2, barH - sw * 3)} fill={color} rx={1} />
        </g>
      )}
    </g>
  );
});

const RadarRenderer = memo(function RadarRenderer({
  element,
  w,
  h,
  color,
  baseStroke,
}: {
  element: ElementNode;
  w: number;
  h: number;
  color: string;
  baseStroke: number;
}) {
  const rng = mulberry32(element.seed);
  const sides = element.props?.axes ?? 6;
  const cx = w / 2;
  const cy = h / 2;
  const radius = Math.min(w, h) * 0.42;
  const sw = Math.max(0.75, baseStroke * 0.65);

  const dataPts: { x: number; y: number }[] = [];
  for (let i = 0; i < sides; i++) {
    const angle = (i / sides) * Math.PI * 2 - Math.PI / 2;
    const r = radius * (0.35 + rng() * 0.62);
    dataPts.push({
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    });
  }

  return (
    <g>
      {[1, 2, 3].map((ring) => {
        const rr = (radius / 3) * ring;
        const pts = Array.from({ length: sides }, (_, i) => {
          const angle = (i / sides) * Math.PI * 2 - Math.PI / 2;
          return `${(cx + Math.cos(angle) * rr).toFixed(1)},${(cy + Math.sin(angle) * rr).toFixed(1)}`;
        }).join(' ');
        return (
          <polygon
            key={ring}
            points={pts}
            fill="none"
            stroke={color}
            strokeOpacity={ring === 3 ? 0.45 : 0.22}
            strokeWidth={sw * 0.75}
          />
        );
      })}
      {Array.from({ length: sides }, (_, i) => {
        const angle = (i / sides) * Math.PI * 2 - Math.PI / 2;
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={cx + Math.cos(angle) * radius}
            y2={cy + Math.sin(angle) * radius}
            stroke={color}
            strokeOpacity={0.2}
            strokeWidth={sw * 0.65}
          />
        );
      })}
      <polygon
        points={dataPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
        fill={color}
        fillOpacity={0.24}
        stroke={color}
        strokeWidth={Math.max(1, baseStroke)}
        strokeLinejoin="round"
      />
      {dataPts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={Math.max(1.5, baseStroke * 1.1)} fill={color} />
      ))}
    </g>
  );
});

const CMYK_STRIP = [
  '#00AEEF',
  '#EC008C',
  '#FFF200',
  '#111111',
  '#E53935',
  '#43A047',
  '#1E88E5',
  '#FFFFFF',
];

const CalibrationRenderer = memo(function CalibrationRenderer({
  element,
  w,
  h,
  color,
  baseStroke,
}: {
  element: ElementNode;
  w: number;
  h: number;
  color: string;
  baseStroke: number;
}) {
  const mode =
    element.props?.calMode ??
    (element.content === 'COLOR' ? 'cmyk' : element.content === 'CROP' ? 'registration' : 'mono');
  const sw = Math.max(0.75, baseStroke * 0.7);

  if (mode === 'cmyk') {
    const pad = Math.min(w, h) * 0.1;
    const drawW = Math.max(8, w - pad * 2);
    const drawH = Math.max(8, h - pad * 2);
    const barW = drawW / CMYK_STRIP.length;
    return (
      <g>
        {CMYK_STRIP.map((c, i) => (
          <rect key={i} x={pad + i * barW} y={pad} width={barW + 0.3} height={drawH} fill={c} />
        ))}
        <rect x={pad} y={pad} width={drawW} height={drawH} fill="none" stroke={color} strokeOpacity={0.4} strokeWidth={sw * 0.7} />
      </g>
    );
  }

  if (mode === 'mono') {
    const bars = 6;
    const pad = Math.min(w, h) * 0.1;
    const drawW = Math.max(8, w - pad * 2);
    const drawH = Math.max(8, h - pad * 2);
    const barW = drawW / bars;
    return (
      <g>
        {Array.from({ length: bars }).map((_, i) => (
          <rect key={i} x={pad + i * barW} y={pad} width={barW + 0.3} height={drawH} fill={color} fillOpacity={(i + 1) / bars} />
        ))}
      </g>
    );
  }

  if (mode === 'hatch') {
    const clipId = `hatch-clip-${element.id}`;
    const pad = Math.min(w, h) * 0.08;
    const drawW = Math.max(8, w - pad * 2);
    const drawH = Math.max(8, h - pad * 2);
    const step = Math.max(8, Math.min(w, h) * 0.12);
    const count = Math.ceil((drawW + drawH) / step) + 2;

    return (
      <g>
        <defs>
          <clipPath id={clipId}>
            <rect x={pad} y={pad} width={drawW} height={drawH} rx={2} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          {Array.from({ length: count }).map((_, i) => {
            const x = pad - drawH + i * step;
            return (
              <line
                key={i}
                x1={x}
                y1={pad + drawH}
                x2={x + drawH}
                y2={pad}
                stroke={color}
                strokeWidth={Math.max(1.2, baseStroke * 1.1)}
              />
            );
          })}
        </g>
        <rect x={pad} y={pad} width={drawW} height={drawH} fill="none" stroke={color} strokeWidth={sw} rx={2} />
      </g>
    );
  }

  // Registration mark
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) * 0.32;
  return (
    <g stroke={color} strokeWidth={sw} fill="none">
      <circle cx={cx} cy={cy} r={r} />
      <circle cx={cx} cy={cy} r={r * 0.45} />
      <line x1={cx - r * 1.38} y1={cy} x2={cx + r * 1.38} y2={cy} />
      <line x1={cx} y1={cy - r * 1.38} x2={cx} y2={cy + r * 1.38} />
      <path d={`M ${cx} ${cy} L ${cx} ${cy - r * 0.45} A ${r * 0.45} ${r * 0.45} 0 0 1 ${cx + r * 0.45} ${cy} Z`} fill={color} stroke="none" />
      <path d={`M ${cx} ${cy} L ${cx} ${cy + r * 0.45} A ${r * 0.45} ${r * 0.45} 0 0 1 ${cx - r * 0.45} ${cy} Z`} fill={color} stroke="none" />
    </g>
  );
});

const HalftoneRenderer = memo(function HalftoneRenderer({
  element,
  w,
  h,
  color,
}: {
  element: ElementNode;
  w: number;
  h: number;
  color: string;
}) {
  const pattern = element.props?.halftonePattern ?? 'radial';
  const baseDensity = element.props?.halftoneDensity ?? 7;
  const pad = Math.min(w, h) * 0.06;
  const drawW = Math.max(8, w - pad * 2);
  const drawH = Math.max(8, h - pad * 2);

  const cols = Math.max(4, Math.round(baseDensity * (element.w / Math.max(1, Math.min(element.w, element.h)))));
  const rows = Math.max(4, Math.round(baseDensity * (element.h / Math.max(1, Math.min(element.w, element.h)))));
  const stepX = drawW / cols;
  const stepY = drawH / rows;
  const maxR = Math.min(stepX, stepY) * 0.42;

  const circles: { cx: number; cy: number; r: number }[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const nx = cols > 1 ? col / (cols - 1) : 0.5;
      const ny = rows > 1 ? row / (rows - 1) : 0.5;
      let weight: number;

      if (pattern === 'radial') {
        const dist = Math.hypot(nx - 0.5, ny - 0.5) / 0.707;
        weight = Math.max(0.08, 1 - dist);
      } else if (pattern === 'wave') {
        weight = 0.5 + 0.45 * Math.sin(nx * Math.PI * 2 + ny * Math.PI * 1.5);
      } else if (pattern === 'diagonal') {
        weight = 0.1 + 0.9 * ((nx + ny) / 2);
      } else {
        weight = 0.1 + 0.9 * noise2D(col * 0.55, row * 0.55, element.seed);
      }

      const r = maxR * Math.max(0.08, Math.min(1, weight));
      circles.push({
        cx: pad + col * stepX + stepX / 2,
        cy: pad + row * stepY + stepY / 2,
        r,
      });
    }
  }

  return (
    <g fill={color}>
      {circles.map((c, i) => (
        <circle key={i} cx={c.cx} cy={c.cy} r={c.r} />
      ))}
    </g>
  );
});

const PixelRenderer = memo(function PixelRenderer({
  element,
  w,
  h,
  color,
}: {
  element: ElementNode;
  w: number;
  h: number;
  color: string;
}) {
  const cols = element.props?.pixelCols ?? 8;
  const rows = element.props?.pixelRows ?? 8;
  const pixels = element.props?.pixels ?? '0'.repeat(cols * rows);

  const side = Math.min(w, h);
  const pad = side * 0.08;
  const drawSize = Math.max(8, side - pad * 2);
  const offsetX = (w - drawSize) / 2;
  const offsetY = (h - drawSize) / 2;
  const cellW = drawSize / cols;
  const cellH = drawSize / rows;
  const gap = Math.min(cellW, cellH) * 0.12;

  const rects: { x: number; y: number; width: number; height: number }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (pixels[r * cols + c] === '1') {
        rects.push({
          x: offsetX + c * cellW + gap / 2,
          y: offsetY + r * cellH + gap / 2,
          width: Math.max(1, cellW - gap),
          height: Math.max(1, cellH - gap),
        });
      }
    }
  }

  return (
    <g fill={color}>
      {rects.map((rc, i) => (
        <rect key={i} x={rc.x} y={rc.y} width={rc.width} height={rc.height} rx={0.8} />
      ))}
    </g>
  );
});

// ─── Main Element Node Renderer ────────────────────────────────

export function ElementContent({
  element,
  rect,
  state,
  dims,
}: {
  element: ElementNode;
  rect: ElementRect;
  state: GridState;
  dims: CanvasDimensions;
}) {
  const scaleFactor = dims.cellSize / 145;
  const baseStroke = Math.max(0.75, state.strokeWidth * scaleFactor);
  const lineStroke = Math.max(0.75, state.lineThickness * scaleFactor);

  const tone = element.tone ?? 'primary';
  const toneColor =
    tone === 'accent' ? state.accentColor : state.primaryColor;
  const toneOpacity = tone === 'muted' ? 0.56 : 1;

  if (element.type === 'line') {
    const isDown = element.content.includes('down');
    const style = element.props?.lineStyle ?? 'solid';
    const dash =
      style === 'dashed'
        ? `${lineStroke * 3.5} ${lineStroke * 2.5}`
        : style === 'dotted'
        ? `0.1 ${lineStroke * 2.6}`
        : undefined;
    return (
      <line
        x1={0}
        y1={isDown ? 0 : rect.height}
        x2={rect.width}
        y2={isDown ? rect.height : 0}
        stroke={toneColor}
        strokeOpacity={toneOpacity}
        strokeWidth={lineStroke}
        strokeDasharray={dash}
        strokeLinecap="round"
      />
    );
  }

  const container = element.container ?? 'none';
  const isFilled = container === 'filled';
  const fg = isFilled ? state.backgroundColor : toneColor;

  const pad =
    container === 'none'
      ? 0
      : container === 'pill'
      ? Math.min(rect.width, rect.height) * 0.14
      : Math.min(rect.width, rect.height) * 0.08;
  const padX =
    container === 'pill'
      ? Math.max(pad, Math.min(rect.width * 0.12, rect.height * 0.25))
      : pad;
  const innerW = Math.max(6, rect.width - padX * 2);
  const innerH = Math.max(6, rect.height - pad * 2);

  const bracketLen = Math.min(rect.width, rect.height) * 0.18;
  const strokeInset = baseStroke * 0.5;
  const rx = Math.min(state.cornerRadius * scaleFactor, Math.min(rect.width, rect.height) / 2);

  return (
    <g opacity={toneOpacity}>
      {/* Container Frame */}
      {container === 'filled' && (
        <rect
          x={0}
          y={0}
          width={rect.width}
          height={rect.height}
          rx={rx}
          fill={toneColor}
        />
      )}
      {container === 'outline' && (
        <rect
          x={strokeInset}
          y={strokeInset}
          width={Math.max(2, rect.width - baseStroke)}
          height={Math.max(2, rect.height - baseStroke)}
          rx={rx}
          fill="none"
          stroke={toneColor}
          strokeWidth={baseStroke * 0.85}
        />
      )}
      {container === 'pill' && (
        <rect
          x={strokeInset}
          y={strokeInset}
          width={Math.max(2, rect.width - baseStroke)}
          height={Math.max(2, rect.height - baseStroke)}
          rx={Math.min(rect.width, rect.height) / 2}
          fill={toneColor}
          fillOpacity={0.08}
          stroke={toneColor}
          strokeWidth={baseStroke * 0.85}
        />
      )}
      {container === 'brackets' && (
        <g
          fill="none"
          stroke={toneColor}
          strokeWidth={baseStroke * 0.9}
          strokeLinecap="square"
        >
          <path d={`M ${strokeInset} ${bracketLen} V ${strokeInset} H ${bracketLen}`} />
          <path d={`M ${rect.width - bracketLen} ${strokeInset} H ${rect.width - strokeInset} V ${bracketLen}`} />
          <path d={`M ${strokeInset} ${rect.height - bracketLen} V ${rect.height - strokeInset} H ${bracketLen}`} />
          <path d={`M ${rect.width - bracketLen} ${rect.height - strokeInset} H ${rect.width - strokeInset} V ${rect.height - bracketLen}`} />
        </g>
      )}

      {/* Inner Content */}
      <g transform={`translate(${padX}, ${pad})`}>
        {element.type === 'icon' && (
          <IconRenderer
            content={element.content}
            w={innerW}
            h={innerH}
            color={fg}
            baseStroke={baseStroke}
            rotation={element.props?.rotation ?? 0}
          />
        )}

        {element.type === 'text' && (
          <TextRenderer
            element={element}
            w={innerW}
            h={innerH}
            color={fg}
            defaultFont={state.fontFamily}
          />
        )}

        {(element.type === 'serial' || element.type === 'geo') && (
          <TextRenderer
            element={{
              ...element,
              props: {
                ...element.props,
                fontOverride: element.props?.fontOverride ?? "'IBM Plex Mono', monospace",
                fontWeight: 600,
              },
            }}
            w={innerW}
            h={innerH}
            color={fg}
            defaultFont={state.fontFamily}
          />
        )}

        {element.type === 'qrcode' && (
          <QrRenderer content={element.content} w={innerW} h={innerH} color={fg} />
        )}

        {element.type === 'barcode' && (
          <BarcodeRenderer
            content={element.content}
            w={innerW}
            h={innerH}
            color={fg}
            fontFamily={state.fontFamily}
            showLabel={element.props?.showLabel !== false}
          />
        )}

        {element.type === 'datum' && (
          <DatumRenderer
            element={element}
            w={innerW}
            h={innerH}
            color={fg}
            fontFamily={state.fontFamily}
            baseStroke={baseStroke}
          />
        )}

        {element.type === 'measurement' && (
          <MeasurementRenderer
            element={element}
            w={innerW}
            h={innerH}
            color={fg}
            fontFamily={state.fontFamily}
            baseStroke={baseStroke}
          />
        )}

        {element.type === 'waveform' && (
          <WaveformRenderer
            element={element}
            w={innerW}
            h={innerH}
            color={fg}
            baseStroke={baseStroke}
          />
        )}

        {element.type === 'progress' && (
          <ProgressRenderer
            element={element}
            w={innerW}
            h={innerH}
            color={fg}
            fontFamily={state.fontFamily}
            baseStroke={baseStroke}
          />
        )}

        {element.type === 'radar' && (
          <RadarRenderer
            element={element}
            w={innerW}
            h={innerH}
            color={fg}
            baseStroke={baseStroke}
          />
        )}

        {element.type === 'calibration' && (
          <CalibrationRenderer
            element={element}
            w={innerW}
            h={innerH}
            color={fg}
            baseStroke={baseStroke}
          />
        )}

        {element.type === 'halftone' && (
          <HalftoneRenderer element={element} w={innerW} h={innerH} color={fg} />
        )}

        {element.type === 'pixel' && (
          <PixelRenderer element={element} w={innerW} h={innerH} color={fg} />
        )}
      </g>
    </g>
  );
}
