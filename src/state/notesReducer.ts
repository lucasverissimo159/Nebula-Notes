import type { Note } from '../types';

export interface NotesState {
  notes: Note[];
  selectedId: string | null;
  status: 'loading' | 'ready' | 'error';
  errorMessage: string | null;
}

export const initialNotesState: NotesState = {
  notes: [],
  selectedId: null,
  status: 'loading',
  errorMessage: null,
};

export type NotesAction =
  | { type: 'LOAD_SUCCESS'; notes: Note[] }
  | { type: 'LOAD_ERROR'; message: string }
  | { type: 'UPSERT_NOTE'; note: Note; select?: boolean }
  | { type: 'DELETE_NOTE'; id: string }
  | { type: 'SELECT_NOTE'; id: string | null };

function sortByMostRecentlyUpdated(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => b.updatedAt - a.updatedAt);
}

export function notesReducer(state: NotesState, action: NotesAction): NotesState {
  switch (action.type) {
    case 'LOAD_SUCCESS': {
      const sorted = sortByMostRecentlyUpdated(action.notes);
      return {
        ...state,
        notes: sorted,
        status: 'ready',
        selectedId: state.selectedId ?? sorted[0]?.id ?? null,
      };
    }

    case 'LOAD_ERROR':
      return { ...state, status: 'error', errorMessage: action.message };

    case 'UPSERT_NOTE': {
      const exists = state.notes.some(note => note.id === action.note.id);
      const merged = exists
        ? state.notes.map(note => (note.id === action.note.id ? action.note : note))
        : [action.note, ...state.notes];
      // `select` defaults to false on purpose: an autosave (including one
      // flushed after the user already switched notes -- see
      // useDebouncedCallback) must never hijack the current selection.
      // Only an explicit action like creating a note opts in.
      return {
        ...state,
        notes: sortByMostRecentlyUpdated(merged),
        selectedId: action.select ? action.note.id : state.selectedId,
      };
    }

    case 'DELETE_NOTE': {
      const notes = state.notes.filter(note => note.id !== action.id);
      const wasSelected = state.selectedId === action.id;
      return {
        ...state,
        notes,
        selectedId: wasSelected ? (notes[0]?.id ?? null) : state.selectedId,
      };
    }

    case 'SELECT_NOTE':
      return { ...state, selectedId: action.id };

    default:
      return state;
  }
}
