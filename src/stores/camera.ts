import { create } from 'zustand';

export type RotationAxis = 'x' | 'y' | 'z' | null;

interface CameraState {
  activeRotationAxis: RotationAxis;
  setActiveRotationAxis: (axis: RotationAxis) => void;
}

export const useCameraStore = create<CameraState>((set) => ({
  activeRotationAxis: null,
  setActiveRotationAxis: (axis) => set({ activeRotationAxis: axis }),
}));
