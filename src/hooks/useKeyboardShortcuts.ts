import { useEffect } from 'react';
import { useMoleculeStore } from '@/stores/molecule';
import { useHistoryStore } from '@/stores/history';
import { createDeleteAtomsCommand, createAddBondCommand, createDeleteBondCommand, executeCommand } from '@/core/commands';

export function useKeyboardShortcuts() {
  const selectedAtomIds = useMoleculeStore((state) => state.selectedAtomIds);
  const clearSelection = useMoleculeStore((state) => state.clearSelection);
  const selectAll = useMoleculeStore((state) => state.selectAll);
  const molecule = useMoleculeStore((state) => state.molecule);
  const copySelectedAtoms = useMoleculeStore((state) => state.copySelectedAtoms);
  const cutSelectedAtoms = useMoleculeStore((state) => state.cutSelectedAtoms);
  const pasteAtoms = useMoleculeStore((state) => state.pasteAtoms);

  const undo = useHistoryStore((state) => state.undo);
  const redo = useHistoryStore((state) => state.redo);
  const canUndo = useHistoryStore((state) => state.canUndo);
  const canRedo = useHistoryStore((state) => state.canRedo);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const isMeta = e.metaKey || e.ctrlKey;

      // Undo: Cmd/Ctrl + Z
      if (isMeta && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        if (canUndo()) {
          undo();
        }
        return;
      }

      // Redo: Cmd/Ctrl + Shift + Z or Cmd/Ctrl + Y
      if ((isMeta && e.key === 'z' && e.shiftKey) || (isMeta && e.key === 'y')) {
        e.preventDefault();
        if (canRedo()) {
          redo();
        }
        return;
      }

      // Select All: Cmd/Ctrl + A
      if (isMeta && e.key === 'a') {
        e.preventDefault();
        selectAll();
        return;
      }

      // Copy: Cmd/Ctrl + C
      if (isMeta && e.key === 'c') {
        e.preventDefault();
        if (selectedAtomIds.size > 0) {
          copySelectedAtoms();
        }
        return;
      }

      // Cut: Cmd/Ctrl + X
      if (isMeta && e.key === 'x') {
        e.preventDefault();
        if (selectedAtomIds.size > 0) {
          cutSelectedAtoms();
        }
        return;
      }

      // Paste: Cmd/Ctrl + V
      if (isMeta && e.key === 'v') {
        e.preventDefault();
        pasteAtoms();
        return;
      }

      // Delete selected atoms: Delete or Backspace
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        if (selectedAtomIds.size > 0 && molecule) {
          const command = createDeleteAtomsCommand(Array.from(selectedAtomIds));
          executeCommand(command);
        }
        return;
      }

      // Clear selection: Escape
      if (e.key === 'Escape') {
        e.preventDefault();
        clearSelection();
        return;
      }

      // Add/modify bonds: 1, 2, 3 for single, double, triple bonds
      if ((e.key === '1' || e.key === '2' || e.key === '3') && !isMeta) {
        e.preventDefault();
        if (selectedAtomIds.size === 2 && molecule) {
          const selectedArray = Array.from(selectedAtomIds);
          const atom1 = selectedArray[0];
          const atom2 = selectedArray[1];
          if (atom1 === undefined || atom2 === undefined) return;

          const bondOrder = parseInt(e.key);

          // Check if bond already exists
          const existingBond = molecule.bonds.find(
            b => (b.atom1 === atom1 && b.atom2 === atom2) ||
                 (b.atom1 === atom2 && b.atom2 === atom1)
          );

          if (existingBond) {
            if (existingBond.order === bondOrder) {
              // Same order - remove the bond
              const command = createDeleteBondCommand(existingBond.id);
              executeCommand(command);
            } else {
              // Different order - delete and recreate with new order
              const deleteCmd = createDeleteBondCommand(existingBond.id);
              const addCmd = createAddBondCommand(atom1, atom2, bondOrder);
              executeCommand(deleteCmd);
              executeCommand(addCmd);
            }
          } else {
            // No existing bond - create new one
            const command = createAddBondCommand(atom1, atom2, bondOrder);
            executeCommand(command);
          }
        }
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedAtomIds, clearSelection, selectAll, molecule, copySelectedAtoms, cutSelectedAtoms, pasteAtoms, undo, redo, canUndo, canRedo]);
}
