import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import { useCameraStore } from '@/stores/camera';

const AXIS_LENGTH = 100;
const AXIS_COLORS: Record<string, string> = {
  x: '#ef4444', // red
  y: '#22c55e', // green
  z: '#3b82f6', // blue
};

// Pre-defined axis points (memoized outside component)
const AXIS_POINTS: Record<string, [number, number, number][]> = {
  x: [[-AXIS_LENGTH, 0, 0], [AXIS_LENGTH, 0, 0]],
  y: [[0, -AXIS_LENGTH, 0], [0, AXIS_LENGTH, 0]],
  z: [[0, 0, -AXIS_LENGTH], [0, 0, AXIS_LENGTH]],
};

const POSITIVE_POSITIONS: Record<string, [number, number, number]> = {
  x: [AXIS_LENGTH * 0.9, 0, 0],
  y: [0, AXIS_LENGTH * 0.9, 0],
  z: [0, 0, AXIS_LENGTH * 0.9],
};

const NEGATIVE_POSITIONS: Record<string, [number, number, number]> = {
  x: [-AXIS_LENGTH * 0.9, 0, 0],
  y: [0, -AXIS_LENGTH * 0.9, 0],
  z: [0, 0, -AXIS_LENGTH * 0.9],
};

const TORUS_ROTATIONS: Record<string, [number, number, number]> = {
  x: [0, Math.PI / 2, 0],
  y: [Math.PI / 2, 0, 0],
  z: [0, 0, 0],
};

export function AxisIndicator3D() {
  const activeAxis = useCameraStore((state) => state.activeRotationAxis);

  const { points, color, positivePos, negativePos, torusRotation } = useMemo(() => {
    if (!activeAxis) return { points: null, color: '', positivePos: null, negativePos: null, torusRotation: null };
    return {
      points: AXIS_POINTS[activeAxis],
      color: AXIS_COLORS[activeAxis],
      positivePos: POSITIVE_POSITIONS[activeAxis],
      negativePos: NEGATIVE_POSITIONS[activeAxis],
      torusRotation: TORUS_ROTATIONS[activeAxis],
    };
  }, [activeAxis]);

  if (!activeAxis || !points || !positivePos || !negativePos || !torusRotation) return null;

  return (
    <group>
      {/* Main axis line */}
      <Line
        points={points}
        color={color}
        lineWidth={2}
        transparent
        opacity={0.8}
      />

      {/* Positive end indicator (larger sphere) */}
      <mesh position={positivePos}>
        <sphereGeometry args={[0.5, 16, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>

      {/* Negative end indicator (smaller sphere) */}
      <mesh position={negativePos}>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.5} />
      </mesh>

      {/* Center ring to show rotation plane */}
      <mesh rotation={torusRotation}>
        <torusGeometry args={[8, 0.1, 16, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.4} />
      </mesh>
    </group>
  );
}
