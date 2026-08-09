import type { Note } from '../../types';

interface NoteListItemProps {
  note: Note;
  active: boolean;
  onSelect: () => void;
}

export function NoteListItem({ note, active, onSelect }: NoteListItemProps) {
  const preview = note.content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*`[\]]/g, '')
    .trim()
    .slice(0, 90);

  return (
    <button
      className={`note-list-item ${active ? 'note-list-item--active' : ''}`}
      onClick={onSelect}
      aria-current={active}
    >
      <span className="note-list-item-title">{note.title || 'Sem título'}</span>
      {preview && <span className="note-list-item-preview">{preview}</span>}
      {note.tags.length > 0 && (
        <span className="note-list-item-tags">
          {note.tags.map(tag => (
            <span key={tag} className="tag-pill">
              {tag}
            </span>
          ))}
        </span>
      )}
    </button>
  );
}
