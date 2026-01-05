import type { Atom, Bond } from '@/types';
import { getCovalentRadius } from './elements';
import { calculateDistance } from './geometry';
import { createBond } from './molecule';

/**
 * Infer bonds between atoms based on interatomic distances.
 * Uses covalent radii with a tolerance factor.
 */
export function inferBondsFromDistances(
  atoms: Atom[],
  tolerance: number = 1.3
): Bond[] {
  const bonds: Bond[] = [];

  for (let i = 0; i < atoms.length; i++) {
    const atom1 = atoms[i];
    if (!atom1) continue;

    for (let j = i + 1; j < atoms.length; j++) {
      const atom2 = atoms[j];
      if (!atom2) continue;

      // Calculate maximum expected bond length
      const r1 = getCovalentRadius(atom1.element);
      const r2 = getCovalentRadius(atom2.element);
      const maxBondLength = (r1 + r2) * tolerance;

      // Calculate actual distance
      const distance = calculateDistance(atom1.position, atom2.position);

      if (distance <= maxBondLength && distance > 0.4) {
        // Estimate bond order based on distance
        const order = estimateBondOrder(
          atom1.element,
          atom2.element,
          distance
        );
        bonds.push(createBond(atom1.id, atom2.id, order));
      }
    }
  }

  return bonds;
}

/**
 * Estimate bond order based on element types and distance.
 * This is a simple heuristic - for accurate bond orders, use RDKit.
 */
function estimateBondOrder(
  element1: string,
  element2: string,
  distance: number
): number {
  const r1 = getCovalentRadius(element1);
  const r2 = getCovalentRadius(element2);
  const singleBondLength = r1 + r2;

  // Very rough heuristic:
  // - If distance < 85% of single bond length, likely double/triple
  // - Otherwise single bond
  const ratio = distance / singleBondLength;

  if (ratio < 0.75) {
    return 3; // Triple bond
  } else if (ratio < 0.85) {
    return 2; // Double bond
  }
  return 1; // Single bond
}

/**
 * Check if two atoms are likely bonded.
 */
export function areBonded(
  atom1: Atom,
  atom2: Atom,
  tolerance: number = 1.3
): boolean {
  const r1 = getCovalentRadius(atom1.element);
  const r2 = getCovalentRadius(atom2.element);
  const maxBondLength = (r1 + r2) * tolerance;
  const distance = calculateDistance(atom1.position, atom2.position);
  return distance <= maxBondLength && distance > 0.4;
}
