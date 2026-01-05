export interface ElementData {
  color: string;
  vdwRadius: number;
  covalentRadius: number;
}

// CPK colors and radii for common elements
export const ELEMENT_DATA: Record<string, ElementData> = {
  H:  { color: '#FFFFFF', vdwRadius: 1.20, covalentRadius: 0.31 },
  He: { color: '#D9FFFF', vdwRadius: 1.40, covalentRadius: 0.28 },
  Li: { color: '#CC80FF', vdwRadius: 1.82, covalentRadius: 1.28 },
  Be: { color: '#C2FF00', vdwRadius: 1.53, covalentRadius: 0.96 },
  B:  { color: '#FFB5B5', vdwRadius: 1.92, covalentRadius: 0.84 },
  C:  { color: '#909090', vdwRadius: 1.70, covalentRadius: 0.76 },
  N:  { color: '#3050F8', vdwRadius: 1.55, covalentRadius: 0.71 },
  O:  { color: '#FF0D0D', vdwRadius: 1.52, covalentRadius: 0.66 },
  F:  { color: '#90E050', vdwRadius: 1.47, covalentRadius: 0.57 },
  Ne: { color: '#B3E3F5', vdwRadius: 1.54, covalentRadius: 0.58 },
  Na: { color: '#AB5CF2', vdwRadius: 2.27, covalentRadius: 1.66 },
  Mg: { color: '#8AFF00', vdwRadius: 1.73, covalentRadius: 1.41 },
  Al: { color: '#BFA6A6', vdwRadius: 1.84, covalentRadius: 1.21 },
  Si: { color: '#F0C8A0', vdwRadius: 2.10, covalentRadius: 1.11 },
  P:  { color: '#FF8000', vdwRadius: 1.80, covalentRadius: 1.07 },
  S:  { color: '#FFFF30', vdwRadius: 1.80, covalentRadius: 1.05 },
  Cl: { color: '#1FF01F', vdwRadius: 1.75, covalentRadius: 1.02 },
  Ar: { color: '#80D1E3', vdwRadius: 1.88, covalentRadius: 1.06 },
  K:  { color: '#8F40D4', vdwRadius: 2.75, covalentRadius: 2.03 },
  Ca: { color: '#3DFF00', vdwRadius: 2.31, covalentRadius: 1.76 },
  Fe: { color: '#E06633', vdwRadius: 2.00, covalentRadius: 1.32 },
  Co: { color: '#F090A0', vdwRadius: 2.00, covalentRadius: 1.26 },
  Ni: { color: '#50D050', vdwRadius: 1.63, covalentRadius: 1.24 },
  Cu: { color: '#C88033', vdwRadius: 1.40, covalentRadius: 1.32 },
  Zn: { color: '#7D80B0', vdwRadius: 1.39, covalentRadius: 1.22 },
  Br: { color: '#A62929', vdwRadius: 1.85, covalentRadius: 1.20 },
  I:  { color: '#940094', vdwRadius: 1.98, covalentRadius: 1.39 },
};

// Default for unknown elements
const DEFAULT_ELEMENT: ElementData = {
  color: '#FF69B4', // Hot pink for unknown
  vdwRadius: 1.50,
  covalentRadius: 0.70,
};

export function getElementData(element: string): ElementData {
  // Try exact match first
  if (ELEMENT_DATA[element]) {
    return ELEMENT_DATA[element];
  }

  // Try capitalizing first letter (common in PDB files)
  const normalized = element.charAt(0).toUpperCase() + element.slice(1).toLowerCase();
  if (ELEMENT_DATA[normalized]) {
    return ELEMENT_DATA[normalized];
  }

  // Try just first letter for single-letter elements
  const first = element.charAt(0).toUpperCase();
  if (ELEMENT_DATA[first]) {
    return ELEMENT_DATA[first];
  }

  return DEFAULT_ELEMENT;
}

export function getElementColor(element: string): string {
  return getElementData(element).color;
}

export function getVdwRadius(element: string): number {
  return getElementData(element).vdwRadius;
}

export function getCovalentRadius(element: string): number {
  return getElementData(element).covalentRadius;
}
