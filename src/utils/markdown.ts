/**
 * A small, dependency-free markdown renderer.
 *
 * Security: raw input is HTML-escaped *before* any markdown transform
 * runs, so user-typed HTML (e.g. "<script>") can never end up in the DOM
 * as executable markup -- it just renders back as literal text. That
 * ordering matters more than which library does the rendering: escape
 * first, then transform, and there's nothing left to sanitize afterwards.
 *
 * Supported syntax: headings (#, ##, ###), bold, italic, inline code,
 * fenced code blocks, unordered lists, external links, and this app's own
 * [[Wiki Link]] syntax for linking between notes.
 */

export interface MarkdownRenderOptions {
  /** Lower-cased titles of notes that currently exist, used to style
   *  wiki-links differently depending on whether they point at a real note. */
  existingTitles: Set<string>;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderInline(text: string, existingTitles: Set<string>): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
    )
    .replace(/\[\[([^[\]]+)\]\]/g, (_match, rawTitle: string) => {
      const title = rawTitle.trim();
      const exists = existingTitles.has(title.toLowerCase());
      const className = exists ? 'wiki-link' : 'wiki-link wiki-link--missing';
      return `<a href="#" class="${className}" data-wiki-link="${title}">${title}</a>`;
    });
}

export function renderMarkdown(source: string, options: MarkdownRenderOptions): string {
  const escaped = escapeHtml(source);
  const lines = escaped.split('\n');
  const output: string[] = [];

  let inCodeBlock = false;
  let listItems: string[] = [];

  const flushList = () => {
    if (listItems.length > 0) {
      output.push(`<ul>${listItems.join('')}</ul>`);
      listItems = [];
    }
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      output.push(inCodeBlock ? '<pre><code>' : '</code></pre>');
      continue;
    }

    if (inCodeBlock) {
      output.push(line + '\n');
      continue;
    }

    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      flushList();
      const level = heading[1].length;
      output.push(`<h${level}>${renderInline(heading[2], options.existingTitles)}</h${level}>`);
      continue;
    }

    const listItem = /^[-*]\s+(.*)$/.exec(line);
    if (listItem) {
      listItems.push(`<li>${renderInline(listItem[1], options.existingTitles)}</li>`);
      continue;
    }
    flushList();

    if (line.trim().length === 0) continue;

    output.push(`<p>${renderInline(line, options.existingTitles)}</p>`);
  }

  flushList();
  return output.join('\n');
}
