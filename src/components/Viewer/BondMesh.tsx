import { memo, useMemo } from 'react';
import type { Bond } from '@/types';
import type { Vector3Tuple } from '@/core/geometry';
import { calculateDistance, calculateMidpoint, calculateBondQuaternion } from '@/core/geometry';
import { useStyleStore } from '@/stores/style';

interface BondMeshProps {
  bond: Bond;
  position1: Vector3Tuple;
  position2: Vector3Tuple;
  color1: string;
  color2: string;
}

export const BondMesh = memo(function BondMesh({
  bond,
  position1,
  position2,
  color1,
  color2,
}: BondMeshProps) {
  const bondScale = useStyleStore((state) => state.bondScale);
  const renderMode = useStyleStore((state) => state.renderMode);

  const bondRadius = renderMode === 'wireframe'
    ? 0.02
    : bond.style.radius * bondScale;

  // Calculate bond geometry
  const { midpoint, length, quaternion, halfLength } = useMemo(() => {
    const mid = calculateMidpoint(position1, position2);
    const len = calculateDistance(position1, position2);
    const quat = calculateBondQuaternion(position1, position2);
    return {
      midpoint: mid,
      length: len,
      quaternion: quat,
      halfLength: len / 2,
    };
  }, [position1, position2]);

  // For half-colored bonds, we render two cylinders
  const midpoint1 = useMemo(() => {
    return calculateMidpoint(position1, midpoint);
  }, [position1, midpoint]);

  const midpoint2 = useMemo(() => {
    return calculateMidpoint(position2, midpoint);
  }, [position2, midpoint]);

  // Use single color if both atoms have same color
  const singleColor = color1 === color2;

  if (singleColor) {
    return (
      <mesh position={midpoint} quaternion={quaternion}>
        <cylinderGeometry args={[bondRadius, bondRadius, length, 16]} />
        <meshStandardMaterial
          color={color1}
          metalness={0.1}
          roughness={0.5}
        />
      </mesh>
    );
  }

  // Two-color bond (each half colored by its atom)
  return (
    <group>
      <mesh position={midpoint1} quaternion={quaternion}>
        <cylinderGeometry args={[bondRadius, bondRadius, halfLength, 16]} />
        <meshStandardMaterial
          color={color1}
          metalness={0.1}
          roughness={0.5}
        />
      </mesh>
      <mesh position={midpoint2} quaternion={quaternion}>
        <cylinderGeometry args={[bondRadius, bondRadius, halfLength, 16]} />
        <meshStandardMaterial
          color={color2}
          metalness={0.1}
          roughness={0.5}
        />
      </mesh>
    </group>
  );
});
