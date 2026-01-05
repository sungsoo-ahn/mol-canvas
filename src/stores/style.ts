import { create } from 'zustand';
import type { AtomStyle, BondStyle, RenderMode, StylePreset } from '@/types';

interface StyleState {
  elementStyles: Record<string, Partial<AtomStyle>>;
  defaultBondStyle: Partial<BondStyle>;
  renderMode: RenderMode;
  backgroundColor: string;
  atomScale: number;
  bondScale: number;
  selectedElement: string;
  showStylePanel: boolean;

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
  loadPreset: (preset: StylePreset) => void;
  savePreset: (name: string) => StylePreset;
  resetStyles: () => void;
}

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
