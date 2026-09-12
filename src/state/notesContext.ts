import { createContext } from 'react';
import type { Note, NoteDraft } from '../types';
import type { SearchResult } from '../core/search/InvertedIndex';

export interface NotesContextValue {
  notes: Note[];
  selectedNote: Note | null;
  selectedId: string | null;
  status: 'loading' | 'ready' | 'error';
  errorMessage: string | null;
  createNote: (draft?: Partial<NoteDraft>) => Promise<Note>;
  updateNote: (id: string, changes: Partial<NoteDraft>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  selectNote: (id: string | null) => void;
  selectByTitle: (title: string) => Promise<void>;
  search: (query: string) => SearchResult[];
  exportBackup: () => string;
  importBackup: (json: string) => Promise<void>;
}

export const NotesContext = createContext<NotesContextValue | null>(null);
