import { describe, expect, it } from 'vitest';
import type { Note } from '../../types';
import { buildNoteGraph, findBacklinks } from './graphBuilder';

function makeNote(overrides: Partial<Note> & Pick<Note, 'id' | 'title'>): Note {
  return {
    content: '',
    tags: [],
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

describe('buildNoteGraph', () => {
  it('creates one node per note', () => {
    const notes = [makeNote({ id: '1', title: 'A' }), makeNote({ id: '2', title: 'B' })];
    expect(buildNoteGraph(notes).nodes).toHaveLength(2);
  });

  it('creates an edge when one note links to another by title', () => {
    const notes = [
      makeNote({ id: '1', title: 'A', content: 'liga para [[B]]' }),
      makeNote({ id: '2', title: 'B' }),
    ];
    expect(buildNoteGraph(notes).edges).toEqual([{ source: '1', target: '2' }]);
  });

  it('does not duplicate an edge when both notes link to each other', () => {
    const notes = [
      makeNote({ id: '1', title: 'A', content: '[[B]]' }),
      makeNote({ id: '2', title: 'B', content: '[[A]]' }),
    ];
    expect(buildNoteGraph(notes).edges).toHaveLength(1);
  });

  it('ignores links to titles that do not exist as notes', () => {
    const notes = [makeNote({ id: '1', title: 'A', content: '[[Nota Inexistente]]' })];
    expect(buildNoteGraph(notes).edges).toHaveLength(0);
  });

  it('ignores self-links', () => {
    const notes = [makeNote({ id: '1', title: 'A', content: '[[A]]' })];
    expect(buildNoteGraph(notes).edges).toHaveLength(0);
  });

  it('matches link titles case-insensitively', () => {
    const notes = [
      makeNote({ id: '1', title: 'A', content: '[[minha nota]]' }),
      makeNote({ id: '2', title: 'Minha Nota' }),
    ];
    expect(buildNoteGraph(notes).edges).toHaveLength(1);
  });
});

describe('findBacklinks', () => {
  it('finds notes that reference the target note', () => {
    const notes = [
      makeNote({ id: '1', title: 'A', content: 'menciona [[B]]' }),
      makeNote({ id: '2', title: 'B' }),
      makeNote({ id: '3', title: 'C' }),
    ];
    expect(findBacklinks('2', notes).map(n => n.id)).toEqual(['1']);
  });

  it('returns an empty array when nothing links to the note', () => {
    const notes = [makeNote({ id: '1', title: 'A' }), makeNote({ id: '2', title: 'B' })];
    expect(findBacklinks('2', notes)).toEqual([]);
  });

  it('returns an empty array for an unknown note id', () => {
    const notes = [makeNote({ id: '1', title: 'A' })];
    expect(findBacklinks('does-not-exist', notes)).toEqual([]);
  });
});
