import { useStyleStore } from '@/stores/style';
import { getElementData } from '@/core/elements';

const COMMON_ELEMENTS = ['H', 'C', 'N', 'O', 'S', 'P', 'F', 'Cl', 'Br'];

export function ElementPicker() {
  const selectedElement = useStyleStore((state) => state.selectedElement);
  const setSelectedElement = useStyleStore((state) => state.setSelectedElement);

  return (
    <div className="flex items-center gap-1">
      <span className="text-gray-400 text-sm mr-1">Add:</span>
      {COMMON_ELEMENTS.map((element) => {
        const data = getElementData(element);
        const isSelected = selectedElement === element;

        return (
          <button
            key={element}
            onClick={() => setSelectedElement(element)}
            className={`
              w-8 h-8 rounded text-xs font-bold transition-all
              ${isSelected
                ? 'ring-2 ring-blue-400 scale-110'
                : 'hover:scale-105'
              }
            `}
            style={{
              backgroundColor: data.color,
              color: isLightColor(data.color) ? '#000' : '#fff',
            }}
            title={`Add ${element} atom (click empty space)`}
          >
            {element}
          </button>
        );
      })}
    </div>
  );
}

// Helper to determine if a color is light (for text contrast)
function isLightColor(hex: string): boolean {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5;
}
