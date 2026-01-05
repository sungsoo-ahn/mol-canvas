import { EffectComposer, N8AO } from '@react-three/postprocessing';
import { useStyleStore } from '@/stores/style';

export function PostEffects() {
  const aoEnabled = useStyleStore((state) => state.aoEnabled);
  const aoIntensity = useStyleStore((state) => state.aoIntensity);

  if (!aoEnabled) return null;

  return (
    <EffectComposer>
      <N8AO
        aoRadius={2}
        intensity={aoIntensity}
        aoSamples={6}
        denoiseSamples={4}
      />
    </EffectComposer>
  );
}
