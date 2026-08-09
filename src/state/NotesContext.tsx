import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import type { Note, NoteDraft } from '../types';
import { initialNotesState, notesReducer } from './notesReducer';
import { IndexedDBNoteRepository } from '../core/storage/IndexedDBNoteRepository';
import type { NoteRepository } from '../core/storage/NoteRepository';
import { InvertedIndex, type SearchResult } from '../core/search/InvertedIndex';
import { generateId } from '../utils/id';
import { createSeedNotes } from '../utils/seedData';
import { isValidNote } from '../utils/validateNote';

interface NotesContextValue {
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

const NotesContext = createContext<NotesContextValue | null>(null);

function indexableText(note: Pick<Note, 'title' | 'content'>): string {
  return `${note.title} ${note.content}`;
}

export function NotesProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(notesReducer, initialNotesState);

  // Lazy-init both refs: the naive `useRef(new X())` form still evaluates
  // `new X()` on every render (only the *assignment* is skipped after the
  // first), which here would silently open a fresh IndexedDB connection
  // on every re-render. Guarding with `if (ref.current === null)` ensures
  // the constructor genuinely runs once.
  const repositoryRef = useRef<NoteRepository | null>(null);
  if (repositoryRef.current === null) {
    repositoryRef.current = new IndexedDBNoteRepository();
  }
  const repository = repositoryRef.current;

  const searchIndexRef = useRef<InvertedIndex | null>(null);
  if (searchIndexRef.current === null) {
    searchIndexRef.current = new InvertedIndex();
  }
  const searchIndex = searchIndexRef.current;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        let notes = await repository.getAll();

        if (notes.length === 0) {
          notes = createSeedNotes();
          await Promise.all(notes.map(note => repository.save(note)));
        }

        if (cancelled) return;

        notes.forEach(note => searchIndex.addDocument(note.id, indexableText(note)));
        dispatch({ type: 'LOAD_SUCCESS', notes });
      } catch (error) {
        if (!cancelled) {
          dispatch({
            type: 'LOAD_ERROR',
            message: error instanceof Error ? error.message : 'Falha ao carregar notas.',
          });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [repository, searchIndex]);

  const persistAndIndex = useCallback(
    async (note: Note, options?: { select?: boolean }) => {
      await repository.save(note);
      searchIndex.addDocument(note.id, indexableText(note));
      dispatch({ type: 'UPSERT_NOTE', note, select: options?.select ?? false });
    },
    [repository, searchIndex]
  );

  const createNote = useCallback(
    async (draft?: Partial<NoteDraft>) => {
      const now = Date.now();
      const note: Note = {
        id: generateId(),
        title: draft?.title?.trim() || 'Nota sem título',
        content: draft?.content ?? '',
        tags: draft?.tags ?? [],
        createdAt: now,
        updatedAt: now,
      };
      // Creating a note is the one case that *should* jump the selection --
      // every other write (autosave, import) must not disturb it.
      await persistAndIndex(note, { select: true });
      return note;
    },
    [persistAndIndex]
  );

  const updateNote = useCallback(
    async (id: string, changes: Partial<NoteDraft>) => {
      const existing = state.notes.find(note => note.id === id);
      if (!existing) return;
      const updated: Note = { ...existing, ...changes, updatedAt: Date.now() };
      await persistAndIndex(updated);
    },
    [state.notes, persistAndIndex]
  );

  const deleteNote = useCallback(
    async (id: string) => {
      await repository.remove(id);
      searchIndex.removeDocument(id);
      dispatch({ type: 'DELETE_NOTE', id });
    },
    [repository, searchIndex]
  );

  const selectNote = useCallback((id: string | null) => {
    dispatch({ type: 'SELECT_NOTE', id });
  }, []);

  const selectByTitle = useCallback(
    async (title: string) => {
      const trimmed = title.trim();
      const existing = state.notes.find(
        note => note.title.toLowerCase() === trimmed.toLowerCase()
      );
      if (existing) {
        selectNote(existing.id);
      } else {
        await createNote({ title: trimmed });
      }
    },
    [state.notes, selectNote, createNote]
  );

  const search = useCallback((query: string) => searchIndex.search(query), [searchIndex]);

  const exportBackup = useCallback(
    () => JSON.stringify({ notes: state.notes }, null, 2),
    [state.notes]
  );

  const importBackup = useCallback(
    async (json: string) => {
      const parsed = JSON.parse(json) as { notes?: unknown };
      if (!Array.isArray(parsed.notes)) {
        throw new Error('Arquivo de backup inválido: esperado um campo "notes" com uma lista.');
      }
      const validNotes = parsed.notes.filter(isValidNote);
      if (validNotes.length === 0) {
        throw new Error('Nenhuma nota válida foi encontrada nesse arquivo.');
      }
      await Promise.all(validNotes.map(note => persistAndIndex(note)));
    },
    [persistAndIndex]
  );

  const selectedNote = useMemo(
    () => state.notes.find(note => note.id === state.selectedId) ?? null,
    [state.notes, state.selectedId]
  );

  const value: NotesContextValue = {
    notes: state.notes,
    selectedNote,
    selectedId: state.selectedId,
    status: state.status,
    errorMessage: state.errorMessage,
    createNote,
    updateNote,
    deleteNote,
    selectNote,
    selectByTitle,
    search,
    exportBackup,
    importBackup,
  };

  return <NotesContext.Provider value={value}>{children}</NotesContext.Provider>;
}

export function useNotes(): NotesContextValue {
  const context = useContext(NotesContext);
  if (!context) {
    throw new Error('useNotes must be used within a NotesProvider');
  }
  return context;
}
