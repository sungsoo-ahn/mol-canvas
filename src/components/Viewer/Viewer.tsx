import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import { useMoleculeStore } from '@/stores/molecule';
import { useStyleStore } from '@/stores/style';
import { useCameraStore } from '@/stores/camera';
import { MoleculeRenderer } from './MoleculeRenderer';
import { AddAtomPlane } from './AddAtomPlane';
import { RotationController } from './RotationController';
import { CameraController } from './CameraController';
import { AxisIndicator3D } from './AxisIndicator3D';
import { PostEffects } from './PostEffects';

type EnvironmentPreset = 'studio' | 'sunset' | 'dawn' | 'night' | 'warehouse' | 'forest' | 'apartment' | 'city';

export function Viewer() {
  const molecule = useMoleculeStore((state) => state.molecule);
  const isDragging = useMoleculeStore((state) => state.isDragging);
  const isRotationMode = useMoleculeStore((state) => state.isRotationMode);
  const backgroundColor = useStyleStore((state) => state.backgroundColor);
  const ambientIntensity = useStyleStore((state) => state.ambientIntensity);
  const directionalIntensity = useStyleStore((state) => state.directionalIntensity);
  const environmentPreset = useStyleStore((state) => state.environmentPreset);
  const environmentIntensity = useStyleStore((state) => state.environmentIntensity);
  const activeRotationAxis = useCameraStore((state) => state.activeRotationAxis);

  const axisColors = { x: '#ef4444', y: '#22c55e', z: '#3b82f6' };

  return (
    <div className="relative w-full h-full">
      <Canvas className="w-full h-full">
      <color attach="background" args={[backgroundColor]} />
      <PerspectiveCamera makeDefault position={[0, 0, 30]} fov={50} />
      <ambientLight intensity={ambientIntensity} />
      <directionalLight position={[10, 10, 10]} intensity={directionalIntensity} />
      <directionalLight position={[-10, -10, -10]} intensity={directionalIntensity * 0.375} />
      {environmentPreset !== 'none' && (
        <Environment
          preset={environmentPreset as EnvironmentPreset}
          background={false}
          environmentIntensity={environmentIntensity}
        />
      )}
      <OrbitControls
        enablePan={!isDragging && !isRotationMode}
        enableZoom={!isDragging && !isRotationMode}
        enableRotate={!isDragging && !isRotationMode}
        minDistance={5}
        maxDistance={200}
        enableDamping={false}
        rotateSpeed={1.5}
      />
      <CameraController />
      <AxisIndicator3D />
      <AddAtomPlane />
      <RotationController />
      {molecule && <MoleculeRenderer molecule={molecule} />}
      <PostEffects />
    </Canvas>

      {activeRotationAxis && (
        <div
          className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full text-white text-sm font-medium shadow-lg"
          style={{ backgroundColor: axisColors[activeRotationAxis] }}
        >
          Rotating around {activeRotationAxis.toUpperCase()} axis — drag to rotate, press {activeRotationAxis.toUpperCase()} or Esc to exit
        </div>
      )}
    </div>
  );
}
