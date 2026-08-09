import { beforeEach, describe, expect, it } from 'vitest';
import { InvertedIndex } from './InvertedIndex';

describe('InvertedIndex', () => {
  let index: InvertedIndex;

  beforeEach(() => {
    index = new InvertedIndex();
  });

  it('returns no results for an empty index', () => {
    expect(index.search('qualquer coisa')).toEqual([]);
  });

  it('finds a document containing the query term', () => {
    index.addDocument('note-1', 'Aprendendo TypeScript com React');
    const results = index.search('typescript');
    expect(results).toHaveLength(1);
    expect(results[0].documentId).toBe('note-1');
  });

  it('is case and accent insensitive', () => {
    index.addDocument('note-1', 'Índice invertido em português');
    expect(index.search('indice')).toHaveLength(1);
    expect(index.search('ÍNDICE')).toHaveLength(1);
  });

  it('ranks the document where the term is relatively more frequent higher', () => {
    index.addDocument('note-1', 'gato gato gato cachorro');
    index.addDocument('note-2', 'gato cachorro cachorro cachorro cachorro cachorro cachorro');
    const results = index.search('gato');
    expect(results[0].documentId).toBe('note-1');
  });

  it('supports prefix matching', () => {
    index.addDocument('note-1', 'Visualização de grafos de conhecimento');
    const results = index.search('graf');
    expect(results).toHaveLength(1);
  });

  it('stops returning a document after it is removed', () => {
    index.addDocument('note-1', 'conteudo temporario');
    index.removeDocument('note-1');
    expect(index.search('temporario')).toEqual([]);
    expect(index.documentCount).toBe(0);
  });

  it('re-indexes a document in place when added twice (no stale postings)', () => {
    index.addDocument('note-1', 'versao um do texto');
    index.addDocument('note-1', 'versao dois completamente diferente');
    expect(index.search('um')).toEqual([]);
    expect(index.search('dois')).toHaveLength(1);
  });

  it('weighs a rare, distinguishing term higher than a common one (IDF)', () => {
    index.addDocument('note-1', 'projeto projeto especial unico');
    index.addDocument('note-2', 'projeto projeto projeto projeto');
    index.addDocument('note-3', 'projeto projeto projeto projeto');
    const results = index.search('especial');
    expect(results[0].documentId).toBe('note-1');
  });

  it('combines scores across multiple query terms', () => {
    index.addDocument('note-1', 'react e typescript juntos');
    index.addDocument('note-2', 'apenas react');
    const results = index.search('react typescript');
    expect(results[0].documentId).toBe('note-1');
    expect(results[0].matchedTerms.sort()).toEqual(['react', 'typescript']);
  });

  it('clear() empties the index completely', () => {
    index.addDocument('note-1', 'algum conteudo');
    index.clear();
    expect(index.documentCount).toBe(0);
    expect(index.search('conteudo')).toEqual([]);
  });
});
