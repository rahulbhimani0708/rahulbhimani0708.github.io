import { Kind, type ShapeData } from '../kinds';
import { Builder, apportion, gauss, mulberry32, range, type Vec3 } from './util';

const LAYERS = 4;
const PER_LAYER = 15; // 60 hubs
const LINKS = 3;

/** Neural network: 60 hub nodes in 4 layers, the remaining points along the edges. */
export function network(n: number): ShapeData {
  const rng = mulberry32(53);
  const b = new Builder(n);
  const xs = [-3.3, -1.1, 1.1, 3.3];

  const hubs: Vec3[][] = [];
  for (let l = 0; l < LAYERS; l++) {
    const layer: Vec3[] = [];
    for (let h = 0; h < PER_LAYER; h++) {
      // Stratified in y so hubs don't clump.
      const y = -2.6 + ((h + range(rng, 0.15, 0.85)) / PER_LAYER) * 5.2;
      layer.push([xs[l] + gauss(rng) * 0.12, y, range(rng, -1.4, 1.4)]);
    }
    hubs.push(layer);
  }

  const edges: { a: Vec3; b: Vec3; layer: number; phase: number }[] = [];
  for (let l = 0; l < LAYERS - 1; l++) {
    for (const a of hubs[l]) {
      // Prefer near-ish neighbours in the next layer so the net isn't a hairball.
      const next = [...hubs[l + 1]].sort((p, q) => Math.abs(p[1] - a[1]) - Math.abs(q[1] - a[1]) + range(rng, -1.2, 1.2));
      for (let k = 0; k < LINKS; k++) edges.push({ a, b: next[k], layer: l, phase: rng() * 0.12 });
    }
  }

  const hubCount = Math.round(n * 0.2);
  const perHub = apportion(hubCount, new Array(LAYERS * PER_LAYER).fill(1));
  let idx = 0;
  hubs.forEach((layer, l) =>
    layer.forEach((h) => {
      const c = perHub[idx++];
      for (let i = 0; i < c; i++) {
        const s = i < c * 0.7 ? 0.045 : 0.13;
        b.push(h[0] + gauss(rng) * s, h[1] + gauss(rng) * s, h[2] + gauss(rng) * s, Kind.HUB, l, 0, rng());
      }
    }),
  );

  const lens = edges.map((e) => Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1], e.b[2] - e.a[2]));
  const perEdge = apportion(b.left, lens);
  edges.forEach((e, i) => {
    for (let k = 0; k < perEdge[i]; k++) {
      const t = rng();
      const j = 0.012;
      b.push(
        e.a[0] + (e.b[0] - e.a[0]) * t + gauss(rng) * j,
        e.a[1] + (e.b[1] - e.a[1]) * t + gauss(rng) * j,
        e.a[2] + (e.b[2] - e.a[2]) * t + gauss(rng) * j,
        Kind.EDGE,
        e.layer,
        t,
        e.phase,
      );
    }
  });
  return b.finish(rng);
}
