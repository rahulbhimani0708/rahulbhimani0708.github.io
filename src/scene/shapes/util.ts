import type { ShapeData } from '../kinds';

export type Rng = () => number;

/** Small deterministic PRNG so a shape looks the same on every rebuild. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const gauss = (rng: Rng): number => {
  const u = 1 - rng();
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

export const range = (rng: Rng, a: number, b: number): number => a + (b - a) * rng();

/** Uniform random direction. */
export function unitVec(rng: Rng): [number, number, number] {
  const z = rng() * 2 - 1;
  const t = rng() * Math.PI * 2;
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(t), r * Math.sin(t), z];
}

export type Vec3 = [number, number, number];

export function normalize(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Two unit vectors spanning the plane perpendicular to `axis`. */
export function planeBasis(axis: Vec3): [Vec3, Vec3] {
  const n = normalize(axis);
  const ref: Vec3 = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = normalize(cross(ref, n));
  const v = cross(n, u);
  return [u, v];
}

/** Splits `total` into integer parts proportional to `weights`, summing exactly to `total`. */
export function apportion(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (w / sum) * total);
  const out = raw.map(Math.floor);
  let rest = total - out.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]);
  for (let k = 0; rest > 0; k = (k + 1) % order.length, rest--) out[order[k][1]]++;
  return out;
}

/** Fills particle slots in order, then shuffles so any prefix (draw range) is an even subsample. */
export class Builder {
  readonly pos: Float32Array;
  readonly meta: Float32Array;
  private i = 0;

  constructor(readonly n: number) {
    this.pos = new Float32Array(n * 3);
    this.meta = new Float32Array(n * 4);
  }

  get count(): number {
    return this.i;
  }

  get left(): number {
    return this.n - this.i;
  }

  push(x: number, y: number, z: number, kind: number, group = 0, param = 0, extra = 0): void {
    if (this.i >= this.n) return;
    const i = this.i++;
    this.pos[i * 3] = x;
    this.pos[i * 3 + 1] = y;
    this.pos[i * 3 + 2] = z;
    this.meta[i * 4] = kind;
    this.meta[i * 4 + 1] = group;
    this.meta[i * 4 + 2] = param;
    this.meta[i * 4 + 3] = extra;
  }

  finish(rng: Rng): ShapeData {
    // Any unused slots copy earlier particles (only happens through rounding).
    for (let i = this.i; i < this.n; i++) {
      const src = Math.floor(rng() * Math.max(1, this.i));
      this.pos.copyWithin(i * 3, src * 3, src * 3 + 3);
      this.meta.copyWithin(i * 4, src * 4, src * 4 + 4);
    }
    const { pos, meta } = this;
    for (let i = this.n - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      for (let k = 0; k < 3; k++) {
        const t = pos[i * 3 + k];
        pos[i * 3 + k] = pos[j * 3 + k];
        pos[j * 3 + k] = t;
      }
      for (let k = 0; k < 4; k++) {
        const t = meta[i * 4 + k];
        meta[i * 4 + k] = meta[j * 4 + k];
        meta[j * 4 + k] = t;
      }
    }
    return { pos, meta };
  }
}

/** A straight stroke from a to b, sampled by length. */
export interface Segment {
  a: Vec3;
  b: Vec3;
}

export const segLength = (s: Segment): number => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]);
