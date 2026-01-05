export interface Molecule {
  id: string;
  atoms: Atom[];
  bonds: Bond[];
  metadata: Record<string, unknown>;
}

export interface Atom {
  id: number;
  element: string;
  position: [number, number, number];
  properties: AtomProperties;
  style: AtomStyle;
}

export interface AtomProperties {
  charge?: number;
  force?: [number, number, number];
  [key: string]: unknown;
}

export interface AtomStyle {
  color: string;
  radius: number;
  label?: string;
  visible: boolean;
}

export interface Bond {
  id: number;
  atom1: number;
  atom2: number;
  order: number;
  style: BondStyle;
}

export interface BondStyle {
  color: string;
  radius: number;
  visible: boolean;
}

export type RenderMode = 'ball-and-stick' | 'stick' | 'space-filling' | 'wireframe';

export type MaterialPreset = 'standard' | 'glossy' | 'matte' | 'metallic' | 'toon';

export interface StylePreset {
  name: string;
  elementStyles: Record<string, Partial<AtomStyle>>;
  defaultBondStyle: Partial<BondStyle>;
  renderMode: RenderMode;
  backgroundColor: string;
}
