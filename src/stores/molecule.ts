import { create } from 'zustand';
import type { Molecule, Atom, Bond } from '@/types';
import { createAtom, createBond, generateAtomId, generateBondId } from '@/core/molecule';

interface MoleculeState {
  molecule: Molecule | null;
  selectedAtomIds: Set<number>;
  hoveredAtomId: number | null;
  isDragging: boolean;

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

  // Edit operations
  deleteAtoms: (ids: number[]) => void;
  addAtom: (element: string, position: [number, number, number]) => number;
  moveAtom: (id: number, position: [number, number, number]) => void;
  addBond: (atom1: number, atom2: number, order?: number) => number;
  deleteBond: (id: number) => void;
  toggleBond: (atom1: number, atom2: number) => void;

  // Batch updates
  updateAtomStyle: (id: number, style: Partial<Atom['style']>) => void;
  updateBondStyle: (id: number, style: Partial<Bond['style']>) => void;
}

export const useMoleculeStore = create<MoleculeState>((set, get) => ({
  molecule: null,
  selectedAtomIds: new Set(),
  hoveredAtomId: null,
  isDragging: false,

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
