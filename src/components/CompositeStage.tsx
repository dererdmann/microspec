import { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GridState } from '../types/state';
import type { CompositeDef } from '../data/composites';
import { getCanvasDimensions } from '../logic/gridEngine';
import {
  fitAspectInPlaneQuad,
  homographyToCssMatrix3d,
  scaleQuad,
} from '../logic/perspectiveMath';
import { exportSvgStringWithFonts } from '../logic/exportPipeline';
import {
  applyGraffitiStencilEffects,
  computeStencilSeed,
} from '../logic/stencilProcessor';
import { SvgCanvas } from './SvgCanvas';

const NOOP = () => {};
const STENCIL_DRIP_OVERFLOW = 0.14;

type CompositeStageProps = {
  composite: CompositeDef;
  graphicState: GridState;
  frameWidth: number;
  frameHeight: number;
};

function buildFilter(
  blurPx: number,
  scale: number,
  ink: CompositeDef['ink']
): string {
  const parts: string[] = [];
  if (ink.desaturate) parts.push('grayscale(1)');
  if (blurPx > 0) parts.push(`blur(${(blurPx * scale).toFixed(2)}px)`);
  if (
    ink.shadowBlur > 0 ||
    ink.shadowOffset[0] !== 0 ||
    ink.shadowOffset[1] !== 0
  ) {
    parts.push(
      `drop-shadow(${(ink.shadowOffset[0] * scale).toFixed(2)}px ${(ink.shadowOffset[1] * scale).toFixed(2)}px ${(ink.shadowBlur * scale).toFixed(2)}px ${ink.shadowColor})`
    );
  }
  if (ink.chromaticPx && ink.chromaticPx > 0) {
    const cx = (ink.chromaticPx * scale).toFixed(2);
    const cy = (ink.chromaticPx * 0.2 * scale).toFixed(2);
    const cb = (ink.chromaticPx * 0.75 * scale).toFixed(2);
    parts.push(
      `drop-shadow(${cx}px ${cy}px ${cb}px rgba(215, 72, 20, 0.34))`,
      `drop-shadow(-${cx}px -${cy}px ${cb}px rgba(26, 160, 170, 0.26))`
    );
  }
  if (ink.sprayOversprayPx && ink.sprayOversprayPx > 0) {
    const tight = (ink.sprayOversprayPx * scale).toFixed(2);
    const outer = (ink.sprayOversprayPx * 2.1 * scale).toFixed(2);
    const dy = (0.4 * scale).toFixed(2);
    parts.push(
      `drop-shadow(0 0 ${tight}px rgba(20, 21, 23, 0.42))`,
      `drop-shadow(0 ${dy}px ${outer}px rgba(20, 21, 23, 0.18))`
    );
  }
  return parts.join(' ');
}

export const CompositeStage = forwardRef<SVGSVGElement, CompositeStageProps>(
  function CompositeStage(
    { composite, graphicState, frameWidth, frameHeight },
    ref
  ) {
    const sourceSvgRef = useRef<SVGSVGElement | null>(null);
    const setSvgRefs = useCallback(
      (node: SVGSVGElement | null) => {
        sourceSvgRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref]
    );

    const dims = useMemo(
      () =>
        getCanvasDimensions({
          gridDensity: graphicState.gridDensity,
          aspectRatio: graphicState.aspectRatio,
          gridSpacing: graphicState.gridSpacing,
          showCropMarks: graphicState.showCropMarks,
        }),
      [
        graphicState.gridDensity,
        graphicState.aspectRatio,
        graphicState.gridSpacing,
        graphicState.showCropMarks,
      ]
    );

    const hasStencilEffects = Boolean(composite.stencilEffects);
    const [stencilImgUrl, setStencilImgUrl] = useState<string | null>(null);
    const activeStencilUrlRef = useRef<string | null>(null);

    // Procedural graffiti stencil processor (gravity drips, overspray grit, uneven passes)
    useEffect(() => {
      const effects = composite.stencilEffects;
      if (!effects) return;

      const svgEl = sourceSvgRef.current;
      if (!svgEl) return;

      let cancelled = false;
      const timer = window.setTimeout(async () => {
        try {
          const maxSide = 740;
          const artScale = maxSide / Math.max(dims.width, dims.height);
          const artW = Math.max(16, Math.round(dims.width * artScale));
          const artH = Math.max(16, Math.round(dims.height * artScale));
          const extraBottom = Math.round(artH * STENCIL_DRIP_OVERFLOW);

          const svgString = await exportSvgStringWithFonts(
            svgEl,
            graphicState,
            false,
            { width: artW, height: artH }
          );
          if (cancelled) return;

          const svgBlob = new Blob([svgString], {
            type: 'image/svg+xml;charset=utf-8',
          });
          const svgUrl = URL.createObjectURL(svgBlob);

          try {
            const img = await new Promise<HTMLImageElement>((resolve, reject) => {
              const el = new Image();
              el.onload = () => resolve(el);
              el.onerror = () => reject(new Error('Failed to load stencil SVG'));
              el.src = svgUrl;
            });
            if (cancelled) return;

            const canvas = document.createElement('canvas');
            canvas.width = artW;
            canvas.height = artH + extraBottom;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            ctx.drawImage(img, 0, 0, artW, artH);

            const seed = computeStencilSeed(graphicState);
            applyGraffitiStencilEffects(
              canvas,
              effects,
              seed,
              composite.ink.primaryColor
            );
            if (cancelled) return;

            const pngBlob = await new Promise<Blob | null>((resolve) =>
              canvas.toBlob(resolve, 'image/png')
            );
            if (cancelled || !pngBlob) return;

            const nextUrl = URL.createObjectURL(pngBlob);
            const prevUrl = activeStencilUrlRef.current;
            activeStencilUrlRef.current = nextUrl;
            setStencilImgUrl(nextUrl);
            if (prevUrl) URL.revokeObjectURL(prevUrl);
          } finally {
            URL.revokeObjectURL(svgUrl);
          }
        } catch {
          // Keep previous or fallback SVG cleanly on transient errors
        }
      }, 24);

      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }, [composite.stencilEffects, composite.ink.primaryColor, graphicState, dims.width, dims.height]);

    // Revoke any active object URL on unmount
    useEffect(() => {
      return () => {
        if (activeStencilUrlRef.current) {
          URL.revokeObjectURL(activeStencilUrlRef.current);
          activeStencilUrlRef.current = null;
        }
      };
    }, []);

    const matrix3d = useMemo(() => {
      const aspect = dims.width / Math.max(1, dims.height);
      const normQuad = fitAspectInPlaneQuad(
        composite.quad,
        aspect,
        composite.wideVerticalCenter ?? 0.5,
        composite.planeAspect ?? 1
      );
      const pxQuad = scaleQuad(normQuad, frameWidth, frameHeight);
      return homographyToCssMatrix3d(dims.width, dims.height, pxQuad);
    }, [
      composite.quad,
      composite.wideVerticalCenter,
      composite.planeAspect,
      dims.width,
      dims.height,
      frameWidth,
      frameHeight,
    ]);

    const unitScale = Math.max(0.45, frameWidth / 520);

    const sharpFilter = useMemo(
      () => buildFilter(composite.ink.blurPx, unitScale, composite.ink),
      [composite.ink, unitScale]
    );

    const dofLayers = useMemo(() => {
      const dof = composite.dof;
      if (!dof) return null;
      const { angleDeg, sharpEndPct, midPct, farPct, midBlurPx, farBlurPx } =
        dof;
      return [
        {
          key: 'sharp',
          isPrimary: true,
          filter: sharpFilter,
          mask: `linear-gradient(${angleDeg}deg, #000 0%, #000 ${sharpEndPct}%, transparent ${midPct}%, transparent 100%)`,
        },
        {
          key: 'mid',
          isPrimary: false,
          filter: buildFilter(midBlurPx, unitScale, composite.ink),
          mask: `linear-gradient(${angleDeg}deg, transparent 0%, transparent ${sharpEndPct}%, #000 ${midPct}%, transparent ${farPct}%, transparent 100%)`,
        },
        {
          key: 'far',
          isPrimary: false,
          filter: buildFilter(farBlurPx, unitScale, composite.ink),
          mask: `linear-gradient(${angleDeg}deg, transparent 0%, transparent ${midPct}%, #000 ${farPct}%, #000 100%)`,
        },
      ];
    }, [composite.dof, composite.ink, sharpFilter, unitScale]);

    const renderPlaneContent = (attachRef: boolean) => {
      if (hasStencilEffects && stencilImgUrl) {
        return (
          <img
            src={stencilImgUrl}
            alt=""
            draggable={false}
            style={{
              width: dims.width,
              height: dims.height * (1 + STENCIL_DRIP_OVERFLOW),
              display: 'block',
              pointerEvents: 'none',
            }}
          />
        );
      }

      return (
        <SvgCanvas
          ref={attachRef ? setSvgRefs : undefined}
          state={graphicState}
          selectedElementId={null}
          targetCell={null}
          isLineDrawingMode={false}
          compositeMode
          onSelectElement={NOOP}
          onSelectEmptyCell={NOOP}
          onMoveElement={NOOP}
          onResizeElement={NOOP}
          onAddLine={NOOP}
        />
      );
    };

    return (
      <div className="composite-stage">
        <img
          src={composite.imageUrl}
          alt={composite.label}
          className="composite-stage__bg"
          draggable={false}
        />

        {/* Hidden live SVG source when procedural stencil rasterization is active */}
        {hasStencilEffects && (
          <div
            className="composite-stage__hidden-source"
            style={{ width: dims.width, height: dims.height }}
            aria-hidden="true"
          >
            <SvgCanvas
              ref={setSvgRefs}
              state={graphicState}
              selectedElementId={null}
              targetCell={null}
              isLineDrawingMode={false}
              compositeMode
              onSelectElement={NOOP}
              onSelectEmptyCell={NOOP}
              onMoveElement={NOOP}
              onResizeElement={NOOP}
              onAddLine={NOOP}
            />
          </div>
        )}

        {dofLayers ? (
          /* Multi-tier progressive macro depth-of-field blended cleanly onto the surface */
          <div
            className="composite-stage__artwork composite-stage__dof-group"
            style={{
              mixBlendMode: composite.ink.cssBlendMode,
              opacity: composite.ink.opacity,
            }}
          >
            {dofLayers.map((layer) => (
              <div
                key={layer.key}
                className="composite-stage__dof-layer"
                style={{
                  maskImage: layer.mask,
                  WebkitMaskImage: layer.mask,
                }}
              >
                <div
                  className="composite-stage__dof-blur"
                  style={{ filter: layer.filter }}
                >
                  <div
                    className="composite-stage__plane"
                    style={{
                      width: dims.width,
                      height: dims.height,
                      transform: matrix3d,
                    }}
                  >
                    {renderPlaneContent(!hasStencilEffects && layer.isPrimary)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Single-layer perspective-warped artwork blended onto the surface */
          <div
            className="composite-stage__artwork"
            style={{
              mixBlendMode: composite.ink.cssBlendMode,
              opacity: composite.ink.opacity,
              filter: sharpFilter,
            }}
          >
            <div
              className="composite-stage__plane"
              style={{
                width: dims.width,
                height: dims.height,
                transform: matrix3d,
              }}
            >
              {renderPlaneContent(!hasStencilEffects)}
            </div>
          </div>
        )}

        {/* Analog rear-projection screen optics clipped strictly to the recessed glass */}
        {composite.analogScreen && (() => {
          const { apertureQuad, scanlineOpacity, vignetteOpacity, glareOpacity } =
            composite.analogScreen;
          const clipPoly = `polygon(${apertureQuad
            .map(([x, y]) => `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`)
            .join(', ')})`;
          return (
            <div
              className="composite-stage__analog-screen"
              style={{ clipPath: clipPoly }}
            >
              <div
                className="composite-stage__analog-scanlines"
                style={{ opacity: scanlineOpacity }}
              />
              <div
                className="composite-stage__analog-vignette"
                style={{ opacity: vignetteOpacity }}
              />
              <div
                className="composite-stage__analog-glare"
                style={{ opacity: glareOpacity }}
              />
            </div>
          );
        })()}

        {/* Subtle specular sheen sweeping across glass composites */}
        {composite.glassSheen && (
          <div
            className="composite-stage__sheen"
            style={{ opacity: composite.glassSheen.opacity }}
          />
        )}
      </div>
    );
  }
);
