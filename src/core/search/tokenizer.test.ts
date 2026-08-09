import { describe, expect, it } from 'vitest';
import { tokenize } from './tokenizer';

describe('tokenize', () => {
  it('lower-cases and splits on whitespace', () => {
    expect(tokenize('React E TypeScript')).toEqual(['react', 'typescript']);
  });

  it('strips accents so Portuguese words match consistently', () => {
    expect(tokenize('Índice invertido')).toEqual(['indice', 'invertido']);
  });

  it('drops punctuation', () => {
    expect(tokenize('Olá, mundo! Tudo bem?')).toEqual(['ola', 'mundo', 'tudo', 'bem']);
  });

  it('filters out single-character tokens', () => {
    expect(tokenize('a nota é ótima')).toEqual(['nota', 'otima']);
  });

  it('returns an empty array for blank input', () => {
    expect(tokenize('   ')).toEqual([]);
  });
});
