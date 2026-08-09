import type { Note } from '../../types';
import type { NoteRepository } from './NoteRepository';

/** Same contract as IndexedDBNoteRepository, backed by a plain Map. Used in
 *  tests (no browser IndexedDB required) and as a template for any future
 *  persistence strategy, e.g. a REST-backed repository. */
export class InMemoryNoteRepository implements NoteRepository {
  private notes = new Map<string, Note>();

  async getAll(): Promise<Note[]> {
    return Array.from(this.notes.values());
  }

  async save(note: Note): Promise<Note> {
    this.notes.set(note.id, note);
    return note;
  }

  async remove(id: string): Promise<void> {
    this.notes.delete(id);
  }
}
