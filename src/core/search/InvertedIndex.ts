import { tokenize } from './tokenizer';

export interface SearchResult {
  documentId: string;
  score: number;
  matchedTerms: string[];
}

interface PostingEntry {
  documentId: string;
  termFrequency: number;
}

/**
 * A from-scratch inverted index with TF-IDF ranking -- the same family of
 * data structure real search engines (Lucene/Elasticsearch included) use:
 * instead of scanning every note on every keystroke, we keep a
 * term -> documents map, so a lookup only ever touches notes that actually
 * contain the query terms.
 *
 * Scoring follows the classic TF-IDF formulation:
 *   - TF  (term frequency): how often a term appears in a note, normalized
 *     by note length so long notes don't win purely by being long.
 *   - IDF (inverse document frequency): terms that show up in many notes
 *     carry less information, so their weight shrinks logarithmically.
 *
 * Complexity:
 *   - addDocument / removeDocument: O(unique terms in the document)
 *   - search: O(matching postings), not O(total notes in the app)
 */
export class InvertedIndex {
  private postings = new Map<string, PostingEntry[]>();
  private documentLengths = new Map<string, number>();

  get documentCount(): number {
    return this.documentLengths.size;
  }

  addDocument(documentId: string, text: string): void {
    this.removeDocument(documentId);

    const tokens = tokenize(text);
    if (tokens.length === 0) return;

    this.documentLengths.set(documentId, tokens.length);

    const frequencies = new Map<string, number>();
    for (const token of tokens) {
      frequencies.set(token, (frequencies.get(token) ?? 0) + 1);
    }

    frequencies.forEach((termFrequency, term) => {
      const entries = this.postings.get(term) ?? [];
      entries.push({ documentId, termFrequency });
      this.postings.set(term, entries);
    });
  }

  removeDocument(documentId: string): void {
    if (!this.documentLengths.has(documentId)) return;
    this.documentLengths.delete(documentId);

    this.postings.forEach((entries, term) => {
      const next = entries.filter(entry => entry.documentId !== documentId);
      if (next.length === 0) {
        this.postings.delete(term);
      } else {
        this.postings.set(term, next);
      }
    });
  }

  clear(): void {
    this.postings.clear();
    this.documentLengths.clear();
  }

  search(query: string, limit = 20): SearchResult[] {
    const queryTerms = tokenize(query);
    if (queryTerms.length === 0) return [];

    const scores = new Map<string, number>();
    const matches = new Map<string, Set<string>>();

    for (const queryTerm of queryTerms) {
      for (const [term, entries] of this.matchingTerms(queryTerm)) {
        const idf = this.inverseDocumentFrequency(term);
        for (const entry of entries) {
          const docLength = this.documentLengths.get(entry.documentId) ?? 1;
          const normalizedTf = entry.termFrequency / docLength;
          const score = normalizedTf * idf;

          scores.set(entry.documentId, (scores.get(entry.documentId) ?? 0) + score);

          const matchedSet = matches.get(entry.documentId) ?? new Set<string>();
          matchedSet.add(term);
          matches.set(entry.documentId, matchedSet);
        }
      }
    }

    return Array.from(scores.entries())
      .map(([documentId, score]) => ({
        documentId,
        score,
        matchedTerms: Array.from(matches.get(documentId) ?? []),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  /** Exact match plus prefix match, so typing "gra" surfaces "grafo", "graph", etc. */
  private *matchingTerms(queryTerm: string): IterableIterator<[string, PostingEntry[]]> {
    const exact = this.postings.get(queryTerm);
    if (exact) yield [queryTerm, exact];

    for (const [term, entries] of this.postings) {
      if (term !== queryTerm && term.startsWith(queryTerm)) {
        yield [term, entries];
      }
    }
  }

  private inverseDocumentFrequency(term: string): number {
    const documentFrequency = this.postings.get(term)?.length ?? 0;
    if (documentFrequency === 0 || this.documentCount === 0) return 0;
    return Math.log(this.documentCount / documentFrequency) + 1;
  }
}
