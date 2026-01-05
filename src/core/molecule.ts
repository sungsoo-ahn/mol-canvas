import type { Molecule, Atom, Bond, AtomStyle, BondStyle } from '@/types';
import { getElementData } from './elements';
import { inferBondsFromDistances } from './bonding';

export interface CellParams {
  a: number;
  b: number;
  c: number;
  alpha: number;
  beta: number;
  gamma: number;
}

export interface LatticeVectors {
  va: [number, number, number];
  vb: [number, number, number];
  vc: [number, number, number];
}

/**
 * Calculate lattice vectors from unit cell parameters.
 */
export function cellParamsToLatticeVectors(cell: CellParams): LatticeVectors {
  const { a, b, c, alpha, beta, gamma } = cell;
  const toRadians = (deg: number) => deg * Math.PI / 180;

  const cosAlpha = Math.cos(toRadians(alpha));
  const cosBeta = Math.cos(toRadians(beta));
  const cosGamma = Math.cos(toRadians(gamma));
  const sinGamma = Math.sin(toRadians(gamma));

  // Standard crystallographic convention
  const va: [number, number, number] = [a, 0, 0];

  const vb: [number, number, number] = [
    b * cosGamma,
    b * sinGamma,
    0
  ];

  const v = Math.sqrt(1 - cosAlpha * cosAlpha - cosBeta * cosBeta - cosGamma * cosGamma + 2 * cosAlpha * cosBeta * cosGamma);
  const vc: [number, number, number] = [
    c * cosBeta,
    c * (cosAlpha - cosBeta * cosGamma) / sinGamma,
    c * v / sinGamma
  ];

  return { va, vb, vc };
}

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

/**
 * Create a supercell by replicating atoms along lattice vectors.
 * @param molecule - The original molecule (must have cellParams in metadata)
 * @param na - Number of unit cells along a direction
 * @param nb - Number of unit cells along b direction
 * @param nc - Number of unit cells along c direction
 * @returns A new molecule with replicated atoms
 */
export function createSupercell(
  molecule: Molecule,
  na: number,
  nb: number,
  nc: number
): Molecule {
  const cellParams = molecule.metadata.cellParams as CellParams | undefined;

  if (!cellParams) {
    throw new Error('Cannot create supercell: molecule has no unit cell parameters. Load a CIF file first.');
  }

  // Get lattice vectors
  const { va, vb, vc } = cellParamsToLatticeVectors(cellParams);

  // Replicate atoms
  const newAtoms: Atom[] = [];

  for (let ia = 0; ia < na; ia++) {
    for (let ib = 0; ib < nb; ib++) {
      for (let ic = 0; ic < nc; ic++) {
        // Skip the original cell (0,0,0) if we want to add to existing
        // But for fresh supercell, include all
        const translation: [number, number, number] = [
          ia * va[0] + ib * vb[0] + ic * vc[0],
          ia * va[1] + ib * vb[1] + ic * vc[1],
          ia * va[2] + ib * vb[2] + ic * vc[2],
        ];

        for (const atom of molecule.atoms) {
          const newPosition: [number, number, number] = [
            atom.position[0] + translation[0],
            atom.position[1] + translation[1],
            atom.position[2] + translation[2],
          ];

          newAtoms.push(createAtom(atom.element, newPosition));
        }
      }
    }
  }

  // Infer bonds for the supercell
  const newBonds = inferBondsFromDistances(newAtoms);

  // Create new molecule with updated cell params
  const newCellParams: CellParams = {
    a: cellParams.a * na,
    b: cellParams.b * nb,
    c: cellParams.c * nc,
    alpha: cellParams.alpha,
    beta: cellParams.beta,
    gamma: cellParams.gamma,
  };

  const supercell = createMolecule(newAtoms, newBonds, {
    ...molecule.metadata,
    cellParams: newCellParams,
    supercell: [na, nb, nc],
    originalAtomCount: molecule.atoms.length,
  });

  return centerMolecule(supercell);
}

/**
 * Check if a molecule has unit cell parameters (is a crystal structure).
 */
export function hasCellParams(molecule: Molecule): boolean {
  return molecule.metadata.cellParams !== undefined;
}
