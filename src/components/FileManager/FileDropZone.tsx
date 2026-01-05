import { useState, useCallback, DragEvent } from 'react';
import { useMoleculeStore } from '@/stores/molecule';
import { parseFile, parseAuto } from '@/core/parser';

export function FileDropZone() {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadMolecule = useMoleculeStore((state) => state.loadMolecule);
  const molecule = useMoleculeStore((state) => state.molecule);

  const handleDragOver = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    async (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      setError(null);

      const files = e.dataTransfer?.files;
      if (!files || files.length === 0) return;

      const file = files[0];
      if (!file) return;

      try {
        const content = await file.text();
        const mol = parseFile(file.name, content);
        loadMolecule(mol);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to parse file';
        setError(message);
        console.error('Failed to load file:', err);
      }
    },
    [loadMolecule]
  );

  const handleFileInput = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setError(null);

      try {
        const content = await file.text();
        const mol = parseFile(file.name, content);
        loadMolecule(mol);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to parse file';
        setError(message);
        console.error('Failed to load file:', err);
      }

      // Reset input
      e.target.value = '';
    },
    [loadMolecule]
  );

  const handlePaste = useCallback(
    async (e: React.ClipboardEvent) => {
      const text = e.clipboardData.getData('text');
      if (!text) return;

      setError(null);

      try {
        const mol = parseAuto(text);
        loadMolecule(mol);
      } catch (err) {
        // Ignore paste errors silently - might not be molecule data
        console.log('Pasted content is not a valid molecule format');
      }
    },
    [loadMolecule]
  );

  // Show drop zone overlay when dragging, or when no molecule is loaded
  const showOverlay = isDragging || !molecule;

  return (
    <>
      {/* Invisible drop target covering the whole viewport */}
      <div
        className="absolute inset-0 z-10"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onPaste={handlePaste}
        style={{ pointerEvents: isDragging ? 'auto' : 'none' }}
      />

      {/* Visible overlay */}
      {showOverlay && (
        <div
          className={`absolute inset-0 z-20 flex flex-col items-center justify-center transition-colors ${
            isDragging
              ? 'bg-blue-500/30 border-4 border-dashed border-blue-400'
              : 'bg-transparent'
          }`}
          style={{ pointerEvents: 'none' }}
        >
          <div
            className="bg-gray-800/90 rounded-lg p-8 text-center max-w-md"
            style={{ pointerEvents: 'auto' }}
          >
            <div className="text-6xl mb-4">🧬</div>
            <h2 className="text-xl font-semibold text-white mb-2">
              {isDragging ? 'Drop file here' : 'Welcome to MolCanvas'}
            </h2>
            <p className="text-gray-400 mb-4">
              {isDragging
                ? 'Release to load molecule'
                : 'Drag and drop a molecule file (XYZ, PDB, CIF) or click to browse'}
            </p>

            <label className="inline-block cursor-pointer">
              <input
                type="file"
                accept=".xyz,.pdb,.cif"
                onChange={handleFileInput}
                className="hidden"
              />
              <span className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
                Open File
              </span>
            </label>

            {error && (
              <p className="mt-4 text-red-400 text-sm">{error}</p>
            )}

            <p className="mt-4 text-gray-500 text-xs">
              Supported formats: XYZ, PDB, CIF
            </p>
          </div>
        </div>
      )}
    </>
  );
}
