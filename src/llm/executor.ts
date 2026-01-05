import { useMoleculeStore } from '@/stores/molecule';
import { useHistoryStore } from '@/stores/history';
import { useStyleStore } from '@/stores/style';
import {
  createAddAtomCommand,
  createDeleteAtomsCommand,
  createMoveAtomCommand,
  createAddBondCommand,
  createDeleteBondCommand,
} from '@/core/commands';
import { calculateDistance } from '@/core/geometry';

interface ToolInput {
  [key: string]: unknown;
}

interface ToolResult {
  success: boolean;
  result?: unknown;
  error?: string;
}

/**
 * Execute a tool call from Claude and return the result
 */
export function executeTool(toolName: string, input: ToolInput): ToolResult {
  const moleculeStore = useMoleculeStore.getState();
  const historyStore = useHistoryStore.getState();
  const molecule = moleculeStore.molecule;

  try {
    switch (toolName) {
      case 'get_molecule_info': {
        if (!molecule) {
          return { success: true, result: { loaded: false, message: 'No molecule is currently loaded' } };
        }

        // Count elements
        const elementCounts: Record<string, number> = {};
        for (const atom of molecule.atoms) {
          elementCounts[atom.element] = (elementCounts[atom.element] || 0) + 1;
        }

        // Count bond orders
        const bondOrderCounts: Record<number, number> = {};
        for (const bond of molecule.bonds) {
          bondOrderCounts[bond.order] = (bondOrderCounts[bond.order] || 0) + 1;
        }

        return {
          success: true,
          result: {
            loaded: true,
            atomCount: molecule.atoms.length,
            bondCount: molecule.bonds.length,
            elements: elementCounts,
            bondOrders: bondOrderCounts,
            selectedAtomIds: Array.from(moleculeStore.selectedAtomIds),
          },
        };
      }

      case 'get_atoms': {
        if (!molecule) {
          return { success: false, error: 'No molecule loaded' };
        }

        const element = input.element as string | undefined;
        const limit = (input.limit as number) || 50;

        let atoms = molecule.atoms;
        if (element) {
          atoms = atoms.filter(a => a.element.toLowerCase() === element.toLowerCase());
        }

        const result = atoms.slice(0, limit).map(a => ({
          id: a.id,
          element: a.element,
          position: a.position,
          isSelected: moleculeStore.selectedAtomIds.has(a.id),
        }));

        return {
          success: true,
          result: {
            atoms: result,
            totalCount: atoms.length,
            returnedCount: result.length,
          },
        };
      }

      case 'get_bonds': {
        if (!molecule) {
          return { success: false, error: 'No molecule loaded' };
        }

        const order = input.order as number | undefined;
        let bonds = molecule.bonds;
        if (order !== undefined) {
          bonds = bonds.filter(b => b.order === order);
        }

        const result = bonds.map(b => ({
          id: b.id,
          atom1: b.atom1,
          atom2: b.atom2,
          order: b.order,
        }));

        return { success: true, result: { bonds: result, count: result.length } };
      }

      case 'add_atom': {
        const element = input.element as string;
        const position = input.position as [number, number, number];

        if (!element || !position || position.length !== 3) {
          return { success: false, error: 'Invalid element or position' };
        }

        const command = createAddAtomCommand(element, position);
        historyStore.execute(command);

        return {
          success: true,
          result: { message: `Added ${element} atom at position [${position.join(', ')}]` },
        };
      }

      case 'delete_atoms': {
        if (!molecule) {
          return { success: false, error: 'No molecule loaded' };
        }

        const atomIds = input.atom_ids as number[];
        if (!atomIds || atomIds.length === 0) {
          return { success: false, error: 'No atom IDs provided' };
        }

        // Validate atom IDs exist
        const validIds = atomIds.filter(id => molecule.atoms.some(a => a.id === id));
        if (validIds.length === 0) {
          return { success: false, error: 'None of the provided atom IDs exist' };
        }

        const command = createDeleteAtomsCommand(validIds);
        historyStore.execute(command);

        return {
          success: true,
          result: { message: `Deleted ${validIds.length} atom(s)`, deletedIds: validIds },
        };
      }

      case 'move_atom': {
        if (!molecule) {
          return { success: false, error: 'No molecule loaded' };
        }

        const atomId = input.atom_id as number;
        const position = input.position as [number, number, number];

        const atom = molecule.atoms.find(a => a.id === atomId);
        if (!atom) {
          return { success: false, error: `Atom with ID ${atomId} not found` };
        }

        const command = createMoveAtomCommand(atomId, atom.position, position);
        historyStore.execute(command);

        return {
          success: true,
          result: { message: `Moved atom ${atomId} to [${position.join(', ')}]` },
        };
      }

      case 'add_bond': {
        if (!molecule) {
          return { success: false, error: 'No molecule loaded' };
        }

        const atom1Id = input.atom1_id as number;
        const atom2Id = input.atom2_id as number;
        const order = (input.order as number) || 1;

        // Validate atoms exist
        const atom1 = molecule.atoms.find(a => a.id === atom1Id);
        const atom2 = molecule.atoms.find(a => a.id === atom2Id);

        if (!atom1 || !atom2) {
          return { success: false, error: 'One or both atoms not found' };
        }

        // Check if bond already exists
        const existingBond = molecule.bonds.find(
          b => (b.atom1 === atom1Id && b.atom2 === atom2Id) ||
               (b.atom1 === atom2Id && b.atom2 === atom1Id)
        );

        if (existingBond) {
          return { success: false, error: `Bond already exists between atoms ${atom1Id} and ${atom2Id}` };
        }

        const command = createAddBondCommand(atom1Id, atom2Id, order);
        historyStore.execute(command);

        const orderName = order === 1 ? 'single' : order === 2 ? 'double' : 'triple';
        return {
          success: true,
          result: { message: `Added ${orderName} bond between atoms ${atom1Id} and ${atom2Id}` },
        };
      }

      case 'delete_bond': {
        if (!molecule) {
          return { success: false, error: 'No molecule loaded' };
        }

        const bondId = input.bond_id as number;
        const bond = molecule.bonds.find(b => b.id === bondId);

        if (!bond) {
          return { success: false, error: `Bond with ID ${bondId} not found` };
        }

        const command = createDeleteBondCommand(bondId);
        historyStore.execute(command);

        return {
          success: true,
          result: { message: `Deleted bond ${bondId}` },
        };
      }

      case 'select_atoms': {
        if (!molecule) {
          return { success: false, error: 'No molecule loaded' };
        }

        const atomIds = input.atom_ids as number[];
        if (!atomIds) {
          return { success: false, error: 'No atom IDs provided' };
        }

        // Clear current selection and select new atoms
        moleculeStore.clearSelection();
        for (const id of atomIds) {
          if (molecule.atoms.some(a => a.id === id)) {
            moleculeStore.selectAtom(id, true);
          }
        }

        return {
          success: true,
          result: { message: `Selected ${atomIds.length} atom(s)` },
        };
      }

      case 'clear_selection': {
        moleculeStore.clearSelection();
        return { success: true, result: { message: 'Selection cleared' } };
      }

      case 'get_distance': {
        if (!molecule) {
          return { success: false, error: 'No molecule loaded' };
        }

        const atom1Id = input.atom1_id as number;
        const atom2Id = input.atom2_id as number;

        const atom1 = molecule.atoms.find(a => a.id === atom1Id);
        const atom2 = molecule.atoms.find(a => a.id === atom2Id);

        if (!atom1 || !atom2) {
          return { success: false, error: 'One or both atoms not found' };
        }

        const distance = calculateDistance(atom1.position, atom2.position);

        return {
          success: true,
          result: {
            atom1: { id: atom1.id, element: atom1.element },
            atom2: { id: atom2.id, element: atom2.element },
            distance: Math.round(distance * 1000) / 1000,
            unit: 'Angstroms',
          },
        };
      }

      // Style control tools
      case 'show_style_panel': {
        const show = input.show as boolean;
        useStyleStore.getState().setShowStylePanel(show);
        return {
          success: true,
          result: { message: show ? 'Style panel is now visible' : 'Style panel is now hidden' },
        };
      }

      case 'set_atom_scale': {
        const scale = input.scale as number;
        if (scale < 0.1 || scale > 2.0) {
          return { success: false, error: 'Atom scale must be between 0.1 and 2.0' };
        }
        useStyleStore.getState().setAtomScale(scale);
        return {
          success: true,
          result: { message: `Atom scale set to ${scale}` },
        };
      }

      case 'set_bond_scale': {
        const scale = input.scale as number;
        if (scale < 0.1 || scale > 3.0) {
          return { success: false, error: 'Bond scale must be between 0.1 and 3.0' };
        }
        useStyleStore.getState().setBondScale(scale);
        return {
          success: true,
          result: { message: `Bond scale set to ${scale}` },
        };
      }

      case 'set_background_color': {
        const color = input.color as string;
        if (!color.match(/^#[0-9A-Fa-f]{6}$/)) {
          return { success: false, error: 'Invalid hex color format. Use #RRGGBB format.' };
        }
        useStyleStore.getState().setBackgroundColor(color);
        return {
          success: true,
          result: { message: `Background color set to ${color}` },
        };
      }

      case 'set_element_color': {
        const element = input.element as string;
        const color = input.color as string;
        if (!color.match(/^#[0-9A-Fa-f]{6}$/)) {
          return { success: false, error: 'Invalid hex color format. Use #RRGGBB format.' };
        }
        useStyleStore.getState().setElementStyle(element, { color });
        return {
          success: true,
          result: { message: `Color for ${element} atoms set to ${color}` },
        };
      }

      default:
        return { success: false, error: `Unknown tool: ${toolName}` };
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Get a summary of the current molecule state for the system prompt
 */
export function getMoleculeContext(): string {
  const moleculeStore = useMoleculeStore.getState();
  const molecule = moleculeStore.molecule;

  if (!molecule) {
    return 'No molecule is currently loaded. The user can load a molecule by dragging and dropping an XYZ or PDB file, or by using the Import button.';
  }

  // Count elements
  const elementCounts: Record<string, number> = {};
  for (const atom of molecule.atoms) {
    elementCounts[atom.element] = (elementCounts[atom.element] || 0) + 1;
  }

  const elementSummary = Object.entries(elementCounts)
    .map(([el, count]) => `${count} ${el}`)
    .join(', ');

  // Count bond types
  const bondCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
  for (const bond of molecule.bonds) {
    bondCounts[bond.order] = (bondCounts[bond.order] || 0) + 1;
  }

  const bondSummary: string[] = [];
  if ((bondCounts[1] ?? 0) > 0) bondSummary.push(`${bondCounts[1]} single`);
  if ((bondCounts[2] ?? 0) > 0) bondSummary.push(`${bondCounts[2]} double`);
  if ((bondCounts[3] ?? 0) > 0) bondSummary.push(`${bondCounts[3]} triple`);

  let context = `Current molecule: ${molecule.atoms.length} atoms (${elementSummary}), ${molecule.bonds.length} bonds`;
  if (bondSummary.length > 0) {
    context += ` (${bondSummary.join(', ')})`;
  }

  if (moleculeStore.selectedAtomIds.size > 0) {
    const selectedIds = Array.from(moleculeStore.selectedAtomIds);
    context += `\nCurrently selected atoms: ${selectedIds.join(', ')}`;
  }

  return context;
}
