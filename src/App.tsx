import { Viewer } from '@/components/Viewer/Viewer';
import { FileDropZone, FileManager } from '@/components/FileManager';
import { ElementPicker } from '@/components/ui/ElementPicker';
import { useMoleculeStore } from '@/stores/molecule';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';

function MoleculeInfo() {
  const molecule = useMoleculeStore((state) => state.molecule);
  const selectedCount = useMoleculeStore((state) => state.selectedAtomIds.size);

  if (!molecule) return null;

  return (
    <div className="text-sm text-gray-400">
      <span className="text-white">{molecule.atoms.length}</span> atoms
      <span className="mx-2">·</span>
      <span className="text-white">{molecule.bonds.length}</span> bonds
      {selectedCount > 0 && (
        <>
          <span className="mx-2">·</span>
          <span className="text-blue-400">{selectedCount}</span> selected
        </>
      )}
    </div>
  );
}

export function App() {
  useKeyboardShortcuts();

  return (
    <div className="h-screen w-screen bg-gray-900 flex flex-col">
      {/* Toolbar */}
      <div className="h-12 bg-gray-800 border-b border-gray-700 flex items-center justify-between px-4">
        <div className="flex items-center gap-4">
          <h1 className="text-white font-semibold">MolCanvas</h1>
          <div className="w-px h-6 bg-gray-600" />
          <FileManager />
          <div className="w-px h-6 bg-gray-600" />
          <ElementPicker />
        </div>
        <MoleculeInfo />
      </div>

      {/* Main viewer area */}
      <div className="flex-1 relative">
        <Viewer />
        <FileDropZone />
      </div>

      {/* Status bar */}
      <div className="h-6 bg-gray-800 border-t border-gray-700 flex items-center px-4 text-xs text-gray-500">
        <span>Select: Click · Multi-select: Shift+Click · Delete: Backspace · Drag: Click+drag · Add atom: Double-click · Bond (select 2): 1/2/3 for single/double/triple</span>
      </div>
    </div>
  );
}
