import { describe, expect, it } from 'vitest';
import { renderMarkdown } from './markdown';

const noTitles = new Set<string>();

describe('renderMarkdown', () => {
  it('escapes raw HTML so it cannot execute', () => {
    const html = renderMarkdown('<script>alert(1)</script>', { existingTitles: noTitles });
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('renders headings', () => {
    const html = renderMarkdown('# Título\n## Subtítulo', { existingTitles: noTitles });
    expect(html).toContain('<h1>Título</h1>');
    expect(html).toContain('<h2>Subtítulo</h2>');
  });

  it('renders bold and italic text', () => {
    const html = renderMarkdown('Isto é **importante** e isto é *sutil*.', {
      existingTitles: noTitles,
    });
    expect(html).toContain('<strong>importante</strong>');
    expect(html).toContain('<em>sutil</em>');
  });

  it('renders an unordered list', () => {
    const html = renderMarkdown('- um\n- dois\n- três', { existingTitles: noTitles });
    expect(html).toContain('<ul><li>um</li><li>dois</li><li>três</li></ul>');
  });

  it('renders an existing wiki-link without the "missing" modifier', () => {
    const html = renderMarkdown('[[Nota Existente]]', {
      existingTitles: new Set(['nota existente']),
    });
    expect(html).toContain('class="wiki-link"');
    expect(html).not.toContain('wiki-link--missing');
  });

  it('marks a wiki-link to a non-existent note as missing', () => {
    const html = renderMarkdown('[[Nota Nova]]', { existingTitles: noTitles });
    expect(html).toContain('wiki-link--missing');
  });

  it('renders fenced code blocks verbatim (still escaped)', () => {
    const html = renderMarkdown('```\nconst x = 1;\n```', { existingTitles: noTitles });
    expect(html).toContain('<pre><code>');
    expect(html).toContain('const x = 1;');
  });

  it('renders an external markdown link with target=_blank', () => {
    const html = renderMarkdown('[Anthropic](https://anthropic.com)', {
      existingTitles: noTitles,
    });
    expect(html).toContain('href="https://anthropic.com"');
    expect(html).toContain('target="_blank"');
  });
});
