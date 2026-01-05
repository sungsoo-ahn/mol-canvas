import { useMoleculeStore } from '@/stores/molecule';
import { useHistoryStore, Command } from '@/stores/history';
import type { Vector3Tuple } from '@/core/geometry';
import type { Molecule } from '@/types';

/**
 * Execute a command through the history system (enables undo/redo)
 */
export function executeCommand(command: Command): void {
  useHistoryStore.getState().execute(command);
}

/**
 * Create a command to delete atoms
 */
export function createDeleteAtomsCommand(atomIds: number[]): Command {
  const store = useMoleculeStore.getState();
  const molecule = store.molecule;

  if (!molecule) {
    throw new Error('No molecule loaded');
  }

  // Capture the atoms and bonds that will be deleted for undo
  const deletedAtoms = molecule.atoms.filter(a => atomIds.includes(a.id));
  const deletedBonds = molecule.bonds.filter(
    b => atomIds.includes(b.atom1) || atomIds.includes(b.atom2)
  );

  return {
    execute: () => {
      useMoleculeStore.getState().deleteAtoms(atomIds);
    },
    undo: () => {
      const currentMolecule = useMoleculeStore.getState().molecule;
      if (!currentMolecule) return;

      // Restore deleted atoms and bonds
      useMoleculeStore.setState({
        molecule: {
          ...currentMolecule,
          atoms: [...currentMolecule.atoms, ...deletedAtoms],
          bonds: [...currentMolecule.bonds, ...deletedBonds],
        },
      });
    },
    description: `Delete ${atomIds.length} atom(s)`,
  };
}

/**
 * Create a command to move an atom
 */
export function createMoveAtomCommand(
  atomId: number,
  oldPosition: [number, number, number],
  newPosition: [number, number, number]
): Command {
  return {
    execute: () => {
      useMoleculeStore.getState().moveAtom(atomId, newPosition);
    },
    undo: () => {
      useMoleculeStore.getState().moveAtom(atomId, oldPosition);
    },
    description: `Move atom ${atomId}`,
  };
}

/**
 * Create a command to move multiple atoms at once
 */
export function createMoveAtomsCommand(
  moves: Array<{
    atomId: number;
    oldPosition: [number, number, number];
    newPosition: [number, number, number];
  }>
): Command {
  return {
    execute: () => {
      const store = useMoleculeStore.getState();
      for (const move of moves) {
        store.moveAtom(move.atomId, move.newPosition);
      }
    },
    undo: () => {
      const store = useMoleculeStore.getState();
      for (const move of moves) {
        store.moveAtom(move.atomId, move.oldPosition);
      }
    },
    description: `Move ${moves.length} atom(s)`,
  };
}

/**
 * Create a command to add an atom
 */
export function createAddAtomCommand(
  element: string,
  position: [number, number, number]
): Command & { atomId?: number } {
  let addedAtomId: number | undefined;

  return {
    execute: () => {
      addedAtomId = useMoleculeStore.getState().addAtom(element, position);
    },
    undo: () => {
      if (addedAtomId !== undefined) {
        useMoleculeStore.getState().deleteAtoms([addedAtomId]);
      }
    },
    get atomId() {
      return addedAtomId;
    },
    description: `Add ${element} atom`,
  };
}

/**
 * Create a command to add a bond
 */
export function createAddBondCommand(
  atom1: number,
  atom2: number,
  order: number = 1
): Command {
  let addedBondId: number | undefined;

  return {
    execute: () => {
      addedBondId = useMoleculeStore.getState().addBond(atom1, atom2, order);
    },
    undo: () => {
      if (addedBondId !== undefined) {
        useMoleculeStore.getState().deleteBond(addedBondId);
      }
    },
    description: `Add bond between atoms ${atom1} and ${atom2}`,
  };
}

/**
 * Create a command to delete a bond
 */
export function createDeleteBondCommand(bondId: number): Command {
  const store = useMoleculeStore.getState();
  const molecule = store.molecule;

  if (!molecule) {
    throw new Error('No molecule loaded');
  }

  const deletedBond = molecule.bonds.find(b => b.id === bondId);
  if (!deletedBond) {
    throw new Error(`Bond ${bondId} not found`);
  }

  return {
    execute: () => {
      useMoleculeStore.getState().deleteBond(bondId);
    },
    undo: () => {
      const currentMolecule = useMoleculeStore.getState().molecule;
      if (!currentMolecule) return;

      useMoleculeStore.setState({
        molecule: {
          ...currentMolecule,
          bonds: [...currentMolecule.bonds, deletedBond],
        },
      });
    },
    description: `Delete bond ${bondId}`,
  };
}

/**
 * Create a command to rotate multiple atoms around a center point
 */
export function createRotateAtomsCommand(
  atomIds: number[],
  center: Vector3Tuple,
  axis: Vector3Tuple,
  angle: number,
  oldPositions: Map<number, Vector3Tuple>
): Command {
  return {
    execute: () => {
      useMoleculeStore.getState().rotateAtoms(atomIds, center, axis, angle);
    },
    undo: () => {
      const store = useMoleculeStore.getState();
      // Restore each atom to its old position
      for (const [atomId, oldPos] of oldPositions) {
        store.moveAtom(atomId, oldPos);
      }
    },
    description: `Rotate ${atomIds.length} atom(s)`,
  };
}

/**
 * Create a command to apply supercell transformation
 */
export function createSupercellCommand(
  na: number,
  nb: number,
  nc: number
): Command {
  const store = useMoleculeStore.getState();
  const originalMolecule = store.molecule;

  if (!originalMolecule) {
    throw new Error('No molecule loaded');
  }

  // Deep copy the original molecule for undo
  const savedMolecule = {
    ...originalMolecule,
    atoms: originalMolecule.atoms.map(a => ({ ...a, style: { ...a.style } })),
    bonds: originalMolecule.bonds.map(b => ({ ...b, style: { ...b.style } })),
    metadata: { ...originalMolecule.metadata },
  };

  return {
    execute: () => {
      useMoleculeStore.getState().applySupercell(na, nb, nc);
    },
    undo: () => {
      useMoleculeStore.setState({
        molecule: savedMolecule,
        selectedAtomIds: new Set(),
      });
    },
    description: `Create ${na}×${nb}×${nc} supercell`,
  };
}

/**
 * Create a command to apply code-based molecule transformation
 */
export function createCodeExecutionCommand(
  newMolecule: Molecule,
  description: string
): Command {
  const store = useMoleculeStore.getState();
  const originalMolecule = store.molecule;

  if (!originalMolecule) {
    throw new Error('No molecule loaded');
  }

  // Deep copy the original molecule for undo
  const savedMolecule = {
    ...originalMolecule,
    atoms: originalMolecule.atoms.map(a => ({ ...a, style: { ...a.style } })),
    bonds: originalMolecule.bonds.map(b => ({ ...b, style: { ...b.style } })),
    metadata: { ...originalMolecule.metadata },
  };

  return {
    execute: () => {
      useMoleculeStore.setState({
        molecule: newMolecule,
      });
    },
    undo: () => {
      useMoleculeStore.setState({
        molecule: savedMolecule,
      });
    },
    description,
  };
}
