import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useCameraStore, type RotationAxis } from '@/stores/camera';

export function CameraController() {
  const { camera, controls } = useThree();
  const setActiveAxis = useCameraStore((state) => state.setActiveRotationAxis);
  const isRotatingRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const rotationSpeedRef = useRef(0.01);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      const key = e.key.toLowerCase();
      if (['x', 'y', 'z'].includes(key)) {
        // Toggle axis - if same key pressed, deactivate
        const currentAxis = useCameraStore.getState().activeRotationAxis;
        setActiveAxis(currentAxis === key ? null : key as RotationAxis);
      } else if (key === 'escape') {
        setActiveAxis(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setActiveAxis]);

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      const currentAxis = useCameraStore.getState().activeRotationAxis;
      if (currentAxis && e.button === 0) {
        isRotatingRef.current = true;
        lastMouseRef.current = { x: e.clientX, y: e.clientY };

        // Disable orbit controls while doing axis rotation
        if (controls && 'enabled' in controls) {
          (controls as unknown as { enabled: boolean }).enabled = false;
        }
      }
    };

    const handleMouseUp = () => {
      if (isRotatingRef.current) {
        isRotatingRef.current = false;

        // Re-enable orbit controls
        if (controls && 'enabled' in controls) {
          (controls as unknown as { enabled: boolean }).enabled = true;
        }
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      const currentAxis = useCameraStore.getState().activeRotationAxis;
      if (!isRotatingRef.current || !currentAxis) return;

      const deltaX = e.clientX - lastMouseRef.current.x;
      const deltaY = e.clientY - lastMouseRef.current.y;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };

      // Use the dominant mouse movement direction
      const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
      const angle = delta * rotationSpeedRef.current;

      // Rotate camera around the specified world axis at the origin
      const axis = new THREE.Vector3(
        currentAxis === 'x' ? 1 : 0,
        currentAxis === 'y' ? 1 : 0,
        currentAxis === 'z' ? 1 : 0
      );

      // Rotate camera position around the axis
      const position = camera.position.clone();
      position.applyAxisAngle(axis, angle);
      camera.position.copy(position);

      // Keep the up vector aligned with the rotation axis for stability
      // This prevents the view from tilting unexpectedly
      if (currentAxis === 'y') {
        // Rotating around Y - keep up as Y
        camera.up.set(0, 1, 0);
      } else if (currentAxis === 'x') {
        // Rotating around X - keep up perpendicular to X in the current view plane
        const up = camera.up.clone();
        up.applyAxisAngle(axis, angle);
        // Project onto YZ plane and normalize
        up.x = 0;
        if (up.length() > 0.01) {
          up.normalize();
          camera.up.copy(up);
        }
      } else if (currentAxis === 'z') {
        // Rotating around Z - keep up perpendicular to Z in the current view plane
        const up = camera.up.clone();
        up.applyAxisAngle(axis, angle);
        // Project onto XY plane and normalize
        up.z = 0;
        if (up.length() > 0.01) {
          up.normalize();
          camera.up.copy(up);
        }
      }

      // Look at origin
      camera.lookAt(0, 0, 0);

      // Update orbit controls
      if (controls && 'target' in controls && 'update' in controls) {
        (controls as unknown as { update: () => void }).update();
      }
    };

    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [camera, controls]);

  return null;
}
