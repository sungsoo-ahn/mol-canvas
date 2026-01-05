import { memo, useRef, useCallback, useEffect } from 'react';
import { ThreeEvent, useThree } from '@react-three/fiber';
import { Outlines } from '@react-three/drei';
import * as THREE from 'three';
import type { Atom } from '@/types';
import { useMoleculeStore } from '@/stores/molecule';
import { useStyleStore } from '@/stores/style';
import { useHistoryStore } from '@/stores/history';
import { createMoveAtomsCommand } from '@/core/commands';
import { getMaterialConfig } from '@/core/materials';

interface AtomMeshProps {
  atom: Atom;
}

interface DraggedAtomInfo {
  atomId: number;
  startPosition: [number, number, number];
}

export const AtomMesh = memo(function AtomMesh({ atom }: AtomMeshProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const isDraggingThis = useRef(false);
  const dragPlane = useRef(new THREE.Plane());
  const dragOffset = useRef(new THREE.Vector3());
  const raycasterRef = useRef(new THREE.Raycaster());
  const draggedAtoms = useRef<DraggedAtomInfo[]>([]);
  const lastDragPosition = useRef(new THREE.Vector3());

  const { camera, gl } = useThree();

  const atomScale = useStyleStore((state) => state.atomScale);
  const renderMode = useStyleStore((state) => state.renderMode);
  const elementStyles = useStyleStore((state) => state.elementStyles);
  const materialPreset = useStyleStore((state) => state.materialPreset);
  const outlineEnabled = useStyleStore((state) => state.outlineEnabled);
  const outlineColor = useStyleStore((state) => state.outlineColor);
  const outlineThickness = useStyleStore((state) => state.outlineThickness);
  const unlitMode = useStyleStore((state) => state.unlitMode);

  const materialConfig = getMaterialConfig(materialPreset);

  const isSelected = useMoleculeStore((state) =>
    state.selectedAtomIds.has(atom.id)
  );
  const isHovered = useMoleculeStore(
    (state) => state.hoveredAtomId === atom.id
  );
  const isDragging = useMoleculeStore((state) => state.isDragging);
  const isRotationMode = useMoleculeStore((state) => state.isRotationMode);
  const selectAtom = useMoleculeStore((state) => state.selectAtom);
  const deselectAtom = useMoleculeStore((state) => state.deselectAtom);
  const setHoveredAtom = useMoleculeStore((state) => state.setHoveredAtom);
  const setIsDragging = useMoleculeStore((state) => state.setIsDragging);
  const moveAtom = useMoleculeStore((state) => state.moveAtom);

  // Calculate radius based on render mode
  const radius =
    renderMode === 'space-filling'
      ? atom.style.radius
      : renderMode === 'stick'
        ? 0.15  // Fixed small size for stick mode (same as bond width)
        : renderMode === 'wireframe'
          ? 0.05  // Tiny dots for wireframe
          : atom.style.radius * atomScale;

  // Determine color (selection/hover/dragging override)
  // Check for custom element color in style store, otherwise use atom's default
  const baseColor = elementStyles[atom.element]?.color ?? atom.style.color;
  const color = isDraggingThis.current
    ? '#FF6B6B'
    : isSelected
      ? '#FFD700'
      : isHovered
        ? '#87CEEB'
        : baseColor;

  // Convert mouse event to normalized device coordinates
  const getNDC = useCallback((clientX: number, clientY: number) => {
    const rect = gl.domElement.getBoundingClientRect();
    return new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
  }, [gl]);

  // Handle mouse move during drag
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDraggingThis.current) return;

    const ndc = getNDC(e.clientX, e.clientY);
    raycasterRef.current.setFromCamera(ndc, camera);

    const intersection = new THREE.Vector3();
    if (raycasterRef.current.ray.intersectPlane(dragPlane.current, intersection)) {
      const newPrimaryPos = intersection.clone().add(dragOffset.current);

      // Calculate delta from last position
      const delta = newPrimaryPos.clone().sub(lastDragPosition.current);
      lastDragPosition.current.copy(newPrimaryPos);

      // Move all dragged atoms by the delta
      for (const draggedAtom of draggedAtoms.current) {
        const currentAtom = useMoleculeStore.getState().molecule?.atoms.find(
          a => a.id === draggedAtom.atomId
        );
        if (currentAtom) {
          const newPos: [number, number, number] = [
            currentAtom.position[0] + delta.x,
            currentAtom.position[1] + delta.y,
            currentAtom.position[2] + delta.z,
          ];
          moveAtom(draggedAtom.atomId, newPos);
        }
      }
    }
  }, [camera, getNDC, moveAtom]);

  // Handle mouse up to end drag
  const handleMouseUp = useCallback(() => {
    if (!isDraggingThis.current) return;

    // Create undo command for all moved atoms
    const moves: Array<{
      atomId: number;
      oldPosition: [number, number, number];
      newPosition: [number, number, number];
    }> = [];

    for (const draggedAtom of draggedAtoms.current) {
      const currentAtom = useMoleculeStore.getState().molecule?.atoms.find(
        a => a.id === draggedAtom.atomId
      );
      if (currentAtom) {
        const oldPos = draggedAtom.startPosition;
        const newPos = currentAtom.position;

        // Only record if position actually changed
        if (
          oldPos[0] !== newPos[0] ||
          oldPos[1] !== newPos[1] ||
          oldPos[2] !== newPos[2]
        ) {
          moves.push({
            atomId: draggedAtom.atomId,
            oldPosition: oldPos,
            newPosition: [...newPos] as [number, number, number],
          });
        }
      }
    }

    if (moves.length > 0) {
      const command = createMoveAtomsCommand(moves);
      useHistoryStore.getState().record(command);
    }

    isDraggingThis.current = false;
    draggedAtoms.current = [];
    setIsDragging(false);
    document.body.style.cursor = 'auto';

    // Remove window listeners
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
  }, [setIsDragging, handleMouseMove]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  const handlePointerDown = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();

      const store = useMoleculeStore.getState();
      const selectedIds = store.selectedAtomIds;
      const molecule = store.molecule;

      // Toggle selection on click
      if (isSelected) {
        // If shift is held, just remove this atom from selection
        // If no shift, deselect this atom
        deselectAtom(atom.id);
      } else {
        selectAtom(atom.id, e.shiftKey);
      }

      // Don't start drag when in rotation mode
      if (isRotationMode) return;

      // Determine which atoms to drag
      // If this atom is selected and there are multiple selections, drag all selected
      // Otherwise just drag this atom
      const atomsToDrag: DraggedAtomInfo[] = [];

      if (isSelected && selectedIds.size > 1 && molecule) {
        // Drag all selected atoms
        for (const id of selectedIds) {
          const a = molecule.atoms.find(at => at.id === id);
          if (a) {
            atomsToDrag.push({
              atomId: id,
              startPosition: [...a.position] as [number, number, number],
            });
          }
        }
      } else if (molecule) {
        // Just drag this atom
        atomsToDrag.push({
          atomId: atom.id,
          startPosition: [...atom.position] as [number, number, number],
        });
      }

      draggedAtoms.current = atomsToDrag;

      // Start drag
      isDraggingThis.current = true;
      setIsDragging(true);
      document.body.style.cursor = 'grabbing';

      // Set up drag plane perpendicular to camera at atom position
      const atomPos = new THREE.Vector3(...atom.position);
      lastDragPosition.current.copy(atomPos);

      const cameraDirection = new THREE.Vector3();
      camera.getWorldDirection(cameraDirection);
      dragPlane.current.setFromNormalAndCoplanarPoint(cameraDirection, atomPos);

      // Calculate offset from ray intersection to atom center
      const ndc = getNDC(e.clientX, e.clientY);
      raycasterRef.current.setFromCamera(ndc, camera);

      const intersection = new THREE.Vector3();
      if (raycasterRef.current.ray.intersectPlane(dragPlane.current, intersection)) {
        dragOffset.current.copy(atomPos).sub(intersection);
      }

      // Add window-level listeners for move and up
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    },
    [atom.id, atom.position, camera, getNDC, isSelected, isRotationMode, selectAtom, deselectAtom, setIsDragging, handleMouseMove, handleMouseUp]
  );

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (isDragging) return;
      e.stopPropagation();
      setHoveredAtom(atom.id);
      document.body.style.cursor = 'pointer';
    },
    [isDragging, atom.id, setHoveredAtom]
  );

  const handlePointerOut = useCallback(() => {
    if (isDragging) return;
    setHoveredAtom(null);
    document.body.style.cursor = 'auto';
  }, [isDragging, setHoveredAtom]);

  return (
    <mesh
      ref={meshRef}
      position={atom.position}
      onPointerDown={handlePointerDown}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      <sphereGeometry args={[radius, 32, 32]} />
      {unlitMode ? (
        <meshBasicMaterial color={color} />
      ) : (
        <meshStandardMaterial
          color={color}
          metalness={materialConfig.metalness}
          roughness={materialConfig.roughness}
          flatShading={materialConfig.flatShading}
          emissive={isDraggingThis.current ? '#442222' : isHovered ? '#333333' : '#000000'}
        />
      )}
      {outlineEnabled && (
        <Outlines thickness={outlineThickness} color={outlineColor} />
      )}
    </mesh>
  );
});
