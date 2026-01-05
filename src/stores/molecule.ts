import { create } from 'zustand';
import type { Molecule, Atom, Bond } from '@/types';
import { createAtom, createBond, generateAtomId, generateBondId, createSupercell, hasCellParams } from '@/core/molecule';
import { rotatePointAroundAxis, type Vector3Tuple } from '@/core/geometry';

interface ClipboardData {
  atoms: Atom[];
  bonds: Bond[];
}

interface MoleculeState {
  molecule: Molecule | null;
  selectedAtomIds: Set<number>;
  hoveredAtomId: number | null;
  isDragging: boolean;
  isRotationMode: boolean;
  clipboard: ClipboardData | null;

  // Actions
  loadMolecule: (mol: Molecule) => void;
  clearMolecule: () => void;

  // Selection
  selectAtom: (id: number, additive?: boolean) => void;
  deselectAtom: (id: number) => void;
  clearSelection: () => void;
  selectAll: () => void;
  setHoveredAtom: (id: number | null) => void;

  // Dragging
  setIsDragging: (isDragging: boolean) => void;

  // Rotation mode
  setIsRotationMode: (isRotationMode: boolean) => void;

  // Edit operations
  deleteAtoms: (ids: number[]) => void;
  addAtom: (element: string, position: [number, number, number]) => number;
  moveAtom: (id: number, position: [number, number, number]) => void;
  addBond: (atom1: number, atom2: number, order?: number) => number;
  deleteBond: (id: number) => void;
  toggleBond: (atom1: number, atom2: number) => void;

  // Clipboard operations
  copySelectedAtoms: () => void;
  cutSelectedAtoms: () => void;
  pasteAtoms: (offset?: [number, number, number]) => void;

  // Rotation
  rotateAtoms: (ids: number[], center: Vector3Tuple, axis: Vector3Tuple, angle: number) => void;

  // Supercell
  applySupercell: (na: number, nb: number, nc: number) => void;
  isCrystalStructure: () => boolean;

  // Batch updates
  updateAtomStyle: (id: number, style: Partial<Atom['style']>) => void;
  updateBondStyle: (id: number, style: Partial<Bond['style']>) => void;
}

export const useMoleculeStore = create<MoleculeState>((set, get) => ({
  molecule: null,
  selectedAtomIds: new Set(),
  hoveredAtomId: null,
  isDragging: false,
  isRotationMode: false,
  clipboard: null,

  loadMolecule: (mol) => set({
    molecule: mol,
    selectedAtomIds: new Set(),
    hoveredAtomId: null,
  }),

  clearMolecule: () => set({
    molecule: null,
    selectedAtomIds: new Set(),
    hoveredAtomId: null,
  }),

  selectAtom: (id, additive = false) => set((state) => {
    const newSelection = additive
      ? new Set(state.selectedAtomIds)
      : new Set<number>();
    newSelection.add(id);
    return { selectedAtomIds: newSelection };
  }),

  deselectAtom: (id) => set((state) => {
    const newSelection = new Set(state.selectedAtomIds);
    newSelection.delete(id);
    return { selectedAtomIds: newSelection };
  }),

  clearSelection: () => set({ selectedAtomIds: new Set() }),

  selectAll: () => set((state) => {
    if (!state.molecule) return state;
    const allIds = new Set(state.molecule.atoms.map(a => a.id));
    return { selectedAtomIds: allIds };
  }),

  setHoveredAtom: (id) => set({ hoveredAtomId: id }),

  setIsDragging: (isDragging) => set({ isDragging }),

  setIsRotationMode: (isRotationMode) => set({ isRotationMode }),

  deleteAtoms: (ids) => set((state) => {
    if (!state.molecule) return state;
    const idSet = new Set(ids);

    const newAtoms = state.molecule.atoms.filter(a => !idSet.has(a.id));
    const newBonds = state.molecule.bonds.filter(
      b => !idSet.has(b.atom1) && !idSet.has(b.atom2)
    );

    const newSelection = new Set<number>();
    state.selectedAtomIds.forEach(id => {
      if (!idSet.has(id)) newSelection.add(id);
    });

    return {
      molecule: { ...state.molecule, atoms: newAtoms, bonds: newBonds },
      selectedAtomIds: newSelection,
    };
  }),

  addAtom: (element, position) => {
    const id = generateAtomId();
    const newAtom = createAtom(element, position, id);

    set((state) => {
      if (!state.molecule) return state;
      return {
        molecule: {
          ...state.molecule,
          atoms: [...state.molecule.atoms, newAtom],
        },
      };
    });

    return id;
  },

  moveAtom: (id, position) => set((state) => {
    if (!state.molecule) return state;

    const newAtoms = state.molecule.atoms.map(atom =>
      atom.id === id ? { ...atom, position } : atom
    );

    return {
      molecule: { ...state.molecule, atoms: newAtoms },
    };
  }),

  addBond: (atom1, atom2, order = 1) => {
    const id = generateBondId();
    const newBond = createBond(atom1, atom2, order, id);

    set((state) => {
      if (!state.molecule) return state;
      return {
        molecule: {
          ...state.molecule,
          bonds: [...state.molecule.bonds, newBond],
        },
      };
    });

    return id;
  },

  deleteBond: (id) => set((state) => {
    if (!state.molecule) return state;

    const newBonds = state.molecule.bonds.filter(b => b.id !== id);

    return {
      molecule: { ...state.molecule, bonds: newBonds },
    };
  }),

  toggleBond: (atom1, atom2) => {
    const state = get();
    if (!state.molecule) return;

    const existingBond = state.molecule.bonds.find(
      b => (b.atom1 === atom1 && b.atom2 === atom2) ||
           (b.atom1 === atom2 && b.atom2 === atom1)
    );

    if (existingBond) {
      get().deleteBond(existingBond.id);
    } else {
      get().addBond(atom1, atom2);
    }
  },

  copySelectedAtoms: () => {
    const state = get();
    if (!state.molecule || state.selectedAtomIds.size === 0) return;

    // Get selected atoms
    const selectedAtoms = state.molecule.atoms.filter(a =>
      state.selectedAtomIds.has(a.id)
    );

    // Get bonds between selected atoms
    const selectedBonds = state.molecule.bonds.filter(b =>
      state.selectedAtomIds.has(b.atom1) && state.selectedAtomIds.has(b.atom2)
    );

    // Deep copy atoms and bonds
    const copiedAtoms = selectedAtoms.map(a => ({ ...a, style: { ...a.style } }));
    const copiedBonds = selectedBonds.map(b => ({ ...b, style: { ...b.style } }));

    set({ clipboard: { atoms: copiedAtoms, bonds: copiedBonds } });

    // Also copy to system clipboard as XYZ format
    const xyzLines = [
      String(copiedAtoms.length),
      'Copied atoms from MolCanvas',
      ...copiedAtoms.map(a =>
        `${a.element} ${a.position[0].toFixed(6)} ${a.position[1].toFixed(6)} ${a.position[2].toFixed(6)}`
      ),
    ];
    navigator.clipboard.writeText(xyzLines.join('\n')).catch(() => {
      // Ignore clipboard errors (may not have permission)
    });
  },

  cutSelectedAtoms: () => {
    const state = get();
    if (!state.molecule || state.selectedAtomIds.size === 0) return;

    // First copy
    get().copySelectedAtoms();

    // Then delete
    const idsToDelete = Array.from(state.selectedAtomIds);
    get().deleteAtoms(idsToDelete);
  },

  pasteAtoms: (offset = [1.5, 1.5, 0]) => {
    const state = get();
    if (!state.clipboard || state.clipboard.atoms.length === 0) return;
    if (!state.molecule) return;

    // Create mapping from old atom IDs to new atom IDs
    const idMap = new Map<number, number>();

    // Create new atoms with new IDs and offset positions
    const newAtoms: Atom[] = state.clipboard.atoms.map(a => {
      const newId = generateAtomId();
      idMap.set(a.id, newId);
      return {
        ...a,
        id: newId,
        position: [
          a.position[0] + offset[0],
          a.position[1] + offset[1],
          a.position[2] + offset[2],
        ] as [number, number, number],
        style: { ...a.style },
      };
    });

    // Create new bonds with remapped atom IDs
    const newBonds: Bond[] = state.clipboard.bonds.map(b => ({
      ...b,
      id: generateBondId(),
      atom1: idMap.get(b.atom1)!,
      atom2: idMap.get(b.atom2)!,
      style: { ...b.style },
    }));

    // Add to molecule and select the new atoms
    const newSelection = new Set(newAtoms.map(a => a.id));

    set({
      molecule: {
        ...state.molecule,
        atoms: [...state.molecule.atoms, ...newAtoms],
        bonds: [...state.molecule.bonds, ...newBonds],
      },
      selectedAtomIds: newSelection,
    });
  },

  rotateAtoms: (ids, center, axis, angle) => set((state) => {
    if (!state.molecule) return state;

    const idSet = new Set(ids);
    const newAtoms = state.molecule.atoms.map(atom => {
      if (!idSet.has(atom.id)) return atom;

      const newPosition = rotatePointAroundAxis(atom.position, center, axis, angle);
      return { ...atom, position: newPosition };
    });

    return {
      molecule: { ...state.molecule, atoms: newAtoms },
    };
  }),

  applySupercell: (na, nb, nc) => set((state) => {
    if (!state.molecule) return state;

    try {
      const supercell = createSupercell(state.molecule, na, nb, nc);
      return {
        molecule: supercell,
        selectedAtomIds: new Set(),
      };
    } catch (error) {
      console.error('Failed to create supercell:', error);
      return state;
    }
  }),

  isCrystalStructure: () => {
    const state = get();
    return state.molecule ? hasCellParams(state.molecule) : false;
  },

  updateAtomStyle: (id, style) => set((state) => {
    if (!state.molecule) return state;

    const newAtoms = state.molecule.atoms.map(atom =>
      atom.id === id ? { ...atom, style: { ...atom.style, ...style } } : atom
    );

    return {
      molecule: { ...state.molecule, atoms: newAtoms },
    };
  }),

  updateBondStyle: (id, style) => set((state) => {
    if (!state.molecule) return state;

    const newBonds = state.molecule.bonds.map(bond =>
      bond.id === id ? { ...bond, style: { ...bond.style, ...style } } : bond
    );

    return {
      molecule: { ...state.molecule, bonds: newBonds },
    };
  }),
}));
