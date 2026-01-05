import { create } from 'zustand';

export interface Command {
  execute: () => void;
  undo: () => void;
  description: string;
}

interface HistoryState {
  past: Command[];
  future: Command[];
  maxHistory: number;

  // Actions
  execute: (command: Command) => void;
  record: (command: Command) => void; // Record without executing (for already-done actions)
  undo: () => void;
  redo: () => void;
  clear: () => void;

  // Queries
  canUndo: () => boolean;
  canRedo: () => boolean;
  getUndoDescription: () => string | null;
  getRedoDescription: () => string | null;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  past: [],
  future: [],
  maxHistory: 100,

  execute: (command) => {
    command.execute();
    set((state) => {
      const newPast = [...state.past, command];
      // Limit history size
      if (newPast.length > state.maxHistory) {
        newPast.shift();
      }
      return {
        past: newPast,
        future: [], // Clear redo stack on new action
      };
    });
  },

  // Record a command without executing it (for actions already performed, like drag)
  record: (command) => {
    set((state) => {
      const newPast = [...state.past, command];
      if (newPast.length > state.maxHistory) {
        newPast.shift();
      }
      return {
        past: newPast,
        future: [], // Clear redo stack on new action
      };
    });
  },

  undo: () => {
    const state = get();
    if (state.past.length === 0) return;

    const command = state.past[state.past.length - 1];
    if (!command) return;

    command.undo();
    set({
      past: state.past.slice(0, -1),
      future: [command, ...state.future],
    });
  },

  redo: () => {
    const state = get();
    if (state.future.length === 0) return;

    const command = state.future[0];
    if (!command) return;

    command.execute();
    set({
      past: [...state.past, command],
      future: state.future.slice(1),
    });
  },

  clear: () => set({ past: [], future: [] }),

  canUndo: () => get().past.length > 0,

  canRedo: () => get().future.length > 0,

  getUndoDescription: () => {
    const state = get();
    const command = state.past[state.past.length - 1];
    return command?.description ?? null;
  },

  getRedoDescription: () => {
    const state = get();
    const command = state.future[0];
    return command?.description ?? null;
  },
}));
