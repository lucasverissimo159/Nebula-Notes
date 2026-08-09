interface TagFilterProps {
  tags: string[];
  activeTag: string | null;
  onSelectTag: (tag: string | null) => void;
}

export function TagFilter({ tags, activeTag, onSelectTag }: TagFilterProps) {
  return (
    <div className="tag-filter" role="group" aria-label="Filtrar por tag">
      <button
        className={`tag-filter-chip ${activeTag === null ? 'tag-filter-chip--active' : ''}`}
        onClick={() => onSelectTag(null)}
      >
        Todas
      </button>
      {tags.map(tag => (
        <button
          key={tag}
          className={`tag-filter-chip ${activeTag === tag ? 'tag-filter-chip--active' : ''}`}
          onClick={() => onSelectTag(activeTag === tag ? null : tag)}
        >
          {tag}
        </button>
      ))}
    </div>
  );
}
