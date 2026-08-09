const WIKI_LINK_PATTERN = /\[\[([^[\]]+)\]\]/g;

/**
 * Extracts the unique set of note titles referenced via `[[Wiki Link]]`
 * syntax inside a block of markdown content, in order of first appearance.
 */
export function extractWikiLinks(content: string): string[] {
  const titles = new Set<string>();
  for (const match of content.matchAll(WIKI_LINK_PATTERN)) {
    const title = match[1].trim();
    if (title.length > 0) titles.add(title);
  }
  return Array.from(titles);
}
