import { useMemo, type MouseEvent } from 'react';
import { useNotes } from '../../state/NotesContext';
import { renderMarkdown } from '../../utils/markdown';

interface MarkdownPreviewProps {
  content: string;
  onNavigate: (title: string) => void;
}

export function MarkdownPreview({ content, onNavigate }: MarkdownPreviewProps) {
  const { notes } = useNotes();

  const existingTitles = useMemo(
    () => new Set(notes.map(note => note.title.toLowerCase())),
    [notes]
  );

  const html = useMemo(
    () => renderMarkdown(content, { existingTitles }),
    [content, existingTitles]
  );

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    const link = target.closest<HTMLElement>('[data-wiki-link]');
    if (!link) return;
    event.preventDefault();
    const title = link.dataset.wikiLink;
    if (title) onNavigate(title);
  }

  return (
    <div
      className="editor-preview"
      onClick={handleClick}
      // Safe: renderMarkdown HTML-escapes all raw input before generating
      // any markup, so there is nothing here for a script tag to hide in.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
