import type { TextureType } from '../types/state';

export type TextureDef = {
  id: TextureType;
  label: string;
  url?: string;
  blendMode: GlobalCompositeOperation;
  cssBlendMode: string;
  baseOpacity: number;
};

export const TEXTURE_DEFS: Record<TextureType, TextureDef> = {
  none: {
    id: 'none',
    label: 'Clean',
    blendMode: 'source-over',
    cssBlendMode: 'normal',
    baseOpacity: 0,
  },
  paper: {
    id: 'paper',
    label: 'Paper',
    url: '/textures/paper.png',
    blendMode: 'soft-light',
    cssBlendMode: 'soft-light',
    baseOpacity: 0.65,
  },
  grain: {
    id: 'grain',
    label: 'Grain',
    url: '/textures/grain.gif',
    blendMode: 'overlay',
    cssBlendMode: 'overlay',
    baseOpacity: 0.3,
  },
  foil: {
    id: 'foil',
    label: 'Foil',
    url: '/textures/foil.png',
    blendMode: 'screen',
    cssBlendMode: 'screen',
    baseOpacity: 0.72,
  },
  crt: {
    id: 'crt',
    label: 'CRT',
    blendMode: 'source-over',
    cssBlendMode: 'normal',
    baseOpacity: 0.85,
  },
  aluminum: {
    id: 'aluminum',
    label: 'Aluminum',
    url: '/textures/aluminum.png',
    blendMode: 'overlay',
    cssBlendMode: 'overlay',
    baseOpacity: 0.55,
  },
  stencil: {
    id: 'stencil',
    label: 'Concrete',
    url: '/textures/concrete.png',
    blendMode: 'overlay',
    cssBlendMode: 'overlay',
    baseOpacity: 0.65,
  },
};

export const TEXTURE_LIST: TextureDef[] = Object.values(TEXTURE_DEFS);
