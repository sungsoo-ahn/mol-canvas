import type { Molecule, Atom, Bond, AtomStyle, BondStyle } from '@/types';
import { getElementData } from './elements';

let moleculeIdCounter = 0;
let atomIdCounter = 0;
let bondIdCounter = 0;

export function generateMoleculeId(): string {
  return `mol-${++moleculeIdCounter}`;
}

export function generateAtomId(): number {
  return ++atomIdCounter;
}

export function generateBondId(): number {
  return ++bondIdCounter;
}

export function resetIdCounters(): void {
  moleculeIdCounter = 0;
  atomIdCounter = 0;
  bondIdCounter = 0;
}

export function createDefaultAtomStyle(element: string): AtomStyle {
  const data = getElementData(element);
  return {
    color: data.color,
    radius: data.vdwRadius,
    visible: true,
  };
}

export function createDefaultBondStyle(): BondStyle {
  return {
    color: '#AAAAAA',
    radius: 0.1,
    visible: true,
  };
}

export function createAtom(
  element: string,
  position: [number, number, number],
  id?: number
): Atom {
  return {
    id: id ?? generateAtomId(),
    element,
    position,
    properties: {},
    style: createDefaultAtomStyle(element),
  };
}

export function createBond(
  atom1: number,
  atom2: number,
  order: number = 1,
  id?: number
): Bond {
  return {
    id: id ?? generateBondId(),
    atom1,
    atom2,
    order,
    style: createDefaultBondStyle(),
  };
}

export function createMolecule(
  atoms: Atom[],
  bonds: Bond[],
  metadata: Record<string, unknown> = {}
): Molecule {
  return {
    id: generateMoleculeId(),
    atoms,
    bonds,
    metadata,
  };
}

export function centerMolecule(molecule: Molecule): Molecule {
  if (molecule.atoms.length === 0) return molecule;

  // Calculate geometric center
  let cx = 0, cy = 0, cz = 0;
  for (const atom of molecule.atoms) {
    cx += atom.position[0];
    cy += atom.position[1];
    cz += atom.position[2];
  }
  cx /= molecule.atoms.length;
  cy /= molecule.atoms.length;
  cz /= molecule.atoms.length;

  // Translate all atoms
  const centeredAtoms = molecule.atoms.map(atom => ({
    ...atom,
    position: [
      atom.position[0] - cx,
      atom.position[1] - cy,
      atom.position[2] - cz,
    ] as [number, number, number],
  }));

  return {
    ...molecule,
    atoms: centeredAtoms,
  };
}

export function getMoleculeExtent(molecule: Molecule): {
  min: [number, number, number];
  max: [number, number, number];
  center: [number, number, number];
  radius: number;
} {
  if (molecule.atoms.length === 0) {
    return {
      min: [0, 0, 0],
      max: [0, 0, 0],
      center: [0, 0, 0],
      radius: 0,
    };
  }

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (const atom of molecule.atoms) {
    const [x, y, z] = atom.position;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    minZ = Math.min(minZ, z);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
    maxZ = Math.max(maxZ, z);
  }

  const center: [number, number, number] = [
    (minX + maxX) / 2,
    (minY + maxY) / 2,
    (minZ + maxZ) / 2,
  ];

  const radius = Math.sqrt(
    Math.pow(maxX - minX, 2) +
    Math.pow(maxY - minY, 2) +
    Math.pow(maxZ - minZ, 2)
  ) / 2;

  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
    center,
    radius,
  };
}
