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
    case 'cif':
      return parseCIF(content);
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
 * Parse CIF (Crystallographic Information File) format.
 * Handles fractional coordinates and unit cell conversion.
 */
export function parseCIF(content: string): Molecule {
  const lines = content.split('\n');

  // Parse unit cell parameters
  let a = 1, b = 1, c = 1;
  let alpha = 90, beta = 90, gamma = 90;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('_cell_length_a')) {
      a = parseFloat(trimmed.split(/\s+/)[1] || '1');
    } else if (trimmed.startsWith('_cell_length_b')) {
      b = parseFloat(trimmed.split(/\s+/)[1] || '1');
    } else if (trimmed.startsWith('_cell_length_c')) {
      c = parseFloat(trimmed.split(/\s+/)[1] || '1');
    } else if (trimmed.startsWith('_cell_angle_alpha')) {
      alpha = parseFloat(trimmed.split(/\s+/)[1] || '90');
    } else if (trimmed.startsWith('_cell_angle_beta')) {
      beta = parseFloat(trimmed.split(/\s+/)[1] || '90');
    } else if (trimmed.startsWith('_cell_angle_gamma')) {
      gamma = parseFloat(trimmed.split(/\s+/)[1] || '90');
    }
  }

  // Build transformation matrix from fractional to Cartesian coordinates
  const toRadians = (deg: number) => deg * Math.PI / 180;
  const cosAlpha = Math.cos(toRadians(alpha));
  const cosBeta = Math.cos(toRadians(beta));
  const cosGamma = Math.cos(toRadians(gamma));
  const sinGamma = Math.sin(toRadians(gamma));

  // Transformation matrix components
  const v = Math.sqrt(1 - cosAlpha * cosAlpha - cosBeta * cosBeta - cosGamma * cosGamma + 2 * cosAlpha * cosBeta * cosGamma);

  // Find atom loop columns
  let inAtomLoop = false;
  let columnOrder: string[] = [];
  const atomData: { element: string; fract: [number, number, number] }[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i]?.trim() || '';

    // Detect start of atom_site loop
    if (line === 'loop_') {
      // Check if next lines contain atom_site columns
      const nextLines: string[] = [];
      let j = i + 1;
      while (j < lines.length && (lines[j]?.trim().startsWith('_atom_site') || lines[j]?.trim() === '')) {
        if (lines[j]?.trim().startsWith('_atom_site')) {
          nextLines.push(lines[j]?.trim() || '');
        }
        j++;
      }

      if (nextLines.some(l => l.includes('_atom_site_fract'))) {
        inAtomLoop = true;
        columnOrder = nextLines.map(l => l.replace('_atom_site_', ''));
        i = j;
        continue;
      }
    }

    // Parse atom data rows
    if (inAtomLoop) {
      // Check if we've left the loop (new section or empty line followed by non-data)
      if (line === '' || line.startsWith('_') || line === 'loop_') {
        inAtomLoop = false;
        i++;
        continue;
      }

      const parts = line.split(/\s+/);
      if (parts.length >= columnOrder.length) {
        const getValue = (colName: string): string => {
          const idx = columnOrder.indexOf(colName);
          return idx >= 0 ? (parts[idx] || '') : '';
        };

        const element = getValue('type_symbol') || getValue('label')?.replace(/\d+/g, '') || 'X';
        const fractX = parseFloat(getValue('fract_x') || '0');
        const fractY = parseFloat(getValue('fract_y') || '0');
        const fractZ = parseFloat(getValue('fract_z') || '0');

        if (!isNaN(fractX) && !isNaN(fractY) && !isNaN(fractZ)) {
          atomData.push({
            element: element.charAt(0).toUpperCase() + element.slice(1).toLowerCase(),
            fract: [fractX, fractY, fractZ],
          });
        }
      }
    }

    i++;
  }

  // Convert fractional to Cartesian coordinates
  const atoms = atomData.map(atom => {
    const [fx, fy, fz] = atom.fract;

    // Standard crystallographic transformation
    const x = a * fx + b * cosGamma * fy + c * cosBeta * fz;
    const y = b * sinGamma * fy + c * (cosAlpha - cosBeta * cosGamma) / sinGamma * fz;
    const z = c * v / sinGamma * fz;

    return createAtom(atom.element, [x, y, z]);
  });

  if (atoms.length === 0) {
    throw new Error('No atoms found in CIF file');
  }

  const bonds = inferBondsFromDistances(atoms);

  const molecule = createMolecule(atoms, bonds, { format: 'cif', cellParams: { a, b, c, alpha, beta, gamma } });
  return centerMolecule(molecule);
}

/**
 * Check if content looks like CIF format.
 */
export function isCIFFormat(content: string): boolean {
  const lines = content.trim().split('\n');
  for (const line of lines) {
    if (line.startsWith('data_') || line.includes('_cell_length') || line.includes('_atom_site')) {
      return true;
    }
  }
  return false;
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
  if (isCIFFormat(content)) {
    return parseCIF(content);
  }
  if (isXYZFormat(content)) {
    return parseXYZ(content);
  }
  throw new Error('Could not detect file format');
}
