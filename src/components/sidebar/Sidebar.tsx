import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useNotes } from '../../state/NotesContext';
import { NoteListItem } from './NoteListItem';
import { TagFilter } from './TagFilter';

interface SidebarProps {
  open: boolean;
  onNoteSelected: () => void;
}

export function Sidebar({ open, onNoteSelected }: SidebarProps) {
  const { notes, selectedId, selectNote, createNote, search } = useNotes();
  const [query, setQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    notes.forEach(note => note.tags.forEach(tag => tagSet.add(tag)));
    return Array.from(tagSet).sort();
  }, [notes]);

  const visibleNotes = useMemo(() => {
    let result = notes;

    if (query.trim()) {
      const matches = search(query);
      const order = new Map(matches.map((match, index) => [match.documentId, index]));
      result = result
        .filter(note => order.has(note.id))
        .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    }

    if (activeTag) {
      result = result.filter(note => note.tags.includes(activeTag));
    }

    return result;
  }, [notes, query, activeTag, search]);

  return (
    <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
      <div className="sidebar-search">
        <Search size={15} className="sidebar-search-icon" aria-hidden="true" />
        <input
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="Buscar notas..."
          className="sidebar-search-input"
          aria-label="Buscar notas"
        />
      </div>

      <button
        className="sidebar-new-note"
        onClick={() => {
          setQuery('');
          setActiveTag(null);
          void createNote();
          onNoteSelected();
        }}
      >
        <Plus size={16} />
        Nova nota
      </button>

      {allTags.length > 0 && (
        <TagFilter tags={allTags} activeTag={activeTag} onSelectTag={setActiveTag} />
      )}

      <nav className="sidebar-list" aria-label="Notas">
        {visibleNotes.length === 0 ? (
          <p className="sidebar-empty">Nenhuma nota encontrada.</p>
        ) : (
          visibleNotes.map(note => (
            <NoteListItem
              key={note.id}
              note={note}
              active={note.id === selectedId}
              onSelect={() => {
                selectNote(note.id);
                onNoteSelected();
              }}
            />
          ))
        )}
      </nav>
    </aside>
  );
}
