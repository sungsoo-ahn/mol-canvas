# MolCanvas: LLM-Augmented Molecular Editor

## Vision

A unified molecular visualization and editing tool that combines direct 3D manipulation with natural language commands. Designed for AI4Science researchers who need flexibility that traditional chemistry tools don't provide.

**Core insight**: Generative model researchers need to visualize *novel* structures, not just "real" molecules. This means custom atom types, computed properties overlays, and tight integration with ML workflows.

---

## Problem Statement

Researchers working on molecular generative models face three pain points:

1. **Fragmented workflows**: Constant switching between PyMOL (visualization), text editors (structure files), and Python notebooks (model outputs)
2. **No LLM + manipulation hybrid**: You get either mouse-based editing OR text commands, never both
3. **Rigid visualization**: Existing tools assume standard chemistry—no support for pseudo-atoms, coarse-grained models, or property overlays (forces, attention weights)

---

## Target Users

| Priority | User Type | Key Need |
|----------|-----------|----------|
| Primary | KAIST AI4Science group (14 members) | Daily tool for GFlowNet/MOF/catalyst work |
| Secondary | ML researchers building molecular generative models | Debugging and visualizing model outputs |
| Tertiary | Computational chemists | More flexible visualization than PyMOL/Avogadro |

---

## Features by Priority

### MVP (Must-Have)

**3D Viewer**
- Mouse controls: rotate (left-drag), zoom (scroll), pan (right-drag)
- Click-select atoms and bonds
- Atom highlighting on hover

**Direct Editing**
- Click atom → delete
- Click empty space → add atom (with element picker)
- Click two atoms → toggle bond
- Drag atom → move in 3D (with symmetry-aware snapping optional)

**LLM Chat Interface**
- Text input panel (side panel or bottom drawer)
- Natural language commands interpreted via Claude API function calling
- Example commands:
  - "Delete all hydrogens"
  - "Rotate the benzene ring 45 degrees around its center"
  - "Color atoms by partial charge"
  - "Add a carboxyl group to carbon 5"
  - "What's the distance between atoms 3 and 7?"
- Show structured interpretation before executing (user confirms)

**Custom Styling**
- Per-element colors (full RGB/hex control)
- Custom atom type labels (e.g., "CG1" for coarse-grained bead)
- Adjustable atomic radii (VDW, covalent, or arbitrary)
- Bond style: stick, ball-and-stick, wireframe, space-filling
- Background color

**File I/O**
- Import: MOL, MOL2, XYZ, PDB, SDF
- Export: same formats + PNG screenshot
- Custom JSON format preserving all styling and metadata

### Should-Have (Phase 1.5)

**Property Visualization**
- Vector fields: arrows at atom positions (forces, gradients)
- Scalar fields: color atoms by value (charge, energy contribution)
- Isosurface rendering for volumetric data

**Workflow**
- Undo/redo stack (Ctrl+Z, Ctrl+Shift+Z)
- Save/load style presets
- Session autosave to localStorage

### Nice-to-Have (Phase 2+)

**Python Integration**
- Jupyter widget: `from molcanvas import MolCanvas; MolCanvas(mol)`
- REST API for pushing molecules from training scripts
- WebSocket for live updates during optimization

**ML Interpretability**
- Attention weight visualization (node/edge highlighting)
- Contribution heatmaps

**Animation**
- Trajectory playback (MD, optimization paths)
- Interpolation between conformers

---

## Technical Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React)                      │
├──────────────┬──────────────┬──────────────┬────────────────┤
│  3D Viewer   │  Chat Panel  │  Style Panel │  File Manager  │
│  (Three.js)  │              │              │                │
├──────────────┴──────────────┴──────────────┴────────────────┤
│                    State Management (Zustand)                │
├─────────────────────────────────────────────────────────────┤
│              Molecule Core (parsing, manipulation)           │
│                      RDKit.js (WASM)                         │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │   Claude API    │
                    │ (function call) │
                    └─────────────────┘
```

### Key Technical Decisions

| Aspect | Choice | Rationale |
|--------|--------|-----------|
| Platform | Web app (SPA) | Cross-platform, no install, shareable URLs |
| 3D Rendering | Three.js + WebGL | Full shader control, good React integration |
| Frontend | React 18 + TypeScript | Type safety, hooks, large ecosystem |
| State | Zustand | Simpler than Redux, good for 3D state |
| Molecule parsing | RDKit.js (WASM) | Industry standard, most format support |
| LLM | Claude API (function calling) | Structured outputs, reliable instruction following |
| Styling | Tailwind CSS | Rapid UI development |
| Build | Vite | Fast HMR, good TypeScript support |

### Data Model

```typescript
interface Molecule {
  id: string;
  atoms: Atom[];
  bonds: Bond[];
  metadata: Record<string, unknown>;
}

interface Atom {
  id: number;
  element: string;        // Standard or custom (e.g., "CG1")
  position: [number, number, number];
  properties: {
    charge?: number;
    force?: [number, number, number];
    [key: string]: unknown;
  };
  style: AtomStyle;
}

interface AtomStyle {
  color: string;          // Hex color
  radius: number;         // Angstroms
  label?: string;         // Override display label
  visible: boolean;
}

interface Bond {
  id: number;
  atom1: number;          // Atom id
  atom2: number;
  order: number;          // 1, 2, 3, or fractional
  style: BondStyle;
}

interface BondStyle {
  color: string;
  radius: number;
  visible: boolean;
}
```

---

## LLM Function Calling Schema

The Claude API will receive these function definitions:

```typescript
// Core editing functions
deleteAtoms(selector: AtomSelector): void
addAtom(element: string, position: Position, bondTo?: number[]): number
moveatom(atomId: number, newPosition: Position): void
addBond(atom1: number, atom2: number, order?: number): void
deleteBond(atom1: number, atom2: number): void

// Transformations
rotate(selector: AtomSelector, axis: Vector3, angleDegrees: number, center?: Position): void
translate(selector: AtomSelector, vector: Vector3): void

// Styling
setAtomColor(selector: AtomSelector, color: string): void
setAtomRadius(selector: AtomSelector, radius: number): void
colorByProperty(property: string, colormap?: string): void

// Queries
getDistance(atom1: number, atom2: number): number
getAngle(atom1: number, atom2: number, atom3: number): number
countAtoms(selector: AtomSelector): number

// AtomSelector can be:
// - "all"
// - { element: "H" }
// - { ids: [1, 2, 3] }
// - { property: "charge", gt: 0 }
// - { withinDistance: { of: 5, radius: 3.0 } }
```

---

## User Interface Layout

```
┌────────────────────────────────────────────────────────────────┐
│  [File ▾] [Edit ▾] [View ▾] [Style ▾]          [Undo] [Redo]  │
├────────────────────────────────────┬───────────────────────────┤
│                                    │  Style Panel              │
│                                    │  ┌─────────────────────┐  │
│                                    │  │ Element: C ▾        │  │
│        3D Viewer                   │  │ Color: [███] #666   │  │
│        (main canvas)               │  │ Radius: 1.7 Å       │  │
│                                    │  │ Label: C            │  │
│                                    │  └─────────────────────┘  │
│                                    │                           │
│                                    │  Presets: [Default ▾]    │
│                                    │  [Save] [Load]           │
├────────────────────────────────────┴───────────────────────────┤
│  💬 Chat: "Delete all hydrogens"                    [Send ➤]  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ Claude: I'll delete 12 hydrogen atoms. [Confirm] [Cancel]│  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────┘
```

---

## Development Phases

### Phase 1: Internal Prototype (8-12 weeks)

**Week 1-2: Foundation**
- [ ] Project setup (Vite + React + TypeScript)
- [ ] Basic Three.js scene with orbit controls
- [ ] Simple molecule data structure (no RDKit yet)
- [ ] Render hardcoded molecule as spheres + cylinders

**Week 3-4: File I/O + Parsing**
- [ ] Integrate RDKit.js WASM
- [ ] Parse XYZ, MOL, PDB files
- [ ] Export to same formats
- [ ] Drag-and-drop file loading

**Week 5-6: Direct Editing**
- [ ] Click-select atoms (raycasting)
- [ ] Delete selected atoms
- [ ] Add atoms with element picker
- [ ] Drag to move atoms
- [ ] Bond editing

**Week 7-8: LLM Integration**
- [ ] Claude API integration with function calling
- [ ] Chat panel UI
- [ ] Implement core functions (delete, add, move, style)
- [ ] Confirmation flow before executing

**Week 9-10: Styling System**
- [ ] Per-element style controls
- [ ] Custom atom types
- [ ] Style presets save/load
- [ ] Background and lighting controls

**Week 11-12: Polish + Testing**
- [ ] Undo/redo
- [ ] Keyboard shortcuts
- [ ] Error handling
- [ ] Test with real research use cases
- [ ] Bug fixes from group feedback

**Success Criteria**: 3+ group members using it for actual research tasks instead of PyMOL.

### Phase 2: Public Release (+3-4 months)

- Documentation site
- Jupyter widget
- Property visualization (vectors, scalars)
- Animation support
- Open-source release
- Workshop paper / tools track submission

---

## File Structure (Target)

```
molcanvas/
├── public/
│   └── rdkit/              # RDKit WASM files
├── src/
│   ├── components/
│   │   ├── Viewer/         # Three.js 3D viewer
│   │   ├── Chat/           # LLM chat interface
│   │   ├── StylePanel/     # Styling controls
│   │   ├── FileManager/    # Import/export
│   │   └── ui/             # Shared UI components
│   ├── core/
│   │   ├── molecule.ts     # Molecule data structure
│   │   ├── parser.ts       # File parsing (wraps RDKit)
│   │   ├── serializer.ts   # Export functions
│   │   └── operations.ts   # Edit operations
│   ├── llm/
│   │   ├── client.ts       # Claude API client
│   │   ├── functions.ts    # Function definitions
│   │   └── interpreter.ts  # Parse LLM output → operations
│   ├── store/
│   │   ├── molecule.ts     # Molecule state
│   │   ├── style.ts        # Style state
│   │   └── history.ts      # Undo/redo
│   ├── hooks/
│   │   └── ...
│   ├── App.tsx
│   └── main.tsx
├── CLAUDE.md
├── SPEC.md
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
```

---

## Open Questions

1. **Local LLM option?** Some users may want full offline capability. Could support Ollama as alternative backend.
2. **Collaboration?** Real-time multi-user editing would be valuable but adds significant complexity. Defer to Phase 2+.
3. **Plugin system?** Allow users to add custom visualizations/operations. Design for extensibility but implement later.

---

## References

- Three.js: https://threejs.org/
- RDKit.js: https://github.com/rdkit/rdkit-js
- Claude Function Calling: https://docs.anthropic.com/en/docs/build-with-claude/tool-use
- PyMOL (competitor): https://pymol.org/
- 3Dmol.js (similar but less flexible): https://3dmol.csb.pitt.edu/