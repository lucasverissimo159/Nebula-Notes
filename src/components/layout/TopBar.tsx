import { Command, Menu, Moon, Sun, Waypoints } from 'lucide-react';
import type { ThemeMode } from '../../types';

interface TopBarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenPalette: () => void;
  onOpenGraph: () => void;
  onToggleSidebar: () => void;
}

export function TopBar({
  theme,
  onToggleTheme,
  onOpenPalette,
  onOpenGraph,
  onToggleSidebar,
}: TopBarProps) {
  return (
    <header className="top-bar">
      <button
        className="icon-button top-bar-menu"
        onClick={onToggleSidebar}
        aria-label="Alternar barra lateral"
      >
        <Menu size={18} />
      </button>

      <div className="top-bar-brand">
        <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
          <line x1="5" y1="6" x2="17" y2="9" className="brand-edge" />
          <line x1="17" y1="9" x2="9" y2="17" className="brand-edge" />
          <line x1="9" y1="17" x2="5" y2="6" className="brand-edge" />
          <circle cx="5" cy="6" r="2.6" className="brand-node brand-node--magenta" />
          <circle cx="17" cy="9" r="2.6" className="brand-node brand-node--cyan" />
          <circle cx="9" cy="17" r="2.6" className="brand-node brand-node--magenta" />
        </svg>
        <span>Nébula</span>
      </div>

      <button className="top-bar-search" onClick={onOpenPalette}>
        <Command size={14} />
        <span className="top-bar-search-label">Buscar ou executar um comando</span>
        <kbd className="top-bar-kbd">Ctrl K</kbd>
      </button>

      <div className="top-bar-actions">
        <button className="icon-button" onClick={onOpenGraph} aria-label="Abrir grafo de conexões">
          <Waypoints size={18} />
        </button>
        <button className="icon-button" onClick={onToggleTheme} aria-label="Alternar tema">
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
    </header>
  );
}
