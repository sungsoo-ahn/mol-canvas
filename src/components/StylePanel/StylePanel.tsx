import { useStyleStore } from '@/stores/style';
import { getElementData } from '@/core/elements';
import { Slider } from '@/components/ui/Slider';
import { ColorPicker } from '@/components/ui/ColorPicker';
import type { RenderMode } from '@/types';

const COMMON_ELEMENTS = ['C', 'H', 'O', 'N', 'S', 'P', 'F', 'Cl', 'Br'];

const RENDER_MODES: { value: RenderMode; label: string }[] = [
  { value: 'ball-and-stick', label: 'Ball & Stick' },
  { value: 'stick', label: 'Stick' },
  { value: 'space-filling', label: 'Space Filling' },
  { value: 'wireframe', label: 'Wireframe' },
];

export function StylePanel() {
  const atomScale = useStyleStore((state) => state.atomScale);
  const bondScale = useStyleStore((state) => state.bondScale);
  const backgroundColor = useStyleStore((state) => state.backgroundColor);
  const elementStyles = useStyleStore((state) => state.elementStyles);
  const renderMode = useStyleStore((state) => state.renderMode);
  const setAtomScale = useStyleStore((state) => state.setAtomScale);
  const setBondScale = useStyleStore((state) => state.setBondScale);
  const setBackgroundColor = useStyleStore((state) => state.setBackgroundColor);
  const setElementStyle = useStyleStore((state) => state.setElementStyle);
  const setRenderMode = useStyleStore((state) => state.setRenderMode);
  const resetStyles = useStyleStore((state) => state.resetStyles);

  const getElementColor = (element: string): string => {
    return elementStyles[element]?.color ?? getElementData(element).color;
  };

  const handleElementColorChange = (element: string, color: string) => {
    setElementStyle(element, { color });
  };

  return (
    <div className="w-64 h-full bg-gray-800 border-r border-gray-700 flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-700">
        <h2 className="text-sm font-medium text-white">Style</h2>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Render Mode Section */}
        <section>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Render Mode
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {RENDER_MODES.map((mode) => (
              <button
                key={mode.value}
                onClick={() => setRenderMode(mode.value)}
                className={`px-2 py-1.5 text-xs rounded transition-colors ${
                  renderMode === mode.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </section>

        {/* Sizing Section */}
        <section>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Sizing
          </h3>
          <Slider
            label="Atom Size"
            value={atomScale}
            onChange={setAtomScale}
            min={0.1}
            max={2.0}
            step={0.1}
          />
          <Slider
            label="Bond Width"
            value={bondScale}
            onChange={setBondScale}
            min={0.1}
            max={3.0}
            step={0.1}
          />
        </section>

        {/* Colors Section */}
        <section>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Colors
          </h3>
          <ColorPicker
            label="Background"
            value={backgroundColor}
            onChange={setBackgroundColor}
          />

          <div className="mt-4">
            <h4 className="text-xs text-gray-500 mb-2">Element Colors</h4>
            <div className="grid grid-cols-3 gap-2">
              {COMMON_ELEMENTS.map((element) => (
                <ElementColorButton
                  key={element}
                  element={element}
                  color={getElementColor(element)}
                  onChange={(color) => handleElementColorChange(element, color)}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Actions */}
        <section>
          <button
            onClick={resetStyles}
            className="w-full px-3 py-2 text-sm text-gray-400 hover:text-white bg-gray-700 hover:bg-gray-600 rounded transition-colors"
          >
            Reset to Defaults
          </button>
        </section>
      </div>
    </div>
  );
}

interface ElementColorButtonProps {
  element: string;
  color: string;
  onChange: (color: string) => void;
}

function ElementColorButton({ element, color, onChange }: ElementColorButtonProps) {
  return (
    <label className="relative flex items-center justify-center cursor-pointer group">
      <div
        className="w-full aspect-square rounded flex items-center justify-center text-xs font-bold border-2 border-transparent group-hover:border-blue-400 transition-colors"
        style={{
          backgroundColor: color,
          color: isLightColor(color) ? '#000' : '#fff',
        }}
      >
        {element}
      </div>
      <input
        type="color"
        value={color}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 opacity-0 cursor-pointer"
      />
    </label>
  );
}

function isLightColor(hex: string): boolean {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5;
}
