export type SaveState = 'saved' | 'pending' | 'saving';

const LABELS: Record<SaveState, string> = {
  saved: 'Salvo',
  pending: 'Alterações não salvas',
  saving: 'Salvando...',
};

export function SaveStatus({ state }: { state: SaveState }) {
  return (
    <span className={`save-status save-status--${state}`}>
      <span className="save-status-dot" aria-hidden="true" />
      {LABELS[state]}
    </span>
  );
}
