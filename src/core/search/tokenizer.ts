/**
 * Splits raw text into normalized search tokens.
 *
 * Design notes:
 * - Diacritics are stripped so Portuguese words match regardless of accent
 *   (e.g. "índice" and "indice" resolve to the same token).
 * - There is deliberately no stop-word list. Under TF-IDF, a word that
 *   shows up in nearly every document already collapses toward a near-zero
 *   IDF weight (see InvertedIndex), so it barely moves the final score.
 *   Hand-maintaining a stop-word list would just duplicate what the math
 *   already does, while risking silently dropping short, meaningful words.
 */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .map(token => token.trim())
    .filter(token => token.length > 1);
}
