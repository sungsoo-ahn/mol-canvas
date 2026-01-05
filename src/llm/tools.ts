import type { Tool } from '@anthropic-ai/sdk/resources/messages';

// Tool definitions for Claude to manipulate molecules
export const moleculeTools: Tool[] = [
  {
    name: 'get_molecule_info',
    description: 'Get information about the current molecule including atom count, bond count, and element composition',
    input_schema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
  },
  {
    name: 'get_atoms',
    description: 'Get detailed information about atoms in the molecule. Can filter by element or get all atoms.',
    input_schema: {
      type: 'object' as const,
      properties: {
        element: {
          type: 'string',
          description: 'Filter by element symbol (e.g., "C", "O", "N"). If not provided, returns all atoms.',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of atoms to return. Defaults to 50.',
        },
      },
      required: [],
    },
  },
  {
    name: 'get_bonds',
    description: 'Get information about bonds in the molecule',
    input_schema: {
      type: 'object' as const,
      properties: {
        order: {
          type: 'number',
          description: 'Filter by bond order (1=single, 2=double, 3=triple)',
        },
      },
      required: [],
    },
  },
  {
    name: 'add_atom',
    description: 'Add a new atom to the molecule at the specified position',
    input_schema: {
      type: 'object' as const,
      properties: {
        element: {
          type: 'string',
          description: 'Element symbol (e.g., "C", "O", "N", "H")',
        },
        position: {
          type: 'array',
          items: { type: 'number' },
          description: 'Position as [x, y, z] coordinates in Angstroms',
        },
      },
      required: ['element', 'position'],
    },
  },
  {
    name: 'delete_atoms',
    description: 'Delete atoms by their IDs. Also removes any bonds connected to these atoms.',
    input_schema: {
      type: 'object' as const,
      properties: {
        atom_ids: {
          type: 'array',
          items: { type: 'number' },
          description: 'Array of atom IDs to delete',
        },
      },
      required: ['atom_ids'],
    },
  },
  {
    name: 'move_atom',
    description: 'Move an atom to a new position',
    input_schema: {
      type: 'object' as const,
      properties: {
        atom_id: {
          type: 'number',
          description: 'ID of the atom to move',
        },
        position: {
          type: 'array',
          items: { type: 'number' },
          description: 'New position as [x, y, z] coordinates in Angstroms',
        },
      },
      required: ['atom_id', 'position'],
    },
  },
  {
    name: 'add_bond',
    description: 'Add a bond between two atoms',
    input_schema: {
      type: 'object' as const,
      properties: {
        atom1_id: {
          type: 'number',
          description: 'ID of the first atom',
        },
        atom2_id: {
          type: 'number',
          description: 'ID of the second atom',
        },
        order: {
          type: 'number',
          description: 'Bond order: 1 for single, 2 for double, 3 for triple. Defaults to 1.',
        },
      },
      required: ['atom1_id', 'atom2_id'],
    },
  },
  {
    name: 'delete_bond',
    description: 'Delete a bond by its ID',
    input_schema: {
      type: 'object' as const,
      properties: {
        bond_id: {
          type: 'number',
          description: 'ID of the bond to delete',
        },
      },
      required: ['bond_id'],
    },
  },
  {
    name: 'select_atoms',
    description: 'Select atoms in the viewer by their IDs',
    input_schema: {
      type: 'object' as const,
      properties: {
        atom_ids: {
          type: 'array',
          items: { type: 'number' },
          description: 'Array of atom IDs to select',
        },
      },
      required: ['atom_ids'],
    },
  },
  {
    name: 'clear_selection',
    description: 'Clear the current atom selection',
    input_schema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
  },
  {
    name: 'get_distance',
    description: 'Calculate the distance between two atoms in Angstroms',
    input_schema: {
      type: 'object' as const,
      properties: {
        atom1_id: {
          type: 'number',
          description: 'ID of the first atom',
        },
        atom2_id: {
          type: 'number',
          description: 'ID of the second atom',
        },
      },
      required: ['atom1_id', 'atom2_id'],
    },
  },
  // Style control tools
  {
    name: 'show_style_panel',
    description: 'Show or hide the style panel for adjusting atom sizes, bond widths, and colors',
    input_schema: {
      type: 'object' as const,
      properties: {
        show: {
          type: 'boolean',
          description: 'True to show the panel, false to hide it',
        },
      },
      required: ['show'],
    },
  },
  {
    name: 'set_atom_scale',
    description: 'Set the scale/size of all atoms in the viewer',
    input_schema: {
      type: 'object' as const,
      properties: {
        scale: {
          type: 'number',
          description: 'Atom scale factor (0.1 to 2.0). Default is 0.4.',
        },
      },
      required: ['scale'],
    },
  },
  {
    name: 'set_bond_scale',
    description: 'Set the width/thickness of all bonds in the viewer',
    input_schema: {
      type: 'object' as const,
      properties: {
        scale: {
          type: 'number',
          description: 'Bond scale factor (0.1 to 3.0). Default is 1.0.',
        },
      },
      required: ['scale'],
    },
  },
  {
    name: 'set_background_color',
    description: 'Set the background color of the 3D viewer',
    input_schema: {
      type: 'object' as const,
      properties: {
        color: {
          type: 'string',
          description: 'Hex color code (e.g., "#1a1a2e" for dark blue, "#ffffff" for white)',
        },
      },
      required: ['color'],
    },
  },
  {
    name: 'set_element_color',
    description: 'Set the display color for a specific element type',
    input_schema: {
      type: 'object' as const,
      properties: {
        element: {
          type: 'string',
          description: 'Element symbol (e.g., "C", "O", "N")',
        },
        color: {
          type: 'string',
          description: 'Hex color code (e.g., "#909090" for gray)',
        },
      },
      required: ['element', 'color'],
    },
  },
  {
    name: 'get_style_info',
    description: 'Get current rendering style settings including render mode, material, lighting, and effects',
    input_schema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
  },
  {
    name: 'set_render_mode',
    description: 'Set the molecular rendering mode/style',
    input_schema: {
      type: 'object' as const,
      properties: {
        mode: {
          type: 'string',
          enum: ['ball-and-stick', 'stick', 'space-filling', 'wireframe'],
          description: 'Rendering mode: "ball-and-stick" (default, shows both atoms and bonds), "stick" (thin cylinders), "space-filling" (van der Waals spheres), or "wireframe" (thin lines)',
        },
      },
      required: ['mode'],
    },
  },
  {
    name: 'set_material_preset',
    description: 'Set the material appearance preset for atoms and bonds',
    input_schema: {
      type: 'object' as const,
      properties: {
        preset: {
          type: 'string',
          enum: ['standard', 'glossy', 'matte', 'metallic', 'toon'],
          description: 'Material preset: "standard" (default balanced look), "glossy" (shiny plastic), "matte" (flat, no reflections), "metallic" (chrome-like), or "toon" (cartoon/cel-shaded)',
        },
      },
      required: ['preset'],
    },
  },
  {
    name: 'set_outline',
    description: 'Configure outline/edge effect around atoms and bonds',
    input_schema: {
      type: 'object' as const,
      properties: {
        enabled: {
          type: 'boolean',
          description: 'Enable or disable outlines',
        },
        color: {
          type: 'string',
          description: 'Outline color as hex code (e.g., "#000000" for black)',
        },
        thickness: {
          type: 'number',
          description: 'Outline thickness (0.5 to 20). Default is 1.0.',
        },
      },
      required: ['enabled'],
    },
  },
  {
    name: 'set_ambient_occlusion',
    description: 'Configure ambient occlusion (soft shadows) effect for better depth perception',
    input_schema: {
      type: 'object' as const,
      properties: {
        enabled: {
          type: 'boolean',
          description: 'Enable or disable ambient occlusion',
        },
        intensity: {
          type: 'number',
          description: 'AO intensity (0.1 to 3.0). Default is 1.0.',
        },
      },
      required: ['enabled'],
    },
  },
  {
    name: 'set_lighting',
    description: 'Configure scene lighting intensity',
    input_schema: {
      type: 'object' as const,
      properties: {
        ambient_intensity: {
          type: 'number',
          description: 'Ambient light intensity (0 to 2.0). Default is 0.6. Higher values brighten shadows.',
        },
        directional_intensity: {
          type: 'number',
          description: 'Directional light intensity (0 to 2.0). Default is 0.8. Controls main light brightness.',
        },
      },
      required: [],
    },
  },
  {
    name: 'set_environment_map',
    description: 'Set environment map for realistic reflections on metallic/glossy materials',
    input_schema: {
      type: 'object' as const,
      properties: {
        preset: {
          type: 'string',
          enum: ['none', 'studio', 'sunset', 'dawn', 'night', 'warehouse', 'forest', 'apartment', 'city'],
          description: 'Environment preset. "none" disables reflections, others provide different HDRI environments.',
        },
        intensity: {
          type: 'number',
          description: 'Environment map intensity (0 to 3.0). Default is 1.0.',
        },
      },
      required: ['preset'],
    },
  },
  {
    name: 'set_unlit_mode',
    description: 'Enable or disable unlit mode (flat colors without any shading or lighting effects)',
    input_schema: {
      type: 'object' as const,
      properties: {
        enabled: {
          type: 'boolean',
          description: 'True for flat unlit rendering, false for normal lit rendering',
        },
      },
      required: ['enabled'],
    },
  },
  {
    name: 'rotate_selected_atoms',
    description: 'Rotate the currently selected atoms around their centroid',
    input_schema: {
      type: 'object' as const,
      properties: {
        axis: {
          type: 'string',
          enum: ['x', 'y', 'z'],
          description: 'Rotation axis: "x", "y", or "z"',
        },
        angle: {
          type: 'number',
          description: 'Rotation angle in degrees',
        },
      },
      required: ['axis', 'angle'],
    },
  },
  {
    name: 'create_supercell',
    description: 'Create a supercell by replicating the crystal structure along lattice vectors. Only works for CIF files that have unit cell parameters.',
    input_schema: {
      type: 'object' as const,
      properties: {
        na: {
          type: 'number',
          description: 'Number of unit cells along the a axis (1-10)',
        },
        nb: {
          type: 'number',
          description: 'Number of unit cells along the b axis (1-10)',
        },
        nc: {
          type: 'number',
          description: 'Number of unit cells along the c axis (1-10)',
        },
      },
      required: ['na', 'nb', 'nc'],
    },
  },
  {
    name: 'execute_code',
    description: `Execute JavaScript code to modify the molecule. The code runs in a sandboxed environment with access to:

DATA:
- atoms: Array of {id, element, position: [x,y,z], style, properties} - mutable
- bonds: Array of {id, atom1, atom2, order, style} - mutable
- selectedAtomIds: Array of selected atom IDs
- metadata: Molecule metadata object

MATH UTILITIES:
- gaussian(mean=0, stddev=1): Random number from Gaussian distribution
- randomUniform(min, max): Random number in range
- random(): Random 0-1
- distance(p1, p2): Euclidean distance between points
- sqrt, pow, abs, sin, cos, tan, exp, log, PI, E, etc.
- normalize(v), magnitude(v), dot(v1,v2), cross(v1,v2)

ARRAY UTILITIES:
- range(start, end, step): Generate array of numbers
- sum(arr), mean(arr), std(arr)

HELPERS:
- getAtomsByElement(element): Filter atoms by element
- getSelectedAtoms(): Get currently selected atoms
- getAtomById(id): Find atom by ID
- getCentroid(atomList?): Calculate center of atoms
- log(...): Output messages

Example - Add Gaussian noise to all atom positions:
\`\`\`javascript
for (const atom of atoms) {
  atom.position[0] += gaussian(0, 0.1);
  atom.position[1] += gaussian(0, 0.1);
  atom.position[2] += gaussian(0, 0.1);
}
log("Added Gaussian noise with σ=0.1 to " + atoms.length + " atoms");
\`\`\`

Example - Scale molecule by 2x:
\`\`\`javascript
const center = getCentroid();
for (const atom of atoms) {
  atom.position[0] = center[0] + (atom.position[0] - center[0]) * 2;
  atom.position[1] = center[1] + (atom.position[1] - center[1]) * 2;
  atom.position[2] = center[2] + (atom.position[2] - center[2]) * 2;
}
\`\`\`

Example - Move selected atoms:
\`\`\`javascript
for (const atom of getSelectedAtoms()) {
  atom.position[0] += 5; // Move 5 Angstroms in X
}
\`\`\``,
    input_schema: {
      type: 'object' as const,
      properties: {
        code: {
          type: 'string',
          description: 'JavaScript code to execute. Modify atoms/bonds arrays in place.',
        },
        description: {
          type: 'string',
          description: 'Brief description of what the code does (for undo history)',
        },
      },
      required: ['code', 'description'],
    },
  },
];
