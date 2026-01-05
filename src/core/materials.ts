import type { MaterialPreset } from '@/types';

export interface MaterialConfig {
  metalness: number;
  roughness: number;
  flatShading?: boolean;
}

export const MATERIAL_PRESETS: Record<MaterialPreset, MaterialConfig> = {
  standard: {
    metalness: 0.1,
    roughness: 0.5,
  },
  glossy: {
    metalness: 0.3,
    roughness: 0.1,
  },
  matte: {
    metalness: 0.0,
    roughness: 1.0,
  },
  metallic: {
    metalness: 0.9,
    roughness: 0.2,
  },
  toon: {
    metalness: 0.0,
    roughness: 0.9,
    flatShading: true,
  },
};

export function getMaterialConfig(preset: MaterialPreset): MaterialConfig {
  return MATERIAL_PRESETS[preset];
}
