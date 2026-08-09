import type { Note } from '../../types';
import { extractWikiLinks } from './linkParser';

export interface GraphNode {
  id: string;
  label: string;
  tags: string[];
}

export interface GraphEdge {
  source: string;
  target: string;
}

export interface NoteGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

/**
 * Builds an undirected graph of notes connected by [[wiki links]].
 * A link to a title that doesn't match any existing note is skipped here --
 * it still renders as a "create new note" link in the editor, it just
 * doesn't become a graph edge until that note exists.
 */
export function buildNoteGraph(notes: Note[]): NoteGraph {
  const idByLowerTitle = new Map(notes.map(note => [note.title.toLowerCase(), note.id]));
  const nodes: GraphNode[] = notes.map(note => ({
    id: note.id,
    label: note.title,
    tags: note.tags,
  }));

  const edges: GraphEdge[] = [];
  const seenPairs = new Set<string>();

  for (const note of notes) {
    for (const linkedTitle of extractWikiLinks(note.content)) {
      const targetId = idByLowerTitle.get(linkedTitle.toLowerCase());
      if (!targetId || targetId === note.id) continue;

      const pairKey = [note.id, targetId].sort().join('::');
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);

      edges.push({ source: note.id, target: targetId });
    }
  }

  return { nodes, edges };
}

/** Notes that link to the given note, i.e. its incoming references. */
export function findBacklinks(noteId: string, notes: Note[]): Note[] {
  const target = notes.find(note => note.id === noteId);
  if (!target) return [];

  const targetTitle = target.title.toLowerCase();
  return notes.filter(note => {
    if (note.id === noteId) return false;
    return extractWikiLinks(note.content).some(
      linkedTitle => linkedTitle.toLowerCase() === targetTitle
    );
  });
}
