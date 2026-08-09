import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useNotes } from '../../state/NotesContext';
import { useDebouncedCallback } from '../../hooks/useDebouncedCallback';
import { MarkdownPreview } from './MarkdownPreview';
import { SaveStatus, type SaveState } from './SaveStatus';
import { BacklinksPanel } from '../backlinks/BacklinksPanel';
import type { Note } from '../../types';

interface EditorProps {
  note: Note;
}

/**
 * The parent renders this with `key={note.id}` (see App.tsx), so React
 * fully unmounts and remounts the component whenever the selected note
 * changes. That is what lets the local state below start fresh from
 * `note` on every switch, while never re-syncing mid-edit when our own
 * autosave writes back to the same note -- the standard React pattern for
 * "reset state on identity change," with no extra effect required.
 */
export function Editor({ note }: EditorProps) {
  const { updateNote, deleteNote, selectByTitle } = useNotes();
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [tagsInput, setTagsInput] = useState(note.tags.join(', '));
  const [saveState, setSaveState] = useState<SaveState>('saved');

  const { run: debouncedSave, cancel: cancelDebouncedSave } = useDebouncedCallback(
    async (nextTitle: string, nextContent: string, nextTags: string[]) => {
      setSaveState('saving');
      await updateNote(note.id, {
        title: nextTitle || 'Nota sem título',
        content: nextContent,
        tags: nextTags,
      });
      setSaveState('saved');
    },
    600
  );

  function handleChange(nextTitle: string, nextContent: string, nextTagsInput: string) {
    setTitle(nextTitle);
    setContent(nextContent);
    setTagsInput(nextTagsInput);
    setSaveState('pending');

    const tags = nextTagsInput
      .split(',')
      .map(tag => tag.trim())
      .filter(Boolean);
    debouncedSave(nextTitle, nextContent, tags);
  }

  return (
    <div className="editor">
      <div className="editor-toolbar">
        <input
          value={title}
          onChange={event => handleChange(event.target.value, content, tagsInput)}
          placeholder="Título da nota"
          className="editor-title-input"
          aria-label="Título da nota"
        />
        <SaveStatus state={saveState} />
        <button
          className="editor-delete"
          onClick={() => {
            cancelDebouncedSave();
            deleteNote(note.id);
          }}
          aria-label="Excluir nota"
        >
          <Trash2 size={15} />
          Excluir
        </button>
      </div>

      <input
        value={tagsInput}
        onChange={event => handleChange(title, content, event.target.value)}
        placeholder="tags separadas por vírgula"
        className="editor-tags-input"
        aria-label="Tags da nota"
      />

      <div className="editor-panes">
        <textarea
          value={content}
          onChange={event => handleChange(title, event.target.value, tagsInput)}
          placeholder="Escreva em Markdown... use [[Nome da nota]] para linkar outra nota"
          className="editor-textarea"
          aria-label="Conteúdo em Markdown"
          spellCheck={false}
        />
        <MarkdownPreview content={content} onNavigate={selectByTitle} />
      </div>

      <BacklinksPanel noteId={note.id} />
    </div>
  );
}
