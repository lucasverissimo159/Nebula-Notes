import { beforeEach, describe, expect, it } from 'vitest';
import type { Note } from '../../types';
import { InMemoryNoteRepository } from './InMemoryNoteRepository';

function makeNote(id: string): Note {
  return { id, title: `Nota ${id}`, content: '', tags: [], createdAt: 0, updatedAt: 0 };
}

describe('InMemoryNoteRepository', () => {
  let repo: InMemoryNoteRepository;

  beforeEach(() => {
    repo = new InMemoryNoteRepository();
  });

  it('starts empty', async () => {
    expect(await repo.getAll()).toEqual([]);
  });

  it('saves and retrieves a note', async () => {
    await repo.save(makeNote('1'));
    const all = await repo.getAll();
    expect(all).toHaveLength(1);
    expect(all[0].id).toBe('1');
  });

  it('overwrites a note that shares an id instead of duplicating it', async () => {
    await repo.save(makeNote('1'));
    await repo.save({ ...makeNote('1'), title: 'Atualizado' });
    const all = await repo.getAll();
    expect(all).toHaveLength(1);
    expect(all[0].title).toBe('Atualizado');
  });

  it('removes a note', async () => {
    await repo.save(makeNote('1'));
    await repo.remove('1');
    expect(await repo.getAll()).toEqual([]);
  });

  it('removing an unknown id is a no-op', async () => {
    await repo.save(makeNote('1'));
    await repo.remove('does-not-exist');
    expect(await repo.getAll()).toHaveLength(1);
  });
});
