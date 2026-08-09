import { describe, expect, it } from 'vitest';
import { ForceSimulation } from './ForceSimulation';

describe('ForceSimulation', () => {
  it('keeps every node within the canvas bounds after simulating', () => {
    const nodes = [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
      { id: 'c', label: 'C' },
    ];
    const edges = [{ source: 'a', target: 'b' }];
    const sim = new ForceSimulation(nodes, edges, { width: 400, height: 300 });

    for (let i = 0; i < 200; i++) sim.tick();

    for (const node of sim.nodes) {
      expect(node.x).toBeGreaterThanOrEqual(0);
      expect(node.x).toBeLessThanOrEqual(400);
      expect(node.y).toBeGreaterThanOrEqual(0);
      expect(node.y).toBeLessThanOrEqual(300);
      expect(Number.isFinite(node.x)).toBe(true);
      expect(Number.isFinite(node.y)).toBe(true);
    }
  });

  it('settles a connected pair close to the configured spring resting length', () => {
    // Isolating a single edge (no third node) removes any multi-body
    // interference, so the spring's equilibrium is the only thing being
    // measured here.
    const nodes = [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
    ];
    const edges = [{ source: 'a', target: 'b' }];
    const sim = new ForceSimulation(nodes, edges, { width: 600, height: 600, springLength: 110 });

    for (let i = 0; i < 400; i++) sim.tick();

    const [a, b] = sim.nodes;
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    expect(distance).toBeGreaterThan(90);
    expect(distance).toBeLessThan(130);
  });

  it('repulsion keeps unconnected nodes from collapsing onto each other', () => {
    const nodes = [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
    ];
    const sim = new ForceSimulation(nodes, [], { width: 600, height: 600 });

    for (let i = 0; i < 300; i++) sim.tick();

    const [a, b] = sim.nodes;
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    expect(distance).toBeGreaterThan(30);
  });

  it('cools down over time (alpha decays toward its floor)', () => {
    const sim = new ForceSimulation(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      [],
      { width: 200, height: 200 }
    );
    const initialAlpha = sim.alpha;
    for (let i = 0; i < 100; i++) sim.tick();
    expect(sim.alpha).toBeLessThan(initialAlpha);
  });

  it('reheat() resets alpha back to 1', () => {
    const sim = new ForceSimulation(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      [],
      { width: 200, height: 200 }
    );
    for (let i = 0; i < 100; i++) sim.tick();
    sim.reheat();
    expect(sim.alpha).toBe(1);
  });

  it('places a single node without producing NaN coordinates', () => {
    const sim = new ForceSimulation([{ id: 'solo', label: 'Solo' }], [], {
      width: 300,
      height: 300,
    });
    sim.tick();
    expect(Number.isFinite(sim.nodes[0].x)).toBe(true);
    expect(Number.isFinite(sim.nodes[0].y)).toBe(true);
  });
});
