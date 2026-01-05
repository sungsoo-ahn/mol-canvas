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
];
