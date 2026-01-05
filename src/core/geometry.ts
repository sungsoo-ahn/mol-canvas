import * as THREE from 'three';

export type Vector3Tuple = [number, number, number];

export function calculateDistance(
  p1: Vector3Tuple,
  p2: Vector3Tuple
): number {
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  const dz = p2[2] - p1[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function calculateMidpoint(
  p1: Vector3Tuple,
  p2: Vector3Tuple
): Vector3Tuple {
  return [
    (p1[0] + p2[0]) / 2,
    (p1[1] + p2[1]) / 2,
    (p1[2] + p2[2]) / 2,
  ];
}

export function calculateDirection(
  from: Vector3Tuple,
  to: Vector3Tuple
): Vector3Tuple {
  const length = calculateDistance(from, to);
  if (length === 0) return [0, 1, 0];

  return [
    (to[0] - from[0]) / length,
    (to[1] - from[1]) / length,
    (to[2] - from[2]) / length,
  ];
}

/**
 * Calculate quaternion to rotate a cylinder from Y-axis to align between two points.
 * Three.js cylinders are oriented along Y-axis by default.
 */
export function calculateBondQuaternion(
  p1: Vector3Tuple,
  p2: Vector3Tuple
): THREE.Quaternion {
  const direction = new THREE.Vector3(
    p2[0] - p1[0],
    p2[1] - p1[1],
    p2[2] - p1[2]
  ).normalize();

  const quaternion = new THREE.Quaternion();

  // Default cylinder orientation is along Y-axis
  const yAxis = new THREE.Vector3(0, 1, 0);

  quaternion.setFromUnitVectors(yAxis, direction);

  return quaternion;
}

export function tupleToVector3(tuple: Vector3Tuple): THREE.Vector3 {
  return new THREE.Vector3(tuple[0], tuple[1], tuple[2]);
}

export function vector3ToTuple(vec: THREE.Vector3): Vector3Tuple {
  return [vec.x, vec.y, vec.z];
}

export function addVectors(
  v1: Vector3Tuple,
  v2: Vector3Tuple
): Vector3Tuple {
  return [v1[0] + v2[0], v1[1] + v2[1], v1[2] + v2[2]];
}

export function subtractVectors(
  v1: Vector3Tuple,
  v2: Vector3Tuple
): Vector3Tuple {
  return [v1[0] - v2[0], v1[1] - v2[1], v1[2] - v2[2]];
}

export function scaleVector(
  v: Vector3Tuple,
  scale: number
): Vector3Tuple {
  return [v[0] * scale, v[1] * scale, v[2] * scale];
}

export function normalizeVector(v: Vector3Tuple): Vector3Tuple {
  const length = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  if (length === 0) return [0, 0, 0];
  return [v[0] / length, v[1] / length, v[2] / length];
}

/**
 * Calculate the geometric centroid of multiple points.
 */
export function calculateCentroid(positions: Vector3Tuple[]): Vector3Tuple {
  if (positions.length === 0) return [0, 0, 0];

  let sumX = 0, sumY = 0, sumZ = 0;
  for (const pos of positions) {
    sumX += pos[0];
    sumY += pos[1];
    sumZ += pos[2];
  }

  const n = positions.length;
  return [sumX / n, sumY / n, sumZ / n];
}

/**
 * Rotate a point around an axis passing through a center point.
 * Uses axis-angle rotation via Three.js.
 */
export function rotatePointAroundAxis(
  point: Vector3Tuple,
  center: Vector3Tuple,
  axis: Vector3Tuple,
  angle: number
): Vector3Tuple {
  const p = new THREE.Vector3(point[0], point[1], point[2]);
  const c = new THREE.Vector3(center[0], center[1], center[2]);
  const a = new THREE.Vector3(axis[0], axis[1], axis[2]).normalize();

  // Translate to origin (center becomes origin)
  p.sub(c);

  // Rotate around axis
  p.applyAxisAngle(a, angle);

  // Translate back
  p.add(c);

  return [p.x, p.y, p.z];
}
