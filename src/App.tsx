import { useState } from 'react';
import { NotesProvider } from './state/NotesContext';
import { useNotes } from './state/useNotes';
import { useTheme } from './hooks/useTheme';
import { useKeyboardShortcut } from './hooks/useKeyboardShortcut';
import { useDismissableOverlay } from './hooks/useDismissableOverlay';
import { TopBar } from './components/layout/TopBar';
import { Sidebar } from './components/sidebar/Sidebar';
import { Editor } from './components/editor/Editor';
import { CommandPalette } from './components/command-palette/CommandPalette';
import { GraphView } from './components/graph/GraphView';

function AppShell() {
  const { status, errorMessage, selectedNote, createNote } = useNotes();
  const { theme, toggleTheme } = useTheme();
  const [isPaletteOpen, setPaletteOpen] = useState(false);
  const [isGraphOpen, setGraphOpen] = useState(false);
  const [isSidebarOpen, setSidebarOpen] = useState(false);

  useKeyboardShortcut({ key: 'k', ctrlOrCmd: true, onTrigger: () => setPaletteOpen(true) });
  useKeyboardShortcut({ key: 'g', ctrlOrCmd: true, onTrigger: () => setGraphOpen(true) });
  useKeyboardShortcut({ key: 'l', ctrlOrCmd: true, shift: true, onTrigger: toggleTheme });
  useKeyboardShortcut({ key: 'n', ctrlOrCmd: true, onTrigger: () => void createNote() });
  useDismissableOverlay(() => setSidebarOpen(false));

  if (status === 'loading') {
    return (
      <div className="status-screen">
        <div className="status-screen-pulse" aria-hidden="true" />
        <p>Carregando notas...</p>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="status-screen">
        <p>Não foi possível carregar as notas.</p>
        {errorMessage && <p className="status-screen-detail">{errorMessage}</p>}
      </div>
    );
  }

  return (
    <div className="app-shell">
      <TopBar
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenPalette={() => setPaletteOpen(true)}
        onOpenGraph={() => setGraphOpen(true)}
        onToggleSidebar={() => setSidebarOpen(open => !open)}
      />

      <div className="app-body">
        {isSidebarOpen && (
          <div
            className="sidebar-backdrop"
            role="presentation"
            onClick={() => setSidebarOpen(false)}
          />
        )}
        <Sidebar open={isSidebarOpen} onNoteSelected={() => setSidebarOpen(false)} />

        <main className="main-panel">
          {selectedNote ? (
            <Editor key={selectedNote.id} note={selectedNote} />
          ) : (
            <div className="empty-state">
              <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
                <line x1="14" y1="16" x2="42" y2="24" className="brand-edge" />
                <line x1="42" y1="24" x2="24" y2="44" className="brand-edge" />
                <line x1="24" y1="44" x2="14" y2="16" className="brand-edge" />
                <circle cx="14" cy="16" r="6" className="brand-node brand-node--magenta" />
                <circle cx="42" cy="24" r="6" className="brand-node brand-node--cyan" />
                <circle cx="24" cy="44" r="6" className="brand-node brand-node--magenta" />
              </svg>
              <p>Nenhuma nota selecionada.</p>
              <button className="empty-state-cta" onClick={() => void createNote()}>
                Criar a primeira nota
              </button>
            </div>
          )}
        </main>
      </div>

      {isPaletteOpen && (
        <CommandPalette
          onClose={() => setPaletteOpen(false)}
          onOpenGraph={() => setGraphOpen(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      )}

      {isGraphOpen && <GraphView onClose={() => setGraphOpen(false)} />}
    </div>
  );
}

export default function App() {
  return (
    <NotesProvider>
      <AppShell />
    </NotesProvider>
  );
}
