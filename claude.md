# CLAUDE.md - MolCanvas Development Guide

This file provides context and conventions for Claude Code when working on this project.

## Project Overview

MolCanvas is a web-based molecular viewer and editor that combines direct 3D manipulation with LLM-powered natural language commands. Target users are AI4Science researchers who need more flexibility than traditional tools like PyMOL.

**Read SPEC.md for full requirements.**

## Tech Stack

- **Frontend**: React 18 + TypeScript (strict mode)
- **3D**: Three.js with @react-three/fiber and @react-three/drei
- **State**: Zustand (not Redux)
- **Styling**: Tailwind CSS
- **Build**: Vite
- **Molecule parsing**: RDKit.js (WASM)
- **LLM**: Claude API with function calling

## Code Conventions

### TypeScript

- Strict mode enabled. No `any` types except when absolutely necessary (document why).
- Use interfaces for object shapes, types for unions/primitives.
- Prefer `const` assertions for literal types.
- File naming: `camelCase.ts` for utilities, `PascalCase.tsx` for components.

```typescript
// Good
interface AtomStyle {
  color: string;
  radius: number;
}

// Avoid
type AtomStyle = {
  color: any;
  radius: any;
}
```

### React

- Functional components only. No class components.
- Use hooks for state and effects.
- Keep components small and focused. If a component exceeds ~150 lines, consider splitting.
- Colocate component-specific hooks in the same file or a `hooks/` subdirectory.

```typescript
// Component structure
export function AtomSelector({ onSelect }: AtomSelectorProps) {
  // hooks first
  const [selected, setSelected] = useState<number | null>(null);
  
  // derived state
  const isActive = selected !== null;
  
  // callbacks
  const handleClick = useCallback(() => { ... }, []);
  
  // effects last
  useEffect(() => { ... }, []);
  
  return <div>...</div>;
}
```

### Three.js / React Three Fiber

- Use `@react-three/fiber` components, not raw Three.js in React components.
- Keep Three.js objects (geometries, materials) in refs to avoid recreation.
- Dispose of geometries and materials in cleanup to prevent memory leaks.

```typescript
// Good - using R3F
function Atom({ position, color, radius }: AtomProps) {
  return (
    <mesh position={position}>
      <sphereGeometry args={[radius, 32, 32]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

// Avoid - imperative Three.js mixed with React
function Atom({ position }) {
  const scene = useThree(state => state.scene);
  useEffect(() => {
    const mesh = new THREE.Mesh(...);
    scene.add(mesh);
    // easy to forget cleanup!
  }, []);
}
```

### State Management (Zustand)

- One store per domain: `moleculeStore`, `styleStore`, `historyStore`.
- Use selectors to minimize re-renders.
- Keep actions in the store, not in components.

```typescript
// stores/molecule.ts
interface MoleculeState {
  molecule: Molecule | null;
  selectedAtoms: Set<number>;
  
  // Actions
  loadMolecule: (mol: Molecule) => void;
  deleteAtoms: (ids: number[]) => void;
  selectAtom: (id: number) => void;
}

export const useMoleculeStore = create<MoleculeState>((set, get) => ({
  molecule: null,
  selectedAtoms: new Set(),
  
  loadMolecule: (mol) => set({ molecule: mol, selectedAtoms: new Set() }),
  
  deleteAtoms: (ids) => set((state) => ({
    molecule: state.molecule ? {
      ...state.molecule,
      atoms: state.molecule.atoms.filter(a => !ids.includes(a.id))
    } : null
  })),
}));

// In component - use selector
const selectedAtoms = useMoleculeStore(state => state.selectedAtoms);
```

### File Structure

```
src/
├── components/          # React components
│   ├── Viewer/          # 3D viewer and related
│   ├── Chat/            # LLM chat interface  
│   ├── StylePanel/      # Style controls
│   └── ui/              # Reusable UI (buttons, inputs, etc.)
├── core/                # Pure logic, no React
│   ├── molecule.ts      # Data structures
│   ├── parser.ts        # File parsing
│   ├── operations.ts    # Molecule operations
│   └── geometry.ts      # 3D math utilities
├── llm/                 # Claude API integration
├── stores/              # Zustand stores
├── hooks/               # Shared React hooks
├── types/               # Shared TypeScript types
└── utils/               # Generic utilities
```

### Imports

- Use absolute imports from `src/` via `@/` alias.
- Order: external deps → internal absolute → relative → types

```typescript
import { useState } from 'react';
import { Canvas } from '@react-three/fiber';

import { useMoleculeStore } from '@/stores/molecule';
import { parseXYZ } from '@/core/parser';

import { AtomMesh } from './AtomMesh';

import type { Atom, Bond } from '@/types';
```

## Key Implementation Notes

### Molecule Data Structure

The core `Molecule` interface is defined in `src/types/molecule.ts`. Key points:
- Atom IDs are stable integers (don't reuse deleted IDs within a session).
- Positions are in Angstroms, stored as `[x, y, z]` tuples.
- Support custom element types (strings like "CG1" for coarse-grained).

### RDKit.js Integration

RDKit WASM takes time to load. Handle this gracefully:

```typescript
// Initialize once at app startup
let rdkitModule: RDKitModule | null = null;

export async function initRDKit() {
  if (!rdkitModule) {
    rdkitModule = await initRDKitModule();
  }
  return rdkitModule;
}

// Use loading state in components
const { rdkit, isLoading } = useRDKit();
```

### LLM Function Calling

When implementing Claude API integration:
1. Define functions in `src/llm/functions.ts` matching the schema in SPEC.md.
2. Always show user what will happen before executing (confirmation step).
3. Handle errors gracefully - LLM may produce invalid function calls.

```typescript
// Pattern for LLM responses
interface LLMAction {
  function: string;
  args: Record<string, unknown>;
  explanation: string;  // Human-readable description
}

// Always confirm before executing
const handleLLMResponse = async (action: LLMAction) => {
  const confirmed = await showConfirmation(action.explanation);
  if (confirmed) {
    executeAction(action);
  }
};
```

### Undo/Redo

Use command pattern. Every edit creates a command with `execute()` and `undo()`:

```typescript
interface Command {
  execute(): void;
  undo(): void;
  description: string;
}

// History store manages the stack
const useHistoryStore = create((set, get) => ({
  past: [] as Command[],
  future: [] as Command[],
  
  execute: (cmd: Command) => {
    cmd.execute();
    set(state => ({
      past: [...state.past, cmd],
      future: []
    }));
  },
  
  undo: () => { ... },
  redo: () => { ... }
}));
```

## Common Tasks

### Adding a new molecule operation

1. Add pure function in `src/core/operations.ts`
2. Add action to `moleculeStore`
3. Create Command wrapper for undo/redo
4. Add to LLM function definitions if it should be callable via chat

### Adding a new file format

1. Add parser in `src/core/parser.ts`
2. Add serializer in `src/core/serializer.ts`  
3. Update file type detection in `FileManager` component
4. Add to import/export UI

### Adding a new style option

1. Add to `AtomStyle` or `BondStyle` interface
2. Add control in `StylePanel`
3. Update Three.js materials in `Viewer` to use the style
4. Add to preset save/load

## Testing

- Use Vitest for unit tests (core/ and utils/)
- Use Playwright for E2E tests
- Test files next to source: `parser.ts` → `parser.test.ts`

```bash
npm run test        # Run unit tests
npm run test:e2e    # Run E2E tests
```

## Performance Considerations

- For molecules > 10,000 atoms, use instanced rendering.
- Debounce style changes to avoid excessive re-renders.
- Lazy load RDKit WASM (it's large).
- Use `React.memo` for atom/bond mesh components.

## Environment Variables

```bash
VITE_CLAUDE_API_KEY=sk-...   # Claude API key (user provides their own)
```

Never commit API keys. Users will input their key in the UI or use env var.

## Commands

```bash
npm install          # Install dependencies
npm run dev          # Start dev server (http://localhost:5173)
npm run build        # Production build
npm run preview      # Preview production build
npm run lint         # Run ESLint
npm run typecheck    # Run TypeScript compiler check
```