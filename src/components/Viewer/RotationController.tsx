import { useEffect, useRef, useCallback } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useMoleculeStore } from '@/stores/molecule';
import { useHistoryStore } from '@/stores/history';
import { createRotateAtomsCommand } from '@/core/commands';
import { calculateCentroid, type Vector3Tuple } from '@/core/geometry';

interface RotationState {
  isRotating: boolean;
  startX: number;
  startY: number;
  atomIds: number[];
  center: Vector3Tuple;
  oldPositions: Map<number, Vector3Tuple>;
  lockedAxis: 'x' | 'y' | 'z' | null;
  totalAngle: number;
  lastAxis: Vector3Tuple;
}

export function RotationController() {
  const { camera } = useThree();
  const rKeyPressed = useRef(false);
  const rotationState = useRef<RotationState | null>(null);
  const lockedAxis = useRef<'x' | 'y' | 'z' | null>(null);

  const rotateAtoms = useMoleculeStore((state) => state.rotateAtoms);
  const setIsRotationMode = useMoleculeStore((state) => state.setIsRotationMode);

  // Get rotation axis based on mouse movement direction and locked axis
  const getRotationAxis = useCallback((deltaX: number, deltaY: number): Vector3Tuple => {
    if (lockedAxis.current === 'x') return [1, 0, 0];
    if (lockedAxis.current === 'y') return [0, 1, 0];
    if (lockedAxis.current === 'z') return [0, 0, 1];

    // Use camera-relative axes for intuitive rotation
    const cameraRight = new THREE.Vector3();
    const cameraUp = new THREE.Vector3();
    camera.getWorldDirection(new THREE.Vector3());
    cameraRight.setFromMatrixColumn(camera.matrixWorld, 0);
    cameraUp.setFromMatrixColumn(camera.matrixWorld, 1);

    // Horizontal drag rotates around camera's up axis
    // Vertical drag rotates around camera's right axis
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      return [cameraUp.x, cameraUp.y, cameraUp.z];
    } else {
      return [cameraRight.x, cameraRight.y, cameraRight.z];
    }
  }, [camera]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!rotationState.current || !rotationState.current.isRotating) return;

    const deltaX = e.clientX - rotationState.current.startX;
    const deltaY = e.clientY - rotationState.current.startY;

    // Calculate rotation angle based on mouse movement
    const sensitivity = 0.01;
    const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : -deltaY;
    const angle = delta * sensitivity;

    if (Math.abs(angle) < 0.001) return;

    const axis = getRotationAxis(deltaX, deltaY);

    // Apply incremental rotation
    rotateAtoms(
      rotationState.current.atomIds,
      rotationState.current.center,
      axis,
      angle
    );

    // Track total rotation for undo
    rotationState.current.totalAngle += angle;
    rotationState.current.lastAxis = axis;

    // Update start position for next delta
    rotationState.current.startX = e.clientX;
    rotationState.current.startY = e.clientY;
  }, [getRotationAxis, rotateAtoms]);

  const handleMouseUp = useCallback(() => {
    if (!rotationState.current || !rotationState.current.isRotating) return;

    // Only create command if there was actual rotation
    if (Math.abs(rotationState.current.totalAngle) > 0.001) {
      const command = createRotateAtomsCommand(
        rotationState.current.atomIds,
        rotationState.current.center,
        rotationState.current.lastAxis,
        0, // angle is 0 because positions are already updated
        rotationState.current.oldPositions
      );
      useHistoryStore.getState().record(command);
    }

    rotationState.current = null;
    document.body.style.cursor = 'auto';

    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
  }, [handleMouseMove]);

  const handleMouseDown = useCallback((e: MouseEvent) => {
    if (!rKeyPressed.current) return;

    // Get fresh state from store to avoid stale closures
    const store = useMoleculeStore.getState();
    const currentSelectedIds = store.selectedAtomIds;
    const currentMolecule = store.molecule;

    if (currentSelectedIds.size === 0) return;
    if (!currentMolecule) return;

    e.preventDefault();

    const atomIds = Array.from(currentSelectedIds);

    // Get selected atom positions
    const positions: Vector3Tuple[] = [];
    const oldPositions = new Map<number, Vector3Tuple>();

    for (const id of atomIds) {
      const atom = currentMolecule.atoms.find(a => a.id === id);
      if (atom) {
        positions.push(atom.position);
        oldPositions.set(id, [...atom.position] as Vector3Tuple);
      }
    }

    const center = calculateCentroid(positions);

    rotationState.current = {
      isRotating: true,
      startX: e.clientX,
      startY: e.clientY,
      atomIds,
      center,
      oldPositions,
      lockedAxis: lockedAxis.current,
      totalAngle: 0,
      lastAxis: [0, 1, 0],
    };

    document.body.style.cursor = 'crosshair';

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }, [handleMouseMove, handleMouseUp]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Ignore if typing in an input
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement
    ) {
      return;
    }

    if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey) {
      rKeyPressed.current = true;
      setIsRotationMode(true);
      // Get fresh state for cursor
      const currentSelectedIds = useMoleculeStore.getState().selectedAtomIds;
      if (currentSelectedIds.size > 0) {
        document.body.style.cursor = 'crosshair';
      }
    }

    // Axis locking while R is pressed
    if (rKeyPressed.current) {
      if (e.key.toLowerCase() === 'x') {
        lockedAxis.current = 'x';
      } else if (e.key.toLowerCase() === 'y') {
        lockedAxis.current = 'y';
      } else if (e.key.toLowerCase() === 'z') {
        lockedAxis.current = 'z';
      }
    }
  }, [setIsRotationMode]);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    if (e.key.toLowerCase() === 'r') {
      rKeyPressed.current = false;
      lockedAxis.current = null;
      setIsRotationMode(false);
      if (!rotationState.current?.isRotating) {
        document.body.style.cursor = 'auto';
      }
    }

    // Clear axis lock when key is released
    if (e.key.toLowerCase() === 'x' || e.key.toLowerCase() === 'y' || e.key.toLowerCase() === 'z') {
      lockedAxis.current = null;
    }
  }, [setIsRotationMode]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousedown', handleMouseDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleKeyDown, handleKeyUp, handleMouseDown, handleMouseMove, handleMouseUp]);

  // This component doesn't render anything
  return null;
}
