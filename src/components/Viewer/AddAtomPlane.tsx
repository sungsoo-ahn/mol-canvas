import { useCallback, useRef } from 'react';
import { ThreeEvent, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useMoleculeStore } from '@/stores/molecule';
import { useStyleStore } from '@/stores/style';
import { useHistoryStore } from '@/stores/history';
import { createAddAtomCommand } from '@/core/commands';
import { createMolecule, createAtom } from '@/core/molecule';

export function AddAtomPlane() {
  const { camera } = useThree();
  const raycaster = useRef(new THREE.Raycaster());
  const lastPointerPos = useRef(new THREE.Vector2());

  const molecule = useMoleculeStore((state) => state.molecule);
  const loadMolecule = useMoleculeStore((state) => state.loadMolecule);
  const selectedElement = useStyleStore((state) => state.selectedElement);

  const handleDoubleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();

      // Calculate position in 3D space
      // Place atom on a plane at z=0 (or at the molecule center if one exists)
      const planeZ = molecule
        ? molecule.atoms.reduce((sum, a) => sum + a.position[2], 0) / Math.max(molecule.atoms.length, 1)
        : 0;

      // Get camera direction for plane orientation
      const cameraDir = new THREE.Vector3();
      camera.getWorldDirection(cameraDir);

      // Use a plane perpendicular to camera
      const planeAtCamera = new THREE.Plane();
      const planePoint = new THREE.Vector3(0, 0, planeZ);
      planeAtCamera.setFromNormalAndCoplanarPoint(cameraDir, planePoint);

      // Cast ray from click point
      const intersection = new THREE.Vector3();
      if (raycaster.current.ray.intersectPlane(planeAtCamera, intersection)) {
        const position: [number, number, number] = [
          intersection.x,
          intersection.y,
          intersection.z,
        ];

        if (molecule) {
          // Add atom to existing molecule using command
          const command = createAddAtomCommand(selectedElement, position);
          useHistoryStore.getState().execute(command);
        } else {
          // Create new molecule with single atom
          const newAtom = createAtom(selectedElement, position);
          const newMolecule = createMolecule([newAtom], []);
          loadMolecule(newMolecule);
        }
      }
    },
    [camera, molecule, loadMolecule, selectedElement]
  );

  // Update raycaster on pointer move for position calculation
  const handlePointerMove = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      lastPointerPos.current.set(
        (e.clientX / window.innerWidth) * 2 - 1,
        -(e.clientY / window.innerHeight) * 2 + 1
      );
      raycaster.current.setFromCamera(lastPointerPos.current, camera);
    },
    [camera]
  );

  return (
    <mesh
      onDoubleClick={handleDoubleClick}
      onPointerMove={handlePointerMove}
      visible={false}
    >
      {/* Large invisible plane to catch clicks */}
      <planeGeometry args={[10000, 10000]} />
      <meshBasicMaterial transparent opacity={0} />
    </mesh>
  );
}
