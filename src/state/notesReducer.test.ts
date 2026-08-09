import { describe, expect, it } from 'vitest';
import type { Note } from '../types';
import { initialNotesState, notesReducer } from './notesReducer';

function makeNote(id: string, updatedAt: number): Note {
  return { id, title: `Nota ${id}`, content: '', tags: [], createdAt: updatedAt, updatedAt };
}

describe('notesReducer', () => {
  it('loads notes sorted by most recently updated first', () => {
    const state = notesReducer(initialNotesState, {
      type: 'LOAD_SUCCESS',
      notes: [makeNote('1', 100), makeNote('2', 300), makeNote('3', 200)],
    });
    expect(state.notes.map(n => n.id)).toEqual(['2', '3', '1']);
    expect(state.status).toBe('ready');
  });

  it('selects the most recent note automatically after loading', () => {
    const state = notesReducer(initialNotesState, {
      type: 'LOAD_SUCCESS',
      notes: [makeNote('1', 100), makeNote('2', 300)],
    });
    expect(state.selectedId).toBe('2');
  });

  it('records a load error', () => {
    const state = notesReducer(initialNotesState, { type: 'LOAD_ERROR', message: 'boom' });
    expect(state.status).toBe('error');
    expect(state.errorMessage).toBe('boom');
  });

  it('inserts a new note and selects it when select: true is passed', () => {
    const loaded = notesReducer(initialNotesState, { type: 'LOAD_SUCCESS', notes: [] });
    const state = notesReducer(loaded, {
      type: 'UPSERT_NOTE',
      note: makeNote('1', 100),
      select: true,
    });
    expect(state.notes).toHaveLength(1);
    expect(state.selectedId).toBe('1');
  });

  it('an upsert without select does not change the current selection', () => {
    const loaded = notesReducer(initialNotesState, {
      type: 'LOAD_SUCCESS',
      notes: [makeNote('1', 100), makeNote('2', 200)],
    });
    const selected = notesReducer(loaded, { type: 'SELECT_NOTE', id: '2' });

    // Simulates a background autosave for note 1 landing *after* the user
    // already navigated to note 2 -- selection must stay put.
    const updated = { ...makeNote('1', 900), title: 'Salvo em segundo plano' };
    const state = notesReducer(selected, { type: 'UPSERT_NOTE', note: updated });

    expect(state.selectedId).toBe('2');
    expect(state.notes.find(note => note.id === '1')?.title).toBe('Salvo em segundo plano');
  });

  it('updates an existing note in place instead of duplicating it', () => {
    const loaded = notesReducer(initialNotesState, {
      type: 'LOAD_SUCCESS',
      notes: [makeNote('1', 100)],
    });
    const updated = { ...makeNote('1', 500), title: 'Editado' };
    const state = notesReducer(loaded, { type: 'UPSERT_NOTE', note: updated });
    expect(state.notes).toHaveLength(1);
    expect(state.notes[0].title).toBe('Editado');
  });

  it('deletes a note and falls back to the next available one when it was selected', () => {
    const loaded = notesReducer(initialNotesState, {
      type: 'LOAD_SUCCESS',
      notes: [makeNote('1', 300), makeNote('2', 100)],
    });
    const state = notesReducer(loaded, { type: 'DELETE_NOTE', id: '1' });
    expect(state.notes.map(n => n.id)).toEqual(['2']);
    expect(state.selectedId).toBe('2');
  });

  it('deleting a non-selected note keeps the current selection', () => {
    const loaded = notesReducer(initialNotesState, {
      type: 'LOAD_SUCCESS',
      notes: [makeNote('1', 300), makeNote('2', 100)],
    });
    const selected = notesReducer(loaded, { type: 'SELECT_NOTE', id: '2' });
    const state = notesReducer(selected, { type: 'DELETE_NOTE', id: '1' });
    expect(state.selectedId).toBe('2');
  });

  it('deleting the last remaining note clears the selection', () => {
    const loaded = notesReducer(initialNotesState, {
      type: 'LOAD_SUCCESS',
      notes: [makeNote('1', 100)],
    });
    const state = notesReducer(loaded, { type: 'DELETE_NOTE', id: '1' });
    expect(state.selectedId).toBeNull();
  });
});
