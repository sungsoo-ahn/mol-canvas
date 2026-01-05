import { useState } from 'react';
import { Viewer } from '@/components/Viewer/Viewer';
import { FileDropZone, FileManager } from '@/components/FileManager';
import { ElementPicker } from '@/components/ui/ElementPicker';
import { ChatPanel } from '@/components/Chat';
import { StylePanel } from '@/components/StylePanel';
import { useMoleculeStore } from '@/stores/molecule';
import { useStyleStore } from '@/stores/style';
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
  const [showChat, setShowChat] = useState(true);
  const showStylePanel = useStyleStore((state) => state.showStylePanel);
  const toggleStylePanel = useStyleStore((state) => state.toggleStylePanel);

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
        <div className="flex items-center gap-4">
          <MoleculeInfo />
          <button
            onClick={toggleStylePanel}
            className={`px-3 py-1.5 text-sm rounded transition-colors ${
              showStylePanel
                ? 'bg-blue-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            Style
          </button>
          <button
            onClick={() => setShowChat(!showChat)}
            className={`px-3 py-1.5 text-sm rounded transition-colors ${
              showChat
                ? 'bg-blue-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            Chat
          </button>
        </div>
      </div>

      {/* Main content area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Style sidebar */}
        {showStylePanel && <StylePanel />}

        {/* Viewer area */}
        <div className="flex-1 relative">
          <Viewer />
          <FileDropZone />
        </div>

        {/* Chat sidebar */}
        {showChat && (
          <div className="w-80 border-l border-gray-700 flex-shrink-0">
            <ChatPanel />
          </div>
        )}
      </div>

      {/* Status bar */}
      <div className="h-6 bg-gray-800 border-t border-gray-700 flex items-center px-4 text-xs text-gray-500">
        <span>Select: Click · Multi-select: Shift+Click · Delete: Backspace · Drag: Click+drag · Add atom: Double-click · Bond (select 2): 1/2/3 for single/double/triple</span>
      </div>
    </div>
  );
}
