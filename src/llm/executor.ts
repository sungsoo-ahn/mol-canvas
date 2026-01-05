import { useMoleculeStore } from '@/stores/molecule';
import { useHistoryStore } from '@/stores/history';
import { useStyleStore } from '@/stores/style';
import {
  createAddAtomCommand,
  createDeleteAtomsCommand,
  createMoveAtomCommand,
  createAddBondCommand,
  createDeleteBondCommand,
  createRotateAtomsCommand,
  createSupercellCommand,
  createCodeExecutionCommand,
} from '@/core/commands';
import { executeCode, validateCode } from '@/core/codeExecutor';
import { calculateDistance, calculateCentroid } from '@/core/geometry';
import type { RenderMode, MaterialPreset } from '@/types';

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

      case 'get_style_info': {
        const styleStore = useStyleStore.getState();
        return {
          success: true,
          result: {
            renderMode: styleStore.renderMode,
            materialPreset: styleStore.materialPreset,
            atomScale: styleStore.atomScale,
            bondScale: styleStore.bondScale,
            backgroundColor: styleStore.backgroundColor,
            outlineEnabled: styleStore.outlineEnabled,
            outlineColor: styleStore.outlineColor,
            outlineThickness: styleStore.outlineThickness,
            aoEnabled: styleStore.aoEnabled,
            aoIntensity: styleStore.aoIntensity,
            ambientIntensity: styleStore.ambientIntensity,
            directionalIntensity: styleStore.directionalIntensity,
            environmentPreset: styleStore.environmentPreset,
            environmentIntensity: styleStore.environmentIntensity,
            unlitMode: styleStore.unlitMode,
          },
        };
      }

      case 'set_render_mode': {
        const mode = input.mode as RenderMode;
        const validModes: RenderMode[] = ['ball-and-stick', 'stick', 'space-filling', 'wireframe'];
        if (!validModes.includes(mode)) {
          return { success: false, error: `Invalid render mode. Must be one of: ${validModes.join(', ')}` };
        }
        useStyleStore.getState().setRenderMode(mode);
        return {
          success: true,
          result: { message: `Render mode set to ${mode}` },
        };
      }

      case 'set_material_preset': {
        const preset = input.preset as MaterialPreset;
        const validPresets: MaterialPreset[] = ['standard', 'glossy', 'matte', 'metallic', 'toon'];
        if (!validPresets.includes(preset)) {
          return { success: false, error: `Invalid material preset. Must be one of: ${validPresets.join(', ')}` };
        }
        useStyleStore.getState().setMaterialPreset(preset);
        return {
          success: true,
          result: { message: `Material preset set to ${preset}` },
        };
      }

      case 'set_outline': {
        const styleStore = useStyleStore.getState();
        const enabled = input.enabled as boolean;

        styleStore.setOutlineEnabled(enabled);

        if (enabled) {
          if (input.color !== undefined) {
            const color = input.color as string;
            if (!color.match(/^#[0-9A-Fa-f]{6}$/)) {
              return { success: false, error: 'Invalid hex color format. Use #RRGGBB format.' };
            }
            styleStore.setOutlineColor(color);
          }
          if (input.thickness !== undefined) {
            const thickness = input.thickness as number;
            if (thickness < 0.5 || thickness > 20) {
              return { success: false, error: 'Outline thickness must be between 0.5 and 20' };
            }
            styleStore.setOutlineThickness(thickness);
          }
        }

        return {
          success: true,
          result: { message: enabled ? 'Outlines enabled' : 'Outlines disabled' },
        };
      }

      case 'set_ambient_occlusion': {
        const styleStore = useStyleStore.getState();
        const enabled = input.enabled as boolean;

        styleStore.setAoEnabled(enabled);

        if (enabled && input.intensity !== undefined) {
          const intensity = input.intensity as number;
          if (intensity < 0.1 || intensity > 3.0) {
            return { success: false, error: 'AO intensity must be between 0.1 and 3.0' };
          }
          styleStore.setAoIntensity(intensity);
        }

        return {
          success: true,
          result: { message: enabled ? 'Ambient occlusion enabled' : 'Ambient occlusion disabled' },
        };
      }

      case 'set_lighting': {
        const styleStore = useStyleStore.getState();

        if (input.ambient_intensity !== undefined) {
          const intensity = input.ambient_intensity as number;
          if (intensity < 0 || intensity > 2.0) {
            return { success: false, error: 'Ambient intensity must be between 0 and 2.0' };
          }
          styleStore.setAmbientIntensity(intensity);
        }

        if (input.directional_intensity !== undefined) {
          const intensity = input.directional_intensity as number;
          if (intensity < 0 || intensity > 2.0) {
            return { success: false, error: 'Directional intensity must be between 0 and 2.0' };
          }
          styleStore.setDirectionalIntensity(intensity);
        }

        return {
          success: true,
          result: { message: 'Lighting settings updated' },
        };
      }

      case 'set_environment_map': {
        const styleStore = useStyleStore.getState();
        const preset = input.preset as 'none' | 'studio' | 'sunset' | 'dawn' | 'night' | 'warehouse' | 'forest' | 'apartment' | 'city';
        const validPresets = ['none', 'studio', 'sunset', 'dawn', 'night', 'warehouse', 'forest', 'apartment', 'city'];

        if (!validPresets.includes(preset)) {
          return { success: false, error: `Invalid environment preset. Must be one of: ${validPresets.join(', ')}` };
        }

        styleStore.setEnvironmentPreset(preset);

        if (input.intensity !== undefined) {
          const intensity = input.intensity as number;
          if (intensity < 0 || intensity > 3.0) {
            return { success: false, error: 'Environment intensity must be between 0 and 3.0' };
          }
          styleStore.setEnvironmentIntensity(intensity);
        }

        return {
          success: true,
          result: { message: preset === 'none' ? 'Environment map disabled' : `Environment map set to ${preset}` },
        };
      }

      case 'set_unlit_mode': {
        const enabled = input.enabled as boolean;
        useStyleStore.getState().setUnlitMode(enabled);
        return {
          success: true,
          result: { message: enabled ? 'Unlit mode enabled (no shading)' : 'Unlit mode disabled (normal lighting)' },
        };
      }

      case 'rotate_selected_atoms': {
        if (!molecule) {
          return { success: false, error: 'No molecule loaded' };
        }

        const selectedIds = Array.from(moleculeStore.selectedAtomIds);
        if (selectedIds.length === 0) {
          return { success: false, error: 'No atoms selected. Select atoms first using select_atoms.' };
        }

        const axis = input.axis as 'x' | 'y' | 'z';
        const angleDegrees = input.angle as number;
        const angleRadians = (angleDegrees * Math.PI) / 180;

        // Get selected atoms
        const selectedAtoms = molecule.atoms.filter(a => selectedIds.includes(a.id));
        const positions = selectedAtoms.map(a => a.position);

        // Calculate centroid
        const centroid = calculateCentroid(positions);

        // Define axis vector
        const axisVector: [number, number, number] =
          axis === 'x' ? [1, 0, 0] :
          axis === 'y' ? [0, 1, 0] :
          [0, 0, 1];

        // Store old positions for undo
        const oldPositions = new Map<number, [number, number, number]>();
        for (const atom of selectedAtoms) {
          oldPositions.set(atom.id, [...atom.position] as [number, number, number]);
        }

        // Execute rotation with undo support
        const command = createRotateAtomsCommand(
          selectedIds,
          centroid,
          axisVector,
          angleRadians,
          oldPositions
        );
        historyStore.execute(command);

        return {
          success: true,
          result: {
            message: `Rotated ${selectedIds.length} atom(s) by ${angleDegrees}° around ${axis.toUpperCase()} axis`,
            rotatedAtomIds: selectedIds,
          },
        };
      }

      case 'create_supercell': {
        if (!molecule) {
          return { success: false, error: 'No molecule loaded' };
        }

        if (!moleculeStore.isCrystalStructure()) {
          return { success: false, error: 'Cannot create supercell: the current molecule is not a crystal structure. Load a CIF file with unit cell parameters first.' };
        }

        const na = input.na as number;
        const nb = input.nb as number;
        const nc = input.nc as number;

        if (na < 1 || na > 10 || nb < 1 || nb > 10 || nc < 1 || nc > 10) {
          return { success: false, error: 'Supercell dimensions must be between 1 and 10' };
        }

        if (na === 1 && nb === 1 && nc === 1) {
          return { success: false, error: 'Supercell dimensions (1×1×1) would not change the structure' };
        }

        const originalAtomCount = molecule.atoms.length;

        // Use command for undo support
        const command = createSupercellCommand(na, nb, nc);
        historyStore.execute(command);

        const newMolecule = useMoleculeStore.getState().molecule;
        const newAtomCount = newMolecule?.atoms.length ?? 0;

        return {
          success: true,
          result: {
            message: `Created ${na}×${nb}×${nc} supercell. Expanded from ${originalAtomCount} to ${newAtomCount} atoms.`,
            dimensions: { a: na, b: nb, c: nc },
            originalAtomCount,
            newAtomCount,
          },
        };
      }

      case 'execute_code': {
        if (!molecule) {
          return { success: false, error: 'No molecule loaded' };
        }

        const code = input.code as string;
        const description = input.description as string || 'Code execution';

        if (!code) {
          return { success: false, error: 'No code provided' };
        }

        // Validate code first
        const validation = validateCode(code);
        if (!validation.valid) {
          return { success: false, error: validation.error };
        }

        // Execute the code
        const result = executeCode(code, {
          molecule,
          selectedAtomIds: Array.from(moleculeStore.selectedAtomIds),
        });

        if (!result.success) {
          return {
            success: false,
            error: result.error,
            result: { logs: result.logs },
          };
        }

        // Apply the changes via command (for undo support)
        if (result.molecule) {
          const command = createCodeExecutionCommand(result.molecule, description);
          historyStore.execute(command);
        }

        return {
          success: true,
          result: {
            message: result.message,
            logs: result.logs,
            atomCount: result.molecule?.atoms.length,
          },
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
  const styleStore = useStyleStore.getState();
  const molecule = moleculeStore.molecule;

  const lines: string[] = [];

  // Molecule info
  if (!molecule) {
    lines.push('No molecule is currently loaded. The user can load a molecule by dragging and dropping an XYZ, PDB, or CIF file, or by using the Import button.');
  } else {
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

    let moleculeInfo = `Molecule: ${molecule.atoms.length} atoms (${elementSummary}), ${molecule.bonds.length} bonds`;
    if (bondSummary.length > 0) {
      moleculeInfo += ` (${bondSummary.join(', ')})`;
    }
    lines.push(moleculeInfo);

    // Crystal structure info
    if (moleculeStore.isCrystalStructure()) {
      const cellParams = molecule.metadata.cellParams as { a: number; b: number; c: number; alpha: number; beta: number; gamma: number } | undefined;
      if (cellParams) {
        lines.push(`Crystal structure with unit cell: a=${cellParams.a.toFixed(2)}Å, b=${cellParams.b.toFixed(2)}Å, c=${cellParams.c.toFixed(2)}Å, α=${cellParams.alpha.toFixed(1)}°, β=${cellParams.beta.toFixed(1)}°, γ=${cellParams.gamma.toFixed(1)}°`);
        lines.push('Supercell tiling is available via create_supercell tool.');
      }
    }

    if (moleculeStore.selectedAtomIds.size > 0) {
      const selectedIds = Array.from(moleculeStore.selectedAtomIds);
      lines.push(`Selected atoms: ${selectedIds.join(', ')}`);
    }
  }

  // Style info
  const styleInfo: string[] = [];
  styleInfo.push(`Render: ${styleStore.renderMode}`);
  styleInfo.push(`Material: ${styleStore.materialPreset}`);

  if (styleStore.unlitMode) {
    styleInfo.push('Unlit mode ON');
  }
  if (styleStore.outlineEnabled) {
    styleInfo.push('Outlines ON');
  }
  if (styleStore.aoEnabled) {
    styleInfo.push('AO ON');
  }
  if (styleStore.environmentPreset !== 'none') {
    styleInfo.push(`Environment: ${styleStore.environmentPreset}`);
  }

  lines.push(`Style: ${styleInfo.join(', ')}`);

  return lines.join('\n');
}
