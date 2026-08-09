import { describe, expect, it } from 'vitest';
import { extractWikiLinks } from './linkParser';

describe('extractWikiLinks', () => {
  it('returns an empty array when there are no links', () => {
    expect(extractWikiLinks('Apenas um texto qualquer.')).toEqual([]);
  });

  it('extracts a single wiki link', () => {
    expect(extractWikiLinks('Veja [[Outra Nota]] para mais detalhes.')).toEqual(['Outra Nota']);
  });

  it('extracts multiple distinct links in order of first appearance', () => {
    const content = 'Relacionado a [[Nota A]] e também a [[Nota B]].';
    expect(extractWikiLinks(content)).toEqual(['Nota A', 'Nota B']);
  });

  it('deduplicates repeated links', () => {
    const content = '[[Nota A]] aparece aqui e [[Nota A]] aparece de novo.';
    expect(extractWikiLinks(content)).toEqual(['Nota A']);
  });

  it('trims surrounding whitespace inside the brackets', () => {
    expect(extractWikiLinks('[[  Nota com espaços  ]]')).toEqual(['Nota com espaços']);
  });

  it('ignores empty link brackets', () => {
    expect(extractWikiLinks('[[]] não deve gerar link nenhum')).toEqual([]);
  });
});
