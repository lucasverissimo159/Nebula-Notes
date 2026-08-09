import { describe, expect, it } from 'vitest';
import { isValidNote } from './validateNote';

function validNote() {
  return {
    id: '1',
    title: 'Título',
    content: 'Conteúdo',
    tags: ['a', 'b'],
    createdAt: 100,
    updatedAt: 200,
  };
}

describe('isValidNote', () => {
  it('accepts a well-formed note', () => {
    expect(isValidNote(validNote())).toBe(true);
  });

  it('rejects null and non-objects', () => {
    expect(isValidNote(null)).toBe(false);
    expect(isValidNote('a string')).toBe(false);
    expect(isValidNote(42)).toBe(false);
  });

  it('rejects a note with a missing id', () => {
    const { id: _id, ...rest } = validNote();
    expect(isValidNote(rest)).toBe(false);
  });

  it('rejects a note with an empty id', () => {
    expect(isValidNote({ ...validNote(), id: '' })).toBe(false);
  });

  it('rejects a note whose tags are not an array of strings', () => {
    expect(isValidNote({ ...validNote(), tags: 'not-an-array' })).toBe(false);
    expect(isValidNote({ ...validNote(), tags: [1, 2, 3] })).toBe(false);
  });

  it('rejects a note with non-numeric timestamps', () => {
    expect(isValidNote({ ...validNote(), createdAt: '100' })).toBe(false);
    expect(isValidNote({ ...validNote(), updatedAt: undefined })).toBe(false);
  });

  it('accepts a note with an empty tags array', () => {
    expect(isValidNote({ ...validNote(), tags: [] })).toBe(true);
  });
});
