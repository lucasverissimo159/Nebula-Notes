export interface SimulationNode {
  id: string;
  label: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface SimulationEdge {
  source: string;
  target: string;
}

export interface ForceSimulationOptions {
  width: number;
  height: number;
  repulsion?: number;
  springLength?: number;
  springStrength?: number;
  damping?: number;
  centerStrength?: number;
}

interface ResolvedOptions {
  repulsion: number;
  springLength: number;
  springStrength: number;
  damping: number;
  centerStrength: number;
}

const DEFAULT_OPTIONS: ResolvedOptions = {
  repulsion: 2800,
  springLength: 110,
  springStrength: 0.06,
  damping: 0.82,
  centerStrength: 0.015,
};

/**
 * A minimal force-directed graph layout, in the spirit of d3-force but
 * written from scratch to keep this project's core dependency-free.
 *
 * Three forces combine on every tick():
 *   1. Repulsion  -- every pair of nodes pushes the other away, like two
 *      like-signed charges (Coulomb's law: F ~ 1 / distance^2).
 *   2. Attraction -- nodes joined by an edge are pulled toward a resting
 *      distance by a spring (Hooke's law: F ~ distance - restingLength).
 *   3. Gravity    -- a gentle pull toward the canvas center keeps
 *      disconnected notes from drifting off-screen.
 *
 * `alpha` models the system's remaining "energy" and decays every tick, so
 * the layout settles instead of jittering forever. Dragging a node calls
 * reheat() to bring the simulation back to life for that interaction.
 *
 * Complexity: repulsion is O(n^2) per tick, which is fine for the hundreds
 * of notes a personal notes app realistically has. A much larger graph
 * would want a spatial partition (quadtree / Barnes-Hut) -- the same
 * technique d3-force itself uses -- documented here as the obvious next
 * step rather than solved prematurely.
 */
export class ForceSimulation {
  nodes: SimulationNode[];
  edges: SimulationEdge[];
  alpha = 1;

  private width: number;
  private height: number;
  private options: ResolvedOptions;

  constructor(
    nodes: { id: string; label: string }[],
    edges: SimulationEdge[],
    options: ForceSimulationOptions
  ) {
    this.width = options.width;
    this.height = options.height;
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.edges = edges;

    const count = Math.max(nodes.length, 1);
    this.nodes = nodes.map((node, index) => {
      const angle = (index / count) * Math.PI * 2;
      const radius = Math.min(this.width, this.height) / 3;
      return {
        id: node.id,
        label: node.label,
        x: this.width / 2 + Math.cos(angle) * radius,
        y: this.height / 2 + Math.sin(angle) * radius,
        vx: 0,
        vy: 0,
      };
    });
  }

  tick(): void {
    const { repulsion, springLength, springStrength, damping, centerStrength } = this.options;
    const nodeById = new Map(this.nodes.map(node => [node.id, node]));

    for (let i = 0; i < this.nodes.length; i++) {
      for (let j = i + 1; j < this.nodes.length; j++) {
        const a = this.nodes[i];
        const b = this.nodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let distanceSquared = dx * dx + dy * dy;

        if (distanceSquared < 0.01) {
          dx = 0.1;
          dy = 0.1;
          distanceSquared = dx * dx + dy * dy;
        }

        const distance = Math.sqrt(distanceSquared);
        const force = (repulsion * this.alpha) / distanceSquared;
        const fx = (dx / distance) * force;
        const fy = (dy / distance) * force;

        a.vx -= fx;
        a.vy -= fy;
        b.vx += fx;
        b.vy += fy;
      }
    }

    for (const edge of this.edges) {
      const a = nodeById.get(edge.source);
      const b = nodeById.get(edge.target);
      if (!a || !b) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
      const force = (distance - springLength) * springStrength * this.alpha;
      const fx = (dx / distance) * force;
      const fy = (dy / distance) * force;

      a.vx += fx;
      a.vy += fy;
      b.vx -= fx;
      b.vy -= fy;
    }

    for (const node of this.nodes) {
      node.vx += (this.width / 2 - node.x) * centerStrength * this.alpha;
      node.vy += (this.height / 2 - node.y) * centerStrength * this.alpha;
      node.vx *= damping;
      node.vy *= damping;
      node.x += node.vx;
      node.y += node.vy;
      node.x = Math.min(Math.max(node.x, 24), this.width - 24);
      node.y = Math.min(Math.max(node.y, 24), this.height - 24);
    }

    this.alpha = Math.max(this.alpha * 0.995, 0.02);
  }

  reheat(): void {
    this.alpha = 1;
  }
}
