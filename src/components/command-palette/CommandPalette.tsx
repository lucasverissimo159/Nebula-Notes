import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Download, FileText, Moon, Plus, Sun, Upload, Waypoints } from 'lucide-react';
import { useNotes } from '../../state/NotesContext';
import { useDismissableOverlay } from '../../hooks/useDismissableOverlay';
import type { ThemeMode } from '../../types';

interface CommandPaletteProps {
  onClose: () => void;
  onOpenGraph: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

interface PaletteItem {
  id: string;
  label: string;
  hint?: string;
  icon: ReactNode;
  onSelect: () => void;
}

function downloadBackup(json: string): void {
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `nebula-notes-backup-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function CommandPalette({ onClose, onOpenGraph, theme, onToggleTheme }: CommandPaletteProps) {
  const { notes, search, selectNote, createNote, exportBackup, importBackup } = useNotes();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [importError, setImportError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const importFileRef = useRef<HTMLInputElement>(null);

  useDismissableOverlay(onClose);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function handleImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // allow re-selecting the same file next time
    if (!file) return;

    try {
      const text = await file.text();
      await importBackup(text);
      onClose();
    } catch (error) {
      setImportError(
        error instanceof Error ? error.message : 'Não foi possível importar esse arquivo.'
      );
    }
  }

  const commands: PaletteItem[] = useMemo(
    () => [
      {
        id: 'new-note',
        label: 'Nova nota',
        hint: 'Ctrl+N',
        icon: <Plus size={16} />,
        onSelect: () => {
          void createNote().then(onClose);
        },
      },
      {
        id: 'open-graph',
        label: 'Abrir grafo de conexões',
        hint: 'Ctrl+G',
        icon: <Waypoints size={16} />,
        onSelect: () => {
          onOpenGraph();
          onClose();
        },
      },
      {
        id: 'toggle-theme',
        label: theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro',
        hint: 'Ctrl+Shift+L',
        icon: theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />,
        onSelect: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'export-backup',
        label: 'Exportar backup (.json)',
        icon: <Download size={16} />,
        onSelect: () => {
          downloadBackup(exportBackup());
          onClose();
        },
      },
      {
        id: 'import-backup',
        label: 'Importar backup (.json)',
        icon: <Upload size={16} />,
        onSelect: () => {
          setImportError(null);
          importFileRef.current?.click();
        },
      },
    ],
    [theme, createNote, onOpenGraph, onToggleTheme, exportBackup, onClose]
  );

  const matchedCommands = useMemo(
    () => commands.filter(command => command.label.toLowerCase().includes(query.toLowerCase())),
    [commands, query]
  );

  const noteItems: PaletteItem[] = useMemo(() => {
    const source = query.trim()
      ? search(query)
          .map(result => notes.find(note => note.id === result.documentId))
          .filter((candidate): candidate is NonNullable<typeof candidate> => Boolean(candidate))
      : [...notes].slice(0, 6);

    return source.map(note => ({
      id: note.id,
      label: note.title || 'Sem título',
      hint: note.tags.join(', '),
      icon: <FileText size={16} />,
      onSelect: () => {
        selectNote(note.id);
        onClose();
      },
    }));
  }, [query, search, notes, selectNote, onClose]);

  const allItems = useMemo(() => [...matchedCommands, ...noteItems], [matchedCommands, noteItems]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelectedIndex(index => Math.min(index + 1, allItems.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelectedIndex(index => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      allItems[selectedIndex]?.onSelect();
    }
  }

  return (
    <div className="palette-backdrop" role="presentation" onClick={onClose}>
      <div
        className="palette-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Paleta de comandos"
        onClick={event => event.stopPropagation()}
      >
        <input
          ref={inputRef}
          value={query}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Buscar notas ou comandos..."
          className="palette-input"
          aria-label="Buscar notas ou comandos"
        />

        <div className="palette-list">
          {matchedCommands.length > 0 && <div className="palette-section-label">Comandos</div>}
          {matchedCommands.map((item, index) => (
            <PaletteRow key={item.id} item={item} active={index === selectedIndex} />
          ))}

          {noteItems.length > 0 && <div className="palette-section-label">Notas</div>}
          {noteItems.map((item, index) => (
            <PaletteRow
              key={item.id}
              item={item}
              active={matchedCommands.length + index === selectedIndex}
            />
          ))}

          {allItems.length === 0 && <div className="palette-empty">Nada encontrado.</div>}
        </div>

        {importError && <div className="palette-error">{importError}</div>}

        <input
          ref={importFileRef}
          type="file"
          accept="application/json"
          className="hidden-input"
          onChange={event => void handleImportFile(event)}
        />
      </div>
    </div>
  );
}

function PaletteRow({ item, active }: { item: PaletteItem; active: boolean }) {
  return (
    <button
      className={`palette-row ${active ? 'palette-row--active' : ''}`}
      onClick={item.onSelect}
    >
      <span className="palette-row-icon">{item.icon}</span>
      <span className="palette-row-label">{item.label}</span>
      {item.hint && <span className="palette-row-hint">{item.hint}</span>}
    </button>
  );
}
