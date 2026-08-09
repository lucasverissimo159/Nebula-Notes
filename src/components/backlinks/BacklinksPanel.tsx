import { useMemo } from 'react';
import { Link2 } from 'lucide-react';
import { useNotes } from '../../state/NotesContext';
import { findBacklinks } from '../../core/links/graphBuilder';

interface BacklinksPanelProps {
  noteId: string;
}

export function BacklinksPanel({ noteId }: BacklinksPanelProps) {
  const { notes, selectNote } = useNotes();

  const backlinks = useMemo(() => findBacklinks(noteId, notes), [noteId, notes]);

  if (backlinks.length === 0) return null;

  return (
    <div className="backlinks-panel">
      <div className="backlinks-header">
        <Link2 size={14} aria-hidden="true" />
        <span>
          {backlinks.length} {backlinks.length > 1 ? 'notas referenciam esta' : 'nota referencia esta'}
        </span>
      </div>
      <div className="backlinks-list">
        {backlinks.map(note => (
          <button key={note.id} className="backlinks-item" onClick={() => selectNote(note.id)}>
            {note.title}
          </button>
        ))}
      </div>
    </div>
  );
}
