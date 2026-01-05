import { useState } from 'react';
import { Viewer } from '@/components/Viewer/Viewer';
import { FileDropZone, FileManager } from '@/components/FileManager';
import { ElementPicker } from '@/components/ui/ElementPicker';
import { ChatPanel } from '@/components/Chat';
import { StylePanel } from '@/components/StylePanel';
import { useMoleculeStore } from '@/stores/molecule';
import { useStyleStore } from '@/stores/style';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';

// Theme-aware class names
const themeClasses = {
  dark: {
    app: 'bg-gray-900 text-white',
    toolbar: 'bg-gray-800 border-gray-700',
    sidebar: 'bg-gray-800 border-gray-700',
    statusBar: 'bg-gray-800 border-gray-700 text-gray-500',
    button: 'bg-gray-700 text-gray-300 hover:bg-gray-600',
    buttonActive: 'bg-blue-600 text-white',
    divider: 'bg-gray-600',
    text: 'text-white',
    textMuted: 'text-gray-400',
  },
  light: {
    app: 'bg-gray-100 text-gray-900',
    toolbar: 'bg-white border-gray-300',
    sidebar: 'bg-white border-gray-300',
    statusBar: 'bg-white border-gray-300 text-gray-600',
    button: 'bg-gray-200 text-gray-700 hover:bg-gray-300',
    buttonActive: 'bg-blue-500 text-white',
    divider: 'bg-gray-300',
    text: 'text-gray-900',
    textMuted: 'text-gray-600',
  },
};

function MoleculeInfo({ theme }: { theme: typeof themeClasses.dark }) {
  const molecule = useMoleculeStore((state) => state.molecule);
  const selectedCount = useMoleculeStore((state) => state.selectedAtomIds.size);

  if (!molecule) return null;

  return (
    <div className={`text-sm ${theme.textMuted}`}>
      <span className={theme.text}>{molecule.atoms.length}</span> atoms
      <span className="mx-2">·</span>
      <span className={theme.text}>{molecule.bonds.length}</span> bonds
      {selectedCount > 0 && (
        <>
          <span className="mx-2">·</span>
          <span className="text-blue-400">{selectedCount}</span> selected
        </>
      )}
    </div>
  );
}

function ThemeToggle({ theme, onToggle }: { theme: 'light' | 'dark'; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`p-1.5 rounded transition-colors ${
        theme === 'dark'
          ? 'bg-gray-700 text-yellow-400 hover:bg-gray-600'
          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
      }`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      {theme === 'dark' ? (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
        </svg>
      ) : (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
        </svg>
      )}
    </button>
  );
}

export function App() {
  useKeyboardShortcuts();
  const [showChat, setShowChat] = useState(true);
  const showStylePanel = useStyleStore((state) => state.showStylePanel);
  const toggleStylePanel = useStyleStore((state) => state.toggleStylePanel);
  const uiTheme = useStyleStore((state) => state.uiTheme);
  const toggleUITheme = useStyleStore((state) => state.toggleUITheme);

  const theme = themeClasses[uiTheme];

  return (
    <div className={`h-screen w-screen flex flex-col ${theme.app}`}>
      {/* Toolbar */}
      <div className={`h-12 border-b flex items-center justify-between px-4 ${theme.toolbar}`}>
        <div className="flex items-center gap-4">
          <h1 className={`font-semibold ${theme.text}`}>MolCanvas</h1>
          <div className={`w-px h-6 ${theme.divider}`} />
          <FileManager />
          <div className={`w-px h-6 ${theme.divider}`} />
          <ElementPicker />
        </div>
        <div className="flex items-center gap-4">
          <MoleculeInfo theme={theme} />
          <ThemeToggle theme={uiTheme} onToggle={toggleUITheme} />
          <button
            onClick={toggleStylePanel}
            className={`px-3 py-1.5 text-sm rounded transition-colors ${
              showStylePanel ? theme.buttonActive : theme.button
            }`}
          >
            Style
          </button>
          <button
            onClick={() => setShowChat(!showChat)}
            className={`px-3 py-1.5 text-sm rounded transition-colors ${
              showChat ? theme.buttonActive : theme.button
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
          <div className={`w-80 border-l flex-shrink-0 ${theme.sidebar}`}>
            <ChatPanel />
          </div>
        )}
      </div>

      {/* Status bar */}
      <div className={`h-6 border-t flex items-center px-4 text-xs ${theme.statusBar}`}>
        <span>Select: Click · Multi-select: Shift+Click · Delete: Backspace · Drag: Click+drag · Add atom: Double-click · Bond (select 2): 1/2/3 for single/double/triple</span>
      </div>
    </div>
  );
}
