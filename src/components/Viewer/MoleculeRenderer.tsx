import { memo, useMemo } from 'react';
import type { Molecule, Atom } from '@/types';
import { AtomMesh } from './AtomMesh';
import { BondMesh } from './BondMesh';
import { useStyleStore } from '@/stores/style';

interface MoleculeRendererProps {
  molecule: Molecule;
}

export const MoleculeRenderer = memo(function MoleculeRenderer({
  molecule,
}: MoleculeRendererProps) {
  const { atoms, bonds } = molecule;
  const elementStyles = useStyleStore((state) => state.elementStyles);

  // Create a map for quick atom lookup by ID
  const atomMap = useMemo(() => {
    const map = new Map<number, Atom>();
    for (const atom of atoms) {
      map.set(atom.id, atom);
    }
    return map;
  }, [atoms]);

  // Get the color for an atom, checking custom element styles first
  const getAtomColor = (atom: Atom): string => {
    return elementStyles[atom.element]?.color ?? atom.style.color;
  };

  return (
    <group>
      {/* Render bonds first (behind atoms) */}
      {bonds.map((bond) => {
        const atom1 = atomMap.get(bond.atom1);
        const atom2 = atomMap.get(bond.atom2);
        if (!atom1 || !atom2) return null;
        if (!bond.style.visible) return null;

        return (
          <BondMesh
            key={bond.id}
            bond={bond}
            position1={atom1.position}
            position2={atom2.position}
            color1={getAtomColor(atom1)}
            color2={getAtomColor(atom2)}
          />
        );
      })}

      {/* Render atoms */}
      {atoms.map((atom) => {
        if (!atom.style.visible) return null;

        return <AtomMesh key={atom.id} atom={atom} />;
      })}
    </group>
  );
});
