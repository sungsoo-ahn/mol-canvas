import { create } from 'zustand';
import type { AtomStyle, BondStyle, RenderMode, MaterialPreset, StylePreset } from '@/types';

export type UITheme = 'light' | 'dark';

interface StyleState {
  elementStyles: Record<string, Partial<AtomStyle>>;
  defaultBondStyle: Partial<BondStyle>;
  renderMode: RenderMode;
  backgroundColor: string;
  atomScale: number;
  bondScale: number;
  selectedElement: string;
  showStylePanel: boolean;

  // Material & effects
  materialPreset: MaterialPreset;
  outlineEnabled: boolean;
  outlineColor: string;
  outlineThickness: number;
  aoEnabled: boolean;
  aoIntensity: number;

  // Lighting
  ambientIntensity: number;
  directionalIntensity: number;
  environmentPreset: 'none' | 'studio' | 'sunset' | 'dawn' | 'night' | 'warehouse' | 'forest' | 'apartment' | 'city';
  environmentIntensity: number;
  unlitMode: boolean;

  // UI Theme
  uiTheme: UITheme;

  // Actions
  setElementStyle: (element: string, style: Partial<AtomStyle>) => void;
  setBondStyle: (style: Partial<BondStyle>) => void;
  setRenderMode: (mode: RenderMode) => void;
  setBackgroundColor: (color: string) => void;
  setAtomScale: (scale: number) => void;
  setBondScale: (scale: number) => void;
  setSelectedElement: (element: string) => void;
  setShowStylePanel: (show: boolean) => void;
  toggleStylePanel: () => void;
  setMaterialPreset: (preset: MaterialPreset) => void;
  setOutlineEnabled: (enabled: boolean) => void;
  setOutlineColor: (color: string) => void;
  setOutlineThickness: (thickness: number) => void;
  setAoEnabled: (enabled: boolean) => void;
  setAoIntensity: (intensity: number) => void;
  setAmbientIntensity: (intensity: number) => void;
  setDirectionalIntensity: (intensity: number) => void;
  setEnvironmentPreset: (preset: 'none' | 'studio' | 'sunset' | 'dawn' | 'night' | 'warehouse' | 'forest' | 'apartment' | 'city') => void;
  setEnvironmentIntensity: (intensity: number) => void;
  setUnlitMode: (enabled: boolean) => void;
  setUITheme: (theme: UITheme) => void;
  toggleUITheme: () => void;
  loadPreset: (preset: StylePreset) => void;
  savePreset: (name: string) => StylePreset;
  resetStyles: () => void;
}

// Get initial theme from localStorage or system preference
const getInitialTheme = (): UITheme => {
  const stored = localStorage.getItem('molcanvas_ui_theme');
  if (stored === 'light' || stored === 'dark') return stored;
  // Check system preference
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
};

const defaultState = {
  elementStyles: {} as Record<string, Partial<AtomStyle>>,
  defaultBondStyle: {
    color: '#AAAAAA',
    radius: 0.1,
    visible: true,
  } as Partial<BondStyle>,
  renderMode: 'ball-and-stick' as RenderMode,
  backgroundColor: '#1a1a2e',
  atomScale: 0.4,
  bondScale: 1.0,
  selectedElement: 'C',
  showStylePanel: false,
  materialPreset: 'standard' as MaterialPreset,
  outlineEnabled: false,
  outlineColor: '#000000',
  outlineThickness: 1.0,
  aoEnabled: false,
  aoIntensity: 1.0,
  ambientIntensity: 0.6,
  directionalIntensity: 0.8,
  environmentPreset: 'none' as const,
  environmentIntensity: 1.0,
  unlitMode: false,
  uiTheme: getInitialTheme(),
};

export const useStyleStore = create<StyleState>((set, get) => ({
  ...defaultState,

  setElementStyle: (element, style) => set((state) => ({
    elementStyles: {
      ...state.elementStyles,
      [element]: { ...state.elementStyles[element], ...style },
    },
  })),

  setBondStyle: (style) => set((state) => ({
    defaultBondStyle: { ...state.defaultBondStyle, ...style },
  })),

  setRenderMode: (mode) => set({ renderMode: mode }),

  setBackgroundColor: (color) => set({ backgroundColor: color }),

  setAtomScale: (scale) => set({ atomScale: scale }),

  setBondScale: (scale) => set({ bondScale: scale }),

  setSelectedElement: (element) => set({ selectedElement: element }),

  setShowStylePanel: (show) => set({ showStylePanel: show }),

  toggleStylePanel: () => set((state) => ({ showStylePanel: !state.showStylePanel })),

  setMaterialPreset: (preset) => set({ materialPreset: preset }),

  setOutlineEnabled: (enabled) => set({ outlineEnabled: enabled }),

  setOutlineColor: (color) => set({ outlineColor: color }),

  setOutlineThickness: (thickness) => set({ outlineThickness: thickness }),

  setAoEnabled: (enabled) => set({ aoEnabled: enabled }),

  setAoIntensity: (intensity) => set({ aoIntensity: intensity }),

  setAmbientIntensity: (intensity) => set({ ambientIntensity: intensity }),

  setDirectionalIntensity: (intensity) => set({ directionalIntensity: intensity }),

  setEnvironmentPreset: (preset) => set({ environmentPreset: preset }),

  setEnvironmentIntensity: (intensity) => set({ environmentIntensity: intensity }),

  setUnlitMode: (enabled) => set({ unlitMode: enabled }),

  setUITheme: (theme) => {
    localStorage.setItem('molcanvas_ui_theme', theme);
    set({ uiTheme: theme });
  },

  toggleUITheme: () => {
    const newTheme = get().uiTheme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('molcanvas_ui_theme', newTheme);
    set({ uiTheme: newTheme });
  },

  loadPreset: (preset) => set({
    elementStyles: preset.elementStyles,
    defaultBondStyle: preset.defaultBondStyle,
    renderMode: preset.renderMode,
    backgroundColor: preset.backgroundColor,
  }),

  savePreset: (name) => {
    const state = get();
    return {
      name,
      elementStyles: state.elementStyles,
      defaultBondStyle: state.defaultBondStyle,
      renderMode: state.renderMode,
      backgroundColor: state.backgroundColor,
    };
  },

  resetStyles: () => set(defaultState),
}));
