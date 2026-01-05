import { memo, useMemo } from 'react';
import { Outlines } from '@react-three/drei';
import * as THREE from 'three';
import type { Bond } from '@/types';
import type { Vector3Tuple } from '@/core/geometry';
import { calculateDistance, calculateMidpoint, calculateBondQuaternion } from '@/core/geometry';
import { useStyleStore } from '@/stores/style';
import { getMaterialConfig } from '@/core/materials';

interface BondMeshProps {
  bond: Bond;
  position1: Vector3Tuple;
  position2: Vector3Tuple;
  color1: string;
  color2: string;
}

// Spacing between parallel bonds for double/triple bonds
const MULTI_BOND_SPACING = 0.15;

export const BondMesh = memo(function BondMesh({
  bond,
  position1,
  position2,
  color1,
  color2,
}: BondMeshProps) {
  const bondScale = useStyleStore((state) => state.bondScale);
  const renderMode = useStyleStore((state) => state.renderMode);
  const materialPreset = useStyleStore((state) => state.materialPreset);
  const outlineEnabled = useStyleStore((state) => state.outlineEnabled);
  const outlineColor = useStyleStore((state) => state.outlineColor);
  const outlineThickness = useStyleStore((state) => state.outlineThickness);
  const unlitMode = useStyleStore((state) => state.unlitMode);

  const materialConfig = getMaterialConfig(materialPreset);

  const baseBondRadius = renderMode === 'wireframe'
    ? 0.02
    : bond.style.radius * bondScale;

  // For multi-bonds, use thinner cylinders
  const bondRadius = bond.order > 1 ? baseBondRadius * 0.6 : baseBondRadius;

  // Calculate bond geometry and offsets for multi-bonds
  const { midpoint, length, quaternion, halfLength, offsets } = useMemo(() => {
    const mid = calculateMidpoint(position1, position2);
    const len = calculateDistance(position1, position2);
    const quat = calculateBondQuaternion(position1, position2);

    // Calculate perpendicular offset for double/triple bonds
    const bondDir = new THREE.Vector3(
      position2[0] - position1[0],
      position2[1] - position1[1],
      position2[2] - position1[2]
    ).normalize();

    // Find a perpendicular vector (cross with up, or right if parallel to up)
    const up = new THREE.Vector3(0, 1, 0);
    let perp = new THREE.Vector3().crossVectors(bondDir, up);
    if (perp.lengthSq() < 0.001) {
      perp = new THREE.Vector3().crossVectors(bondDir, new THREE.Vector3(1, 0, 0));
    }
    perp.normalize();

    // Calculate offsets based on bond order
    let bondOffsets: Vector3Tuple[] = [];
    const spacing = MULTI_BOND_SPACING * bondScale;

    if (bond.order === 1) {
      bondOffsets = [[0, 0, 0]];
    } else if (bond.order === 2) {
      bondOffsets = [
        [perp.x * spacing * 0.5, perp.y * spacing * 0.5, perp.z * spacing * 0.5],
        [-perp.x * spacing * 0.5, -perp.y * spacing * 0.5, -perp.z * spacing * 0.5],
      ];
    } else if (bond.order >= 3) {
      bondOffsets = [
        [0, 0, 0],
        [perp.x * spacing, perp.y * spacing, perp.z * spacing],
        [-perp.x * spacing, -perp.y * spacing, -perp.z * spacing],
      ];
    }

    return {
      midpoint: mid,
      length: len,
      quaternion: quat,
      halfLength: len / 2,
      offsets: bondOffsets,
    };
  }, [position1, position2, bond.order, bondScale]);

  // For half-colored bonds, we render two cylinders per bond line
  const midpoint1 = useMemo(() => {
    return calculateMidpoint(position1, midpoint);
  }, [position1, midpoint]);

  const midpoint2 = useMemo(() => {
    return calculateMidpoint(position2, midpoint);
  }, [position2, midpoint]);

  // Use single color if both atoms have same color
  const singleColor = color1 === color2;

  // Render a single cylinder with offset
  const renderCylinder = (offset: Vector3Tuple, pos: Vector3Tuple, len: number, color: string, key: string) => (
    <mesh
      key={key}
      position={[pos[0] + offset[0], pos[1] + offset[1], pos[2] + offset[2]]}
      quaternion={quaternion}
    >
      <cylinderGeometry args={[bondRadius, bondRadius, len, 12]} />
      {unlitMode ? (
        <meshBasicMaterial color={color} />
      ) : (
        <meshStandardMaterial
          color={color}
          metalness={materialConfig.metalness}
          roughness={materialConfig.roughness}
          flatShading={materialConfig.flatShading}
        />
      )}
      {outlineEnabled && (
        <Outlines thickness={outlineThickness} color={outlineColor} />
      )}
    </mesh>
  );

  if (singleColor) {
    return (
      <group>
        {offsets.map((offset, i) => renderCylinder(offset, midpoint, length, color1, `bond-${i}`))}
      </group>
    );
  }

  // Two-color bond (each half colored by its atom)
  return (
    <group>
      {offsets.map((offset, i) => (
        <group key={`bond-pair-${i}`}>
          {renderCylinder(offset, midpoint1, halfLength, color1, `bond-${i}-1`)}
          {renderCylinder(offset, midpoint2, halfLength, color2, `bond-${i}-2`)}
        </group>
      ))}
    </group>
  );
});
