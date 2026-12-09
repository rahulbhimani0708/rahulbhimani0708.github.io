import { Kind, type ShapeData } from '../kinds';
import { Builder, apportion, gauss, mulberry32, range, type Vec3 } from './util';

const NODES = 40;
export const GROUPS = 4;

/** One bright node teaching ~40 smaller ones; lines from the centre draw out per programme card. */
export function constellation(n: number): ShapeData {
  const rng = mulberry32(97);
  const b = new Builder(n);

  const nodes: { p: Vec3; g: number }[] = [];
  for (let i = 0; i < NODES; i++) {
    // 4 angular sectors, one per programme card; 10 nodes each.
    const g = i % GROUPS;
    const a = ((g + range(rng, 0.08, 0.92)) / GROUPS) * Math.PI * 2 + 0.4;
    const r = range(rng, 1.5, 3.5);
    nodes.push({ p: [Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.9, range(rng, -1.2, 1.2)], g });
  }

  const centre = Math.round(n * 0.04);
  for (let i = 0; i < centre; i++) {
    const s = i < centre * 0.6 ? 0.07 : 0.22;
    b.push(gauss(rng) * s, gauss(rng) * s, gauss(rng) * s, Kind.CENTRE);
  }
  const nodePts = apportion(Math.round(n * 0.2), new Array(NODES).fill(1));
  nodes.forEach((nd, i) => {
    for (let k = 0; k < nodePts[i]; k++) {
      const s = k < nodePts[i] * 0.7 ? 0.04 : 0.1;
      b.push(nd.p[0] + gauss(rng) * s, nd.p[1] + gauss(rng) * s, nd.p[2] + gauss(rng) * s, Kind.NODE, nd.g, 0, i / NODES);
    }
  });
  const lens = nodes.map((nd) => Math.hypot(...nd.p));
  const linePts = apportion(b.left, lens);
  nodes.forEach((nd, i) => {
    for (let k = 0; k < linePts[i]; k++) {
      const t = range(rng, 0.05, 0.97);
      const j = 0.008;
      b.push(nd.p[0] * t + gauss(rng) * j, nd.p[1] * t + gauss(rng) * j, nd.p[2] * t + gauss(rng) * j, Kind.LINE, nd.g, t, i / NODES);
    }
  });
  return b.finish(rng);
}
