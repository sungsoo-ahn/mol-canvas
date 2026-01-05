import type { Molecule } from '@/types';
import { createAtom, createMolecule, centerMolecule } from './molecule';
import { inferBondsFromDistances } from './bonding';

/**
 * Parse a file and return a Molecule.
 * Auto-detects format based on extension.
 */
export function parseFile(filename: string, content: string): Molecule {
  const ext = filename.split('.').pop()?.toLowerCase();

  switch (ext) {
    case 'xyz':
      return parseXYZ(content);
    case 'pdb':
      return parsePDB(content);
    default:
      throw new Error(`Unsupported file format: ${ext}`);
  }
}

/**
 * Parse XYZ format.
 * Format:
 *   <atom_count>
 *   <comment line>
 *   <element> <x> <y> <z>
 *   ...
 */
export function parseXYZ(content: string): Molecule {
  const lines = content.trim().split('\n');

  if (lines.length < 2) {
    throw new Error('Invalid XYZ file: too few lines');
  }

  const atomCountLine = lines[0]?.trim();
  if (!atomCountLine) {
    throw new Error('Invalid XYZ file: missing atom count');
  }

  const atomCount = parseInt(atomCountLine, 10);
  if (isNaN(atomCount) || atomCount < 0) {
    throw new Error('Invalid XYZ file: invalid atom count');
  }

  const comment = lines[1]?.trim() || '';

  const atoms = [];
  for (let i = 2; i < 2 + atomCount && i < lines.length; i++) {
    const line = lines[i]?.trim();
    if (!line) continue;

    const parts = line.split(/\s+/);
    if (parts.length < 4) {
      console.warn(`Skipping invalid line ${i + 1}: ${line}`);
      continue;
    }

    const element = parts[0] || 'X';
    const x = parseFloat(parts[1] || '0');
    const y = parseFloat(parts[2] || '0');
    const z = parseFloat(parts[3] || '0');

    if (isNaN(x) || isNaN(y) || isNaN(z)) {
      console.warn(`Skipping line with invalid coordinates: ${line}`);
      continue;
    }

    atoms.push(createAtom(element, [x, y, z]));
  }

  const bonds = inferBondsFromDistances(atoms);

  const molecule = createMolecule(atoms, bonds, { comment, format: 'xyz' });
  return centerMolecule(molecule);
}

/**
 * Parse PDB format.
 * Parses ATOM and HETATM records.
 */
export function parsePDB(content: string): Molecule {
  const lines = content.split('\n');
  const atoms = [];
  let title = '';

  for (const line of lines) {
    // Parse TITLE
    if (line.startsWith('TITLE')) {
      title = line.substring(10).trim();
      continue;
    }

    // Parse ATOM and HETATM records
    if (line.startsWith('ATOM') || line.startsWith('HETATM')) {
      // PDB format is fixed-width:
      // Columns 31-38: x coordinate
      // Columns 39-46: y coordinate
      // Columns 47-54: z coordinate
      // Columns 77-78: element symbol (if present)
      // Columns 13-16: atom name (fallback for element)

      const x = parseFloat(line.substring(30, 38).trim());
      const y = parseFloat(line.substring(38, 46).trim());
      const z = parseFloat(line.substring(46, 54).trim());

      if (isNaN(x) || isNaN(y) || isNaN(z)) {
        continue;
      }

      // Try to get element from columns 77-78
      let element = line.substring(76, 78).trim();

      // Fallback: extract from atom name (columns 13-16)
      if (!element) {
        const atomName = line.substring(12, 16).trim();
        element = extractElementFromAtomName(atomName);
      }

      atoms.push(createAtom(element, [x, y, z]));
    }

    // Stop at END or ENDMDL
    if (line.startsWith('END')) {
      break;
    }
  }

  const bonds = inferBondsFromDistances(atoms);

  const molecule = createMolecule(atoms, bonds, { title, format: 'pdb' });
  return centerMolecule(molecule);
}

/**
 * Extract element symbol from PDB atom name.
 * Atom names like "CA", "CB", "N", "O" etc.
 */
function extractElementFromAtomName(atomName: string): string {
  // Remove leading digits and spaces
  const cleaned = atomName.replace(/^[\d\s]+/, '');

  // Common patterns
  if (cleaned.length === 0) return 'X';

  // First character is usually the element
  // But "CA" could be carbon-alpha, not calcium
  const first = cleaned.charAt(0).toUpperCase();
  const second = cleaned.charAt(1)?.toLowerCase() || '';

  // Common two-letter elements in PDB
  const twoLetter = first + second;
  const twoLetterElements = ['CL', 'BR', 'FE', 'ZN', 'CU', 'MG', 'CA', 'NA', 'MN', 'CO', 'NI'];

  // For "CA", "CB", etc. in proteins, these are carbons
  // Only interpret as two-letter element if it's in our list
  // and doesn't look like an amino acid atom name
  if (twoLetterElements.includes(twoLetter.toUpperCase())) {
    // But "CA" in proteins is C-alpha (carbon), not calcium
    // Check if it's followed by a letter (like CAA, CAB)
    if (cleaned.length === 2 && twoLetter !== 'CA') {
      return twoLetter.charAt(0).toUpperCase() + twoLetter.charAt(1).toLowerCase();
    }
  }

  return first;
}

/**
 * Check if content looks like XYZ format.
 */
export function isXYZFormat(content: string): boolean {
  const lines = content.trim().split('\n');
  if (lines.length < 2) return false;

  const firstLine = lines[0]?.trim();
  if (!firstLine) return false;

  const atomCount = parseInt(firstLine, 10);
  return !isNaN(atomCount) && atomCount >= 0;
}

/**
 * Check if content looks like PDB format.
 */
export function isPDBFormat(content: string): boolean {
  const lines = content.trim().split('\n');
  for (const line of lines) {
    if (line.startsWith('ATOM') || line.startsWith('HETATM') || line.startsWith('HEADER')) {
      return true;
    }
  }
  return false;
}

/**
 * Auto-detect format and parse.
 */
export function parseAuto(content: string): Molecule {
  if (isPDBFormat(content)) {
    return parsePDB(content);
  }
  if (isXYZFormat(content)) {
    return parseXYZ(content);
  }
  throw new Error('Could not detect file format');
}
