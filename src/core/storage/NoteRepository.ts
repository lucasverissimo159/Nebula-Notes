import type { Note } from '../../types';

/**
 * Storage is deliberately abstracted behind this interface (the Repository
 * pattern) so the rest of the app never talks to IndexedDB directly.
 * Swapping the persistence strategy -- an in-memory store for tests, a
 * REST backend later on -- means writing one new class that satisfies this
 * contract, with zero changes anywhere else in the codebase.
 */
export interface NoteRepository {
  getAll(): Promise<Note[]>;
  save(note: Note): Promise<Note>;
  remove(id: string): Promise<void>;
}
