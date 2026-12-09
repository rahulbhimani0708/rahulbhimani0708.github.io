import { Kind, RING_AXES, RING_RADII, type ShapeData } from '../kinds';
import { Builder, apportion, gauss, mulberry32, planeBasis } from './util';

/** Tags per capability group (AI & LLMs, Agents, Quantum, Shipping) shown as beads on each ring. */
const BEADS = [7, 6, 5, 10];

/** A core with 4 tilted orbit rings, one per skill group. The shader spins each ring about its axis. */
export function rings(n: number): ShapeData {
  const rng = mulberry32(101);
  const b = new Builder(n);

  const core = Math.round(n * 0.13);
  for (let i = 0; i < core; i++) {
    const s = i < core * 0.5 ? 0.12 : 0.3;
    b.push(gauss(rng) * s, gauss(rng) * s, gauss(rng) * s, Kind.CORE);
  }
  const per = apportion(b.left, [...RING_RADII]);
  RING_RADII.forEach((R, g) => {
    const [u, v] = planeBasis(RING_AXES[g]);
    const beads = BEADS[g];
    const offset = rng() * Math.PI * 2;
    for (let i = 0; i < per[g]; i++) {
      let a: number;
      let r: number;
      let s: number;
      if (i < per[g] * 0.3) {
        // Bead (tag) cluster.
        a = offset + (Math.floor(rng() * beads) / beads) * Math.PI * 2 + gauss(rng) * 0.03;
        r = R + gauss(rng) * 0.04;
        s = 0.04;
      } else {
        a = rng() * Math.PI * 2;
        r = R + gauss(rng) * 0.025;
        s = 0.015;
      }
      const c = Math.cos(a) * r;
      const d = Math.sin(a) * r;
      b.push(
        u[0] * c + v[0] * d + gauss(rng) * s,
        u[1] * c + v[1] * d + gauss(rng) * s,
        u[2] * c + v[2] * d + gauss(rng) * s,
        Kind.RING,
        g,
        a / (Math.PI * 2),
      );
    }
  });
  return b.finish(rng);
}
