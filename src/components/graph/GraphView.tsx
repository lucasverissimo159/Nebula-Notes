import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { X } from 'lucide-react';
import { useNotes } from '../../state/NotesContext';
import { buildNoteGraph } from '../../core/links/graphBuilder';
import { ForceSimulation } from '../../core/graph/ForceSimulation';
import { useContainerSize } from '../../hooks/useContainerSize';
import { useDismissableOverlay } from '../../hooks/useDismissableOverlay';

interface GraphViewProps {
  onClose: () => void;
}

const SETTLE_FRAMES = 400;

export function GraphView({ onClose }: GraphViewProps) {
  const { notes, selectNote } = useNotes();
  const containerRef = useRef<HTMLDivElement>(null);
  const { width, height } = useContainerSize(containerRef);
  const simulationRef = useRef<ForceSimulation | null>(null);
  const draggedNodeId = useRef<string | null>(null);
  const [, setTick] = useState(0);

  useDismissableOverlay(onClose);

  const graph = useMemo(() => buildNoteGraph(notes), [notes]);

  useEffect(() => {
    if (width === 0 || height === 0) return;

    simulationRef.current = new ForceSimulation(graph.nodes, graph.edges, { width, height });

    let frameId: number;
    let frameCount = 0;

    const step = () => {
      simulationRef.current?.tick();
      setTick(value => value + 1);
      frameCount += 1;
      if (frameCount < SETTLE_FRAMES) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [graph, width, height]);

  function handlePointerDown(nodeId: string) {
    draggedNodeId.current = nodeId;
    simulationRef.current?.reheat();
  }

  function handlePointerMove(event: ReactPointerEvent<SVGSVGElement>) {
    const nodeId = draggedNodeId.current;
    const simulation = simulationRef.current;
    if (!nodeId || !simulation) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const node = simulation.nodes.find(item => item.id === nodeId);
    if (!node) return;

    node.x = event.clientX - rect.left;
    node.y = event.clientY - rect.top;
    node.vx = 0;
    node.vy = 0;
    setTick(value => value + 1);
  }

  function handlePointerUp() {
    draggedNodeId.current = null;
  }

  const nodes = simulationRef.current?.nodes ?? [];
  const nodeById = new Map(nodes.map(node => [node.id, node]));

  return (
    <div className="graph-backdrop" role="presentation" onClick={onClose}>
      <div
        className="graph-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Grafo de conexões"
        onClick={event => event.stopPropagation()}
      >
        <div className="graph-header">
          <h2>Grafo de conexões</h2>
          <button className="icon-button" onClick={onClose} aria-label="Fechar grafo">
            <X size={18} />
          </button>
        </div>

        <div ref={containerRef} className="graph-canvas">
          {graph.nodes.length === 0 ? (
            <p className="graph-empty">Crie notas e conecte-as com [[links]] para ver o grafo.</p>
          ) : (
            <svg
              className="graph-svg"
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
            >
              <defs>
                <linearGradient id="nebula-edge" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="var(--color-nebula-magenta)" />
                  <stop offset="100%" stopColor="var(--color-nebula-cyan)" />
                </linearGradient>
                <radialGradient id="nebula-node-glow">
                  <stop offset="0%" stopColor="var(--color-nebula-magenta)" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="var(--color-nebula-magenta)" stopOpacity="0" />
                </radialGradient>
              </defs>

              {graph.edges.map(edge => {
                const source = nodeById.get(edge.source);
                const target = nodeById.get(edge.target);
                if (!source || !target) return null;
                return (
                  <line
                    key={`${edge.source}-${edge.target}`}
                    x1={source.x}
                    y1={source.y}
                    x2={target.x}
                    y2={target.y}
                    className="graph-edge"
                  />
                );
              })}

              {nodes.map(node => (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  className="graph-node"
                  onPointerDown={() => handlePointerDown(node.id)}
                  onDoubleClick={() => {
                    selectNote(node.id);
                    onClose();
                  }}
                >
                  <circle r={22} className="graph-node-glow" />
                  <circle r={9} className="graph-node-circle" />
                  <text x={15} y={4} className="graph-node-label">
                    {node.label}
                  </text>
                </g>
              ))}
            </svg>
          )}
        </div>
        <p className="graph-hint">Arraste uma nota para reorganizar. Duplo clique para abrir.</p>
      </div>
    </div>
  );
}
