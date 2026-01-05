# MolCanvas

LLM-augmented molecular viewer and editor for AI4Science researchers.

## Quick Start with Claude Code

This project is designed for development with Claude Code. The key files:

- **SPEC.md** - Full product specification (features, architecture, phases)
- **CLAUDE.md** - Development conventions for Claude Code
- **package.json** - Dependencies and scripts

### Getting Started

1. **Initialize the project:**
   ```bash
   npm install
   ```

2. **Start developing with Claude Code:**
   ```bash
   claude
   ```

3. **Suggested first prompts for Claude Code:**
   
   Start with scaffolding:
   ```
   Read SPEC.md and CLAUDE.md, then set up the basic project structure 
   with Vite, React, TypeScript, and Tailwind. Create the folder structure 
   defined in CLAUDE.md and add config files (vite.config.ts, tsconfig.json, 
   tailwind.config.js, etc.)
   ```

   Then build incrementally:
   ```
   Create a basic Three.js scene with OrbitControls that renders a simple 
   water molecule (3 spheres for atoms, 2 cylinders for bonds).
   ```

   Then:
   ```
   Add drag-and-drop file loading for XYZ files. Parse the file and display 
   the molecule. Don't use RDKit yet - just parse XYZ format directly.
   ```

### Development Workflow

- Work in small increments. Ask Claude Code to implement one feature at a time.
- Review diffs before accepting changes.
- Commit frequently with descriptive messages.
- Test each feature before moving to the next.

### Project Phases

**Phase 1 (MVP):** 3D viewer + direct editing + LLM chat + custom styling + file I/O

**Phase 2:** Property visualization + Python integration + public release

See SPEC.md for detailed feature breakdown and timeline.

## Tech Stack

- React 18 + TypeScript
- Three.js via @react-three/fiber
- Zustand for state
- Tailwind CSS
- Claude API for LLM
- RDKit.js for molecule parsing (added later)

## License

MIT