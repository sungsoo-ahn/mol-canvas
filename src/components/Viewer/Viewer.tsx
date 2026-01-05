import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { useMoleculeStore } from '@/stores/molecule';
import { useStyleStore } from '@/stores/style';
import { MoleculeRenderer } from './MoleculeRenderer';
import { AddAtomPlane } from './AddAtomPlane';
import { RotationController } from './RotationController';
import { PostEffects } from './PostEffects';

export function Viewer() {
  const molecule = useMoleculeStore((state) => state.molecule);
  const isDragging = useMoleculeStore((state) => state.isDragging);
  const isRotationMode = useMoleculeStore((state) => state.isRotationMode);
  const backgroundColor = useStyleStore((state) => state.backgroundColor);

  return (
    <Canvas className="w-full h-full">
      <color attach="background" args={[backgroundColor]} />
      <PerspectiveCamera makeDefault position={[0, 0, 30]} fov={50} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 10, 10]} intensity={0.8} />
      <directionalLight position={[-10, -10, -10]} intensity={0.3} />
      <OrbitControls
        enablePan={!isDragging && !isRotationMode}
        enableZoom={!isDragging && !isRotationMode}
        enableRotate={!isDragging && !isRotationMode}
        minDistance={5}
        maxDistance={200}
        enableDamping={false}
        rotateSpeed={1.5}
      />
      <AddAtomPlane />
      <RotationController />
      {molecule && <MoleculeRenderer molecule={molecule} />}
      <PostEffects />
    </Canvas>
  );
}
