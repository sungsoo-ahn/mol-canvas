import { useCallback, useRef } from 'react';
import { useMoleculeStore } from '@/stores/molecule';
import { parseFile } from '@/core/parser';
import { serializeToFormat } from '@/core/serializer';

export function FileManager() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const loadMolecule = useMoleculeStore((state) => state.loadMolecule);
  const clearMolecule = useMoleculeStore((state) => state.clearMolecule);
  const molecule = useMoleculeStore((state) => state.molecule);

  const handleOpen = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      try {
        const content = await file.text();
        const mol = parseFile(file.name, content);
        loadMolecule(mol);
      } catch (err) {
        console.error('Failed to load file:', err);
        alert(err instanceof Error ? err.message : 'Failed to load file');
      }

      e.target.value = '';
    },
    [loadMolecule]
  );

  const handleExport = useCallback(
    (format: 'xyz' | 'pdb') => {
      if (!molecule) return;

      try {
        const content = serializeToFormat(molecule, format);
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `molecule.${format}`;
        link.click();

        URL.revokeObjectURL(url);
      } catch (err) {
        console.error('Failed to export:', err);
        alert(err instanceof Error ? err.message : 'Failed to export');
      }
    },
    [molecule]
  );

  const handleNew = useCallback(() => {
    if (molecule && !confirm('Discard current molecule?')) return;
    clearMolecule();
  }, [molecule, clearMolecule]);

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".xyz,.pdb,.cif"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex items-center gap-2">
        <button
          onClick={handleNew}
          className="px-3 py-1.5 text-sm bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
          title="New"
        >
          New
        </button>

        <button
          onClick={handleOpen}
          className="px-3 py-1.5 text-sm bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
          title="Open file"
        >
          Open
        </button>

        <div className="relative group">
          <button
            disabled={!molecule}
            className="px-3 py-1.5 text-sm bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded transition-colors"
            title="Export"
          >
            Export ▾
          </button>
          <div className="absolute top-full left-0 mt-1 bg-gray-800 rounded shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
            <button
              onClick={() => handleExport('xyz')}
              disabled={!molecule}
              className="block w-full px-4 py-2 text-sm text-left text-white hover:bg-gray-700 disabled:opacity-50"
            >
              Export as XYZ
            </button>
            <button
              onClick={() => handleExport('pdb')}
              disabled={!molecule}
              className="block w-full px-4 py-2 text-sm text-left text-white hover:bg-gray-700 disabled:opacity-50"
            >
              Export as PDB
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
