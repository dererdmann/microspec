import type { CompositeType, GridState } from '../types/state';

export type Point2D = [number, number];
/** Four corners in [topLeft, topRight, bottomRight, bottomLeft] order */
export type Quad2D = [Point2D, Point2D, Point2D, Point2D];

export type CompositeId = Exclude<CompositeType, 'none'>;

export type CompositeDof = {
  /** CSS linear-gradient angle in degrees along which focus transitions from sharp (0%) to blurred (100%) */
  angleDeg: number;
  /** Percentage (0..100) where sharp focus starts falling off */
  sharpEndPct: number;
  /** Percentage (0..100) where mid-blur peaks */
  midPct: number;
  /** Percentage (0..100) where full far bokeh is reached */
  farPct: number;
  /** Mid-transition blur radius in 520px preview units (scaled proportionally on export) */
  midBlurPx: number;
  /** Far out-of-focus lens blur radius in 520px preview units */
  farBlurPx: number;
};

export type CompositeAnalogScreen = {
  /** Normalized [0..1] 4-corner quad matching the full recessed glass aperture */
  apertureQuad: Quad2D;
  /** Opacity of fine analog horizontal Fresnel / scanline micro-texture (0..1) */
  scanlineOpacity: number;
  /** Strength of inner recessed ground-glass corner vignette (0..1) */
  vignetteOpacity: number;
  /** Subtle diagonal warm optical glass reflection (0..1) */
  glareOpacity: number;
};

export type CompositeStencilEffects = {
  /** Strength of uneven aerosol hand-pass coverage variation (0..1) */
  unevenness: number;
  /** Fine aerosol overspray speckle density around ink edges (0..1) */
  speckleStrength: number;
  /** Porous concrete micro-pit dry spots breaking through solid ink (0..1) */
  poreBreakthrough: number;
  /** Maximum number of prominent gravity paint drips from heavy-ink zones */
  maxDrips: number;
  /** Overall drip length multiplier */
  dripLengthScale: number;
  /** Wobbly, chewed stencil edge displacement (0..1) */
  edgeRoughness?: number;
  /** Patchy paint creeping under lifted stencil edges (0..1) */
  bleed?: number;
  /** Faint misregistered second coat opacity (0..1) */
  ghostOpacity?: number;
  /** Rain fade streaks and flaked paint chips (0..1) */
  weathering?: number;
};

export type CompositeDef = {
  id: CompositeId;
  label: string;
  subtitle: string;
  imageUrl: string;
  /** Output frame width / height ratio */
  aspectRatio: number;
  /** Full raster export dimensions */
  exportSize: { width: number; height: number };
  /**
   * Normalized [0..1] 4-corner quad on the scene photo representing the printable
   * area lying on the target 3D surface plane: [TL, TR, BR, BL].
   */
  quad: Quad2D;
  /** Natural physical width / height ratio of the target surface quad (defaults to 1) */
  planeAspect?: number;
  /** Vertical bias (0..1) inside the plane quad when fitting wide aspect ratios */
  wideVerticalCenter?: number;
  /** Ink color adaptation and optical blending parameters */
  ink: {
    primaryColor: string;
    accentColor: string;
    /** Used for filled-container knockouts (#FFFFFF for multiply, #000000 for screen) */
    knockoutColor: string;
    opacity: number;
    blendMode: GlobalCompositeOperation;
    cssBlendMode: 'multiply' | 'normal' | 'darken' | 'overlay' | 'screen';
    /** Subtle optical softness in preview px (scaled proportionally on export) */
    blurPx: number;
    /** Faint secondary refraction shadow (dx, dy in 520px preview units) */
    shadowOffset: [number, number];
    shadowBlur: number;
    shadowColor: string;
    /** Optional vintage optical chromatic aberration split in 520px preview units */
    chromaticPx?: number;
    /** Optional matte aerosol stencil overspray mist halo radius in 520px preview units */
    sprayOversprayPx?: number;
    desaturate: boolean;
  };
  /** Optional progressive macro depth-of-field lens blur */
  dof?: CompositeDof;
  /** Optional analog rear-projection screen optics clipped to the viewer aperture */
  analogScreen?: CompositeAnalogScreen;
  /** Optional procedural spray-stencil imperfections (drips, overspray grit, uneven passes) */
  stencilEffects?: CompositeStencilEffects;
  /** Optional subtle specular glass sheen overlaid over the composited graphic */
  glassSheen?: {
    opacity: number;
  };
};

export const COMPOSITE_DEFS: Record<CompositeId, CompositeDef> = {
  'car-window': {
    id: 'car-window',
    label: 'Car Window',
    subtitle: 'Tempered glass ceramic etch',
    imageUrl: '/composites/car-window.jpg',
    aspectRatio: 1,
    exportSize: { width: 2048, height: 2048 },
    // Aligned to the green-tinted automotive side window plane:
    // bottom edge runs parallel to the window beltline (+11.2° slope),
    // clears the door lock pin on the left, and exhibits subtle tumblehome convergence.
    quad: [
      [0.456, 0.312], // TL
      [0.836, 0.385], // TR
      [0.788, 0.764], // BR
      [0.404, 0.686], // BL
    ],
    wideVerticalCenter: 0.56,
    ink: {
      primaryColor: '#17211D',
      accentColor: '#25342E',
      knockoutColor: '#FFFFFF',
      opacity: 0.84,
      blendMode: 'multiply',
      cssBlendMode: 'multiply',
      blurPx: 0.35,
      shadowOffset: [0.9, 1.3],
      shadowBlur: 1.1,
      shadowColor: 'rgba(14, 28, 22, 0.22)',
      desaturate: true,
    },
    glassSheen: {
      opacity: 0.14,
    },
  },
  'pcb-silkscreen': {
    id: 'pcb-silkscreen',
    label: 'PCB Silkscreen',
    subtitle: 'Cobalt solder mask macro DOF',
    imageUrl: '/composites/pcb-silkscreen.jpg',
    aspectRatio: 1,
    exportSize: { width: 2048, height: 2048 },
    // Aligned parallel to the chamfered empty cobalt-blue solder-mask pad,
    // matching the orientation of surrounding silkscreen legends (TP4, GND, 3V3).
    quad: [
      [0.514, 0.291], // TL (North)
      [0.854, 0.428], // TR (East)
      [0.553, 0.721], // BR (South)
      [0.201, 0.553], // BL (West)
    ],
    wideVerticalCenter: 0.5,
    ink: {
      primaryColor: '#EAF3FC',
      accentColor: '#C5DCF2',
      knockoutColor: '#000000',
      opacity: 0.88,
      blendMode: 'screen',
      cssBlendMode: 'screen',
      blurPx: 0.25,
      shadowOffset: [0, 0],
      shadowBlur: 0,
      shadowColor: 'transparent',
      desaturate: true,
    },
    // Matches the macro focal plane: crisp across the lower/middle pad,
    // softly matching the gentle focus falloff near the upper corner (R138/RX/TX).
    dof: {
      angleDeg: 355,
      sharpEndPct: 54,
      midPct: 69,
      farPct: 86,
      midBlurPx: 0.72,
      farBlurPx: 1.45,
    },
  },
  'tshirt-label': {
    id: 'tshirt-label',
    label: 'T-Shirt Label',
    subtitle: 'Woven cotton neck tag print',
    imageUrl: '/composites/tshirt-label.jpg',
    aspectRatio: 1,
    exportSize: { width: 2048, height: 2048 },
    // Aligned cleanly inside the lockstitched perimeter and folded side hems
    // of the natural ecru woven cotton canvas label (~1.66:1 aspect ratio).
    quad: [
      [0.188, 0.465], // TL
      [0.695, 0.279], // TR
      [0.846, 0.574], // BR
      [0.316, 0.775], // BL
    ],
    planeAspect: 1.66,
    wideVerticalCenter: 0.5,
    ink: {
      primaryColor: '#211E1A',
      accentColor: '#3B352E',
      knockoutColor: '#FFFFFF',
      opacity: 0.86,
      blendMode: 'multiply',
      cssBlendMode: 'multiply',
      blurPx: 0.32,
      shadowOffset: [0, 0],
      shadowBlur: 0,
      shadowColor: 'transparent',
      desaturate: true,
    },
  },
  'esper-viewer': {
    id: 'esper-viewer',
    label: 'ESPER Viewer',
    subtitle: 'Analog 35mm optical slide screen',
    imageUrl: '/composites/esper-viewer.jpg',
    aspectRatio: 1,
    exportSize: { width: 2048, height: 2048 },
    // Aligned inside the recessed backlit ground-glass optical screen (~4:3 slide ratio)
    quad: [
      [0.227, 0.285], // TL
      [0.68, 0.359], // TR
      [0.66, 0.711], // BR
      [0.23, 0.631], // BL
    ],
    planeAspect: 1.35,
    wideVerticalCenter: 0.5,
    ink: {
      primaryColor: '#1E150B',
      accentColor: '#442C14',
      knockoutColor: '#FFFFFF',
      opacity: 0.86,
      blendMode: 'multiply',
      cssBlendMode: 'multiply',
      blurPx: 0.52,
      shadowOffset: [0.6, 0.8],
      shadowBlur: 1.4,
      shadowColor: 'rgba(34, 20, 8, 0.24)',
      chromaticPx: 1.35,
      desaturate: true,
    },
    // Subtle focal falloff as the angled glass screen recedes toward the left
    dof: {
      angleDeg: 278,
      sharpEndPct: 48,
      midPct: 68,
      farPct: 86,
      midBlurPx: 1.05,
      farBlurPx: 1.95,
    },
    analogScreen: {
      apertureQuad: [
        [0.19, 0.242],
        [0.722, 0.326],
        [0.7, 0.766],
        [0.194, 0.668],
      ],
      scanlineOpacity: 0.14,
      vignetteOpacity: 0.34,
      glareOpacity: 0.16,
    },
  },
  'concrete-stencil': {
    id: 'concrete-stencil',
    label: 'Concrete Stencil',
    subtitle: 'Aerosol spray on raw concrete wall',
    imageUrl: '/composites/concrete-stencil.jpg',
    aspectRatio: 1,
    exportSize: { width: 2048, height: 2048 },
    // Aligned to the brutalist concrete wall's 1-point vanishing point,
    // centered cleanly between the four recessed formwork tie-rod holes.
    quad: [
      [0.26, 0.24], // TL
      [0.785, 0.298], // TR
      [0.785, 0.666], // BR
      [0.26, 0.73], // BL
    ],
    planeAspect: 1.44,
    wideVerticalCenter: 0.5,
    ink: {
      primaryColor: '#161718',
      accentColor: '#2A2C2F',
      knockoutColor: '#FFFFFF',
      opacity: 0.88,
      blendMode: 'multiply',
      cssBlendMode: 'multiply',
      blurPx: 0.3,
      shadowOffset: [0, 0],
      shadowBlur: 0,
      shadowColor: 'transparent',
      sprayOversprayPx: 1.4,
      desaturate: true,
    },
    stencilEffects: {
      unevenness: 0.6,
      speckleStrength: 0.85,
      poreBreakthrough: 0.6,
      maxDrips: 12,
      dripLengthScale: 1.1,
      edgeRoughness: 0.75,
      bleed: 0.6,
      ghostOpacity: 0.14,
      weathering: 0.42,
    },
    // Subtle 35mm optical recession as the oblique concrete wall angles away to the right
    dof: {
      angleDeg: 90,
      sharpEndPct: 55,
      midPct: 78,
      farPct: 96,
      midBlurPx: 0.65,
      farBlurPx: 1.05,
    },
  },
};

export const COMPOSITE_LIST: CompositeDef[] = Object.values(COMPOSITE_DEFS);

export function getCompositeDef(
  composite: CompositeType | undefined
): CompositeDef | null {
  if (!composite || composite === 'none') return null;
  return COMPOSITE_DEFS[composite] ?? null;
}

/**
 * Produces the color-adapted GridState for rendering a micrographic onto a composite surface:
 * strips crop marks and grid guides, and adapts ink tones to match the target material.
 */
export function buildCompositeGraphicState(
  state: GridState,
  def: CompositeDef
): GridState {
  return {
    ...state,
    primaryColor: def.ink.primaryColor,
    accentColor: def.ink.accentColor,
    backgroundColor: def.ink.knockoutColor,
    texture: 'none',
    showCropMarks: false,
    gridVariant: 'none',
  };
}
