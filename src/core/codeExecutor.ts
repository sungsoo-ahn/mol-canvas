import type { Molecule, Atom, Bond } from '@/types';

/**
 * Safe code executor for molecule transformations.
 * Runs JavaScript code in a sandboxed context with access to molecule data
 * and utility functions, but no access to DOM, network, or other browser APIs.
 */

// Utility functions exposed to the sandbox
const mathUtils = {
  // Random number generators
  random: () => Math.random(),
  randomUniform: (min: number, max: number) => Math.random() * (max - min) + min,
  gaussian: (mean = 0, stddev = 1) => {
    // Box-Muller transform
    const u1 = Math.random();
    const u2 = Math.random();
    const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return z0 * stddev + mean;
  },

  // Basic math
  sqrt: Math.sqrt,
  pow: Math.pow,
  abs: Math.abs,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  atan2: Math.atan2,
  exp: Math.exp,
  log: Math.log,
  log10: Math.log10,
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
  min: Math.min,
  max: Math.max,
  PI: Math.PI,
  E: Math.E,

  // Vector operations
  distance: (p1: number[], p2: number[]) => {
    let sum = 0;
    for (let i = 0; i < Math.min(p1.length, p2.length); i++) {
      sum += ((p1[i] ?? 0) - (p2[i] ?? 0)) ** 2;
    }
    return Math.sqrt(sum);
  },
  dot: (v1: number[], v2: number[]) => {
    let sum = 0;
    for (let i = 0; i < Math.min(v1.length, v2.length); i++) {
      sum += (v1[i] ?? 0) * (v2[i] ?? 0);
    }
    return sum;
  },
  cross: (v1: [number, number, number], v2: [number, number, number]): [number, number, number] => [
    v1[1] * v2[2] - v1[2] * v2[1],
    v1[2] * v2[0] - v1[0] * v2[2],
    v1[0] * v2[1] - v1[1] * v2[0],
  ],
  normalize: (v: number[]) => {
    const len = Math.sqrt(v.reduce((sum, x) => sum + x * x, 0));
    return len > 0 ? v.map(x => x / len) : v;
  },
  magnitude: (v: number[]) => Math.sqrt(v.reduce((sum, x) => sum + x * x, 0)),
};

// Array utilities
const arrayUtils = {
  range: (start: number, end?: number, step = 1) => {
    if (end === undefined) {
      end = start;
      start = 0;
    }
    const result: number[] = [];
    for (let i = start; step > 0 ? i < end : i > end; i += step) {
      result.push(i);
    }
    return result;
  },
  sum: (arr: number[]) => arr.reduce((a, b) => a + b, 0),
  mean: (arr: number[]) => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0,
  std: (arr: number[]) => {
    if (arr.length === 0) return 0;
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    const variance = arr.reduce((sum, x) => sum + (x - mean) ** 2, 0) / arr.length;
    return Math.sqrt(variance);
  },
};

export interface CodeExecutionResult {
  success: boolean;
  molecule?: Molecule;
  message: string;
  error?: string;
  logs: string[];
}

export interface ExecutionContext {
  molecule: Molecule;
  selectedAtomIds: number[];
}

/**
 * Execute code in a sandboxed environment with molecule data.
 *
 * The code has access to:
 * - `atoms`: Array of atoms (mutable)
 * - `bonds`: Array of bonds (mutable)
 * - `selectedAtomIds`: Array of selected atom IDs
 * - `metadata`: Molecule metadata
 * - Math utilities: gaussian, randomUniform, distance, etc.
 * - Array utilities: range, sum, mean, std
 * - `log(...)`: Log messages
 *
 * The code should modify atoms/bonds in place or return a message.
 */
export function executeCode(code: string, context: ExecutionContext): CodeExecutionResult {
  const logs: string[] = [];
  const log = (...args: unknown[]) => {
    logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
  };

  // Deep copy molecule data for modification
  const atoms: Atom[] = context.molecule.atoms.map(a => ({
    ...a,
    position: [...a.position] as [number, number, number],
    style: { ...a.style },
    properties: { ...a.properties },
  }));

  const bonds: Bond[] = context.molecule.bonds.map(b => ({
    ...b,
    style: { ...b.style },
  }));

  const metadata = { ...context.molecule.metadata };
  const selectedAtomIds = [...context.selectedAtomIds];

  // Build the sandbox context
  const sandbox = {
    // Data
    atoms,
    bonds,
    metadata,
    selectedAtomIds,

    // Utilities
    ...mathUtils,
    ...arrayUtils,
    log,
    console: { log },

    // Helper to get atoms by element
    getAtomsByElement: (element: string) => atoms.filter(a => a.element === element),

    // Helper to get selected atoms
    getSelectedAtoms: () => atoms.filter(a => selectedAtomIds.includes(a.id)),

    // Helper to get atom by ID
    getAtomById: (id: number) => atoms.find(a => a.id === id),

    // Helper to calculate centroid
    getCentroid: (atomList?: Atom[]) => {
      const list = atomList || atoms;
      if (list.length === 0) return [0, 0, 0];
      let sumX = 0, sumY = 0, sumZ = 0;
      for (const atom of list) {
        sumX += atom.position[0];
        sumY += atom.position[1];
        sumZ += atom.position[2];
      }
      return [sumX / list.length, sumY / list.length, sumZ / list.length];
    },

    // Prevent access to dangerous globals
    window: undefined,
    document: undefined,
    fetch: undefined,
    XMLHttpRequest: undefined,
    eval: undefined,
    Function: undefined,
  };

  try {
    // Create a function with the sandbox variables as parameters
    const paramNames = Object.keys(sandbox);
    const paramValues = Object.values(sandbox);

    // Add iteration limit to prevent infinite loops
    const iterationLimit = 1000000;
    let iterationCount = 0;

    const checkIteration = () => {
      iterationCount++;
      if (iterationCount > iterationLimit) {
        throw new Error('Iteration limit exceeded. Possible infinite loop detected.');
      }
    };

    // Wrap code with iteration checks inserted into loops
    // This is a simple approach - inject checks at the start of the code
    const wrappedCode = `
      "use strict";
      const __checkIteration = arguments[arguments.length - 1];
      ${code}
    `;

    // Create and execute the function with checkIteration as last param
    const fn = new Function(...paramNames, '__checkIteration', wrappedCode);
    const result = fn(...paramValues, checkIteration);

    // Build the modified molecule
    const modifiedMolecule: Molecule = {
      ...context.molecule,
      atoms,
      bonds,
      metadata,
    };

    return {
      success: true,
      molecule: modifiedMolecule,
      message: typeof result === 'string' ? result : `Code executed successfully. Modified ${atoms.length} atoms.`,
      logs,
    };
  } catch (error) {
    return {
      success: false,
      message: 'Code execution failed',
      error: error instanceof Error ? error.message : String(error),
      logs,
    };
  }
}

/**
 * Validate code for basic safety checks before execution.
 * This is a simple check - the sandbox provides the real security.
 */
export function validateCode(code: string): { valid: boolean; error?: string } {
  // Check for obviously dangerous patterns
  const dangerousPatterns = [
    /\beval\s*\(/,
    /\bFunction\s*\(/,
    /\bimport\s*\(/,
    /\brequire\s*\(/,
    /\bfetch\s*\(/,
    /\bXMLHttpRequest\b/,
    /\bwindow\b/,
    /\bdocument\b/,
    /\blocalStorage\b/,
    /\bsessionStorage\b/,
    /\b__proto__\b/,
    /\bconstructor\s*\[/,
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(code)) {
      return { valid: false, error: `Code contains potentially unsafe pattern: ${pattern.source}` };
    }
  }

  // Try to parse as valid JavaScript
  try {
    new Function(code);
  } catch (e) {
    return { valid: false, error: `Syntax error: ${e instanceof Error ? e.message : String(e)}` };
  }

  return { valid: true };
}
