import { useState } from 'react';
import { useStyleStore } from '@/stores/style';
import { useMoleculeStore } from '@/stores/molecule';
import { useHistoryStore } from '@/stores/history';
import { getElementData } from '@/core/elements';
import { Slider } from '@/components/ui/Slider';
import { ColorPicker } from '@/components/ui/ColorPicker';
import { createSupercellCommand } from '@/core/commands';
import type { RenderMode, MaterialPreset } from '@/types';

const themeClasses = {
  dark: {
    container: 'bg-gray-800 border-gray-700',
    header: 'border-gray-700',
    headerText: 'text-white',
    sectionTitle: 'text-gray-400',
    button: 'bg-gray-700 text-gray-300 hover:bg-gray-600',
    buttonActive: 'bg-blue-600 text-white',
    label: 'text-gray-300',
    labelMuted: 'text-gray-500',
    checkbox: 'bg-gray-700 border-gray-600',
    input: 'bg-gray-700 text-white border-gray-600 focus:border-blue-500',
    resetButton: 'text-gray-400 hover:text-white bg-gray-700 hover:bg-gray-600',
  },
  light: {
    container: 'bg-white border-gray-200',
    header: 'border-gray-200',
    headerText: 'text-gray-900',
    sectionTitle: 'text-gray-500',
    button: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
    buttonActive: 'bg-blue-500 text-white',
    label: 'text-gray-700',
    labelMuted: 'text-gray-500',
    checkbox: 'bg-white border-gray-300',
    input: 'bg-white text-gray-900 border-gray-300 focus:border-blue-500',
    resetButton: 'text-gray-500 hover:text-gray-900 bg-gray-100 hover:bg-gray-200',
  },
};

const COMMON_ELEMENTS = ['C', 'H', 'O', 'N', 'S', 'P', 'F', 'Cl', 'Br'];

const RENDER_MODES: { value: RenderMode; label: string }[] = [
  { value: 'ball-and-stick', label: 'Ball & Stick' },
  { value: 'stick', label: 'Stick' },
  { value: 'space-filling', label: 'Space Filling' },
  { value: 'wireframe', label: 'Wireframe' },
];

const MATERIAL_PRESETS: { value: MaterialPreset; label: string }[] = [
  { value: 'standard', label: 'Standard' },
  { value: 'glossy', label: 'Glossy' },
  { value: 'matte', label: 'Matte' },
  { value: 'metallic', label: 'Metallic' },
  { value: 'toon', label: 'Toon' },
];

type EnvironmentPresetValue = 'none' | 'studio' | 'sunset' | 'dawn' | 'night' | 'warehouse' | 'forest' | 'apartment' | 'city';

const ENVIRONMENT_PRESETS: { value: EnvironmentPresetValue; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'studio', label: 'Studio' },
  { value: 'sunset', label: 'Sunset' },
  { value: 'dawn', label: 'Dawn' },
  { value: 'night', label: 'Night' },
  { value: 'warehouse', label: 'Warehouse' },
  { value: 'forest', label: 'Forest' },
  { value: 'apartment', label: 'Apartment' },
  { value: 'city', label: 'City' },
];

export function StylePanel() {
  const uiTheme = useStyleStore((state) => state.uiTheme);
  const theme = themeClasses[uiTheme];
  const atomScale = useStyleStore((state) => state.atomScale);
  const bondScale = useStyleStore((state) => state.bondScale);
  const backgroundColor = useStyleStore((state) => state.backgroundColor);
  const elementStyles = useStyleStore((state) => state.elementStyles);
  const renderMode = useStyleStore((state) => state.renderMode);
  const materialPreset = useStyleStore((state) => state.materialPreset);
  const outlineEnabled = useStyleStore((state) => state.outlineEnabled);
  const outlineColor = useStyleStore((state) => state.outlineColor);
  const outlineThickness = useStyleStore((state) => state.outlineThickness);
  const aoEnabled = useStyleStore((state) => state.aoEnabled);
  const aoIntensity = useStyleStore((state) => state.aoIntensity);
  const ambientIntensity = useStyleStore((state) => state.ambientIntensity);
  const directionalIntensity = useStyleStore((state) => state.directionalIntensity);
  const environmentPreset = useStyleStore((state) => state.environmentPreset);
  const environmentIntensity = useStyleStore((state) => state.environmentIntensity);
  const unlitMode = useStyleStore((state) => state.unlitMode);

  const isCrystalStructure = useMoleculeStore((state) => state.isCrystalStructure);
  const executeCommand = useHistoryStore((state) => state.execute);

  const [supercellA, setSupercellA] = useState(1);
  const [supercellB, setSupercellB] = useState(1);
  const [supercellC, setSupercellC] = useState(1);

  const handleApplySupercell = () => {
    const command = createSupercellCommand(supercellA, supercellB, supercellC);
    executeCommand(command);
  };

  const setAtomScale = useStyleStore((state) => state.setAtomScale);
  const setBondScale = useStyleStore((state) => state.setBondScale);
  const setBackgroundColor = useStyleStore((state) => state.setBackgroundColor);
  const setElementStyle = useStyleStore((state) => state.setElementStyle);
  const setRenderMode = useStyleStore((state) => state.setRenderMode);
  const setMaterialPreset = useStyleStore((state) => state.setMaterialPreset);
  const setOutlineEnabled = useStyleStore((state) => state.setOutlineEnabled);
  const setOutlineColor = useStyleStore((state) => state.setOutlineColor);
  const setOutlineThickness = useStyleStore((state) => state.setOutlineThickness);
  const setAoEnabled = useStyleStore((state) => state.setAoEnabled);
  const setAoIntensity = useStyleStore((state) => state.setAoIntensity);
  const setAmbientIntensity = useStyleStore((state) => state.setAmbientIntensity);
  const setDirectionalIntensity = useStyleStore((state) => state.setDirectionalIntensity);
  const setEnvironmentPreset = useStyleStore((state) => state.setEnvironmentPreset);
  const setEnvironmentIntensity = useStyleStore((state) => state.setEnvironmentIntensity);
  const setUnlitMode = useStyleStore((state) => state.setUnlitMode);
  const resetStyles = useStyleStore((state) => state.resetStyles);

  const getElementColor = (element: string): string => {
    return elementStyles[element]?.color ?? getElementData(element).color;
  };

  const handleElementColorChange = (element: string, color: string) => {
    setElementStyle(element, { color });
  };

  return (
    <div className={`w-64 h-full border-r flex flex-col ${theme.container}`}>
      {/* Header */}
      <div className={`px-4 py-3 border-b ${theme.header}`}>
        <h2 className={`text-sm font-medium ${theme.headerText}`}>Style</h2>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Render Mode Section */}
        <section>
          <h3 className={`text-xs font-semibold uppercase tracking-wider mb-3 ${theme.sectionTitle}`}>
            Render Mode
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {RENDER_MODES.map((mode) => (
              <button
                key={mode.value}
                onClick={() => setRenderMode(mode.value)}
                className={`px-2 py-1.5 text-xs rounded transition-colors ${
                  renderMode === mode.value ? theme.buttonActive : theme.button
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </section>

        {/* Material Preset Section */}
        <section>
          <h3 className={`text-xs font-semibold uppercase tracking-wider mb-3 ${theme.sectionTitle}`}>
            Material
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {MATERIAL_PRESETS.map((preset) => (
              <button
                key={preset.value}
                onClick={() => setMaterialPreset(preset.value)}
                className={`px-2 py-1.5 text-xs rounded transition-colors ${
                  materialPreset === preset.value ? theme.buttonActive : theme.button
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </section>

        {/* Effects Section */}
        <section>
          <h3 className={`text-xs font-semibold uppercase tracking-wider mb-3 ${theme.sectionTitle}`}>
            Effects
          </h3>

          {/* Outlines */}
          <div className="space-y-2 mb-4">
            <label className={`flex items-center gap-2 text-xs ${theme.label}`}>
              <input
                type="checkbox"
                checked={outlineEnabled}
                onChange={(e) => setOutlineEnabled(e.target.checked)}
                className={`rounded ${theme.checkbox}`}
              />
              Outlines
            </label>
            {outlineEnabled && (
              <div className="pl-5 space-y-2">
                <ColorPicker
                  label="Color"
                  value={outlineColor}
                  onChange={setOutlineColor}
                />
                <Slider
                  label="Thickness"
                  value={outlineThickness}
                  onChange={setOutlineThickness}
                  min={0.5}
                  max={20}
                  step={0.5}
                />
              </div>
            )}
          </div>

          {/* Ambient Occlusion */}
          <div className="space-y-2">
            <label className={`flex items-center gap-2 text-xs ${theme.label}`}>
              <input
                type="checkbox"
                checked={aoEnabled}
                onChange={(e) => setAoEnabled(e.target.checked)}
                className={`rounded ${theme.checkbox}`}
              />
              Ambient Occlusion
            </label>
            {aoEnabled && (
              <div className="pl-5">
                <Slider
                  label="Intensity"
                  value={aoIntensity}
                  onChange={setAoIntensity}
                  min={0.1}
                  max={3.0}
                  step={0.1}
                />
              </div>
            )}
          </div>
        </section>

        {/* Lighting Section */}
        <section>
          <h3 className={`text-xs font-semibold uppercase tracking-wider mb-3 ${theme.sectionTitle}`}>
            Lighting
          </h3>

          {/* Unlit Mode Toggle */}
          <label className={`flex items-center gap-2 text-xs mb-3 ${theme.label}`}>
            <input
              type="checkbox"
              checked={unlitMode}
              onChange={(e) => setUnlitMode(e.target.checked)}
              className={`rounded ${theme.checkbox}`}
            />
            Unlit Mode (no shading)
          </label>

          {!unlitMode && (
            <>
              <Slider
                label="Ambient Light"
                value={ambientIntensity}
                onChange={setAmbientIntensity}
                min={0}
                max={2.0}
                step={0.1}
              />
              <Slider
                label="Directional Light"
                value={directionalIntensity}
                onChange={setDirectionalIntensity}
                min={0}
                max={2.0}
                step={0.1}
              />
            </>
          )}

          {!unlitMode && (
            <div className="mt-4">
              <h4 className={`text-xs mb-2 ${theme.labelMuted}`}>Environment Map</h4>
              <div className="grid grid-cols-3 gap-1">
                {ENVIRONMENT_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    onClick={() => setEnvironmentPreset(preset.value)}
                    className={`px-2 py-1 text-xs rounded transition-colors ${
                      environmentPreset === preset.value ? theme.buttonActive : theme.button
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              {environmentPreset !== 'none' && (
                <div className="mt-2">
                  <Slider
                    label="Environment Intensity"
                    value={environmentIntensity}
                    onChange={setEnvironmentIntensity}
                    min={0}
                    max={3.0}
                    step={0.1}
                  />
                </div>
              )}
            </div>
          )}
        </section>

        {/* Sizing Section */}
        <section>
          <h3 className={`text-xs font-semibold uppercase tracking-wider mb-3 ${theme.sectionTitle}`}>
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
          <h3 className={`text-xs font-semibold uppercase tracking-wider mb-3 ${theme.sectionTitle}`}>
            Colors
          </h3>
          <ColorPicker
            label="Background"
            value={backgroundColor}
            onChange={setBackgroundColor}
          />

          <div className="mt-4">
            <h4 className={`text-xs mb-2 ${theme.labelMuted}`}>Element Colors</h4>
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

        {/* Crystal Section - only for CIF files */}
        {isCrystalStructure() && (
          <section>
            <h3 className={`text-xs font-semibold uppercase tracking-wider mb-3 ${theme.sectionTitle}`}>
              Crystal
            </h3>
            <div className="space-y-3">
              <p className={`text-xs ${theme.labelMuted}`}>Supercell Replication</p>
              <div className="flex gap-2 items-center">
                <div className="flex-1">
                  <label className={`block text-xs mb-1 ${theme.sectionTitle}`}>a</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={supercellA}
                    onChange={(e) => setSupercellA(Math.max(1, parseInt(e.target.value) || 1))}
                    className={`w-full px-2 py-1 text-sm rounded border focus:outline-none ${theme.input}`}
                  />
                </div>
                <span className={`pt-5 ${theme.labelMuted}`}>×</span>
                <div className="flex-1">
                  <label className={`block text-xs mb-1 ${theme.sectionTitle}`}>b</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={supercellB}
                    onChange={(e) => setSupercellB(Math.max(1, parseInt(e.target.value) || 1))}
                    className={`w-full px-2 py-1 text-sm rounded border focus:outline-none ${theme.input}`}
                  />
                </div>
                <span className={`pt-5 ${theme.labelMuted}`}>×</span>
                <div className="flex-1">
                  <label className={`block text-xs mb-1 ${theme.sectionTitle}`}>c</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={supercellC}
                    onChange={(e) => setSupercellC(Math.max(1, parseInt(e.target.value) || 1))}
                    className={`w-full px-2 py-1 text-sm rounded border focus:outline-none ${theme.input}`}
                  />
                </div>
              </div>
              <button
                onClick={handleApplySupercell}
                disabled={supercellA === 1 && supercellB === 1 && supercellC === 1}
                className="w-full px-3 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded transition-colors"
              >
                Apply Supercell ({supercellA}×{supercellB}×{supercellC})
              </button>
            </div>
          </section>
        )}

        {/* Actions */}
        <section>
          <button
            onClick={resetStyles}
            className={`w-full px-3 py-2 text-sm rounded transition-colors ${theme.resetButton}`}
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
