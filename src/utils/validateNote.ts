import type { Note } from '../types';

/**
 * Used when importing a backup file: the JSON on disk could be anything,
 * so each entry is checked before it's trusted as a `Note` -- rather than
 * letting a malformed item fail deep inside an IndexedDB write with an
 * opaque error, or silently coercing bad data into the store.
 */
export function isValidNote(value: unknown): value is Note {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<Record<keyof Note, unknown>>;

  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.title === 'string' &&
    typeof candidate.content === 'string' &&
    Array.isArray(candidate.tags) &&
    candidate.tags.every(tag => typeof tag === 'string') &&
    typeof candidate.createdAt === 'number' &&
    typeof candidate.updatedAt === 'number'
  );
}
