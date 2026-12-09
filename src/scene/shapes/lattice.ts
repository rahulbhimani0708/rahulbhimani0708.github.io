import { Kind, type ShapeData } from '../kinds';
import { Builder, apportion, gauss, mulberry32, segLength, type Segment, type Vec3 } from './util';

export const WIRES = 5;
const X0 = -3.9;
const X1 = 3.9;
const WIRE_Y = [1.8, 0.9, 0, -0.9, -1.8];
const S = 0.27; // half gate size

type Gate =
  | { type: 'H' | 'Rz'; col: number; wire: number }
  | { type: 'CNOT'; col: number; control: number; target: number };

/** A small circuit: H layer, a CNOT ladder and Rz rotations. col is x in 0..1. */
const GATES: Gate[] = [
  ...[0, 1, 2, 3, 4].map((w): Gate => ({ type: 'H', col: 0.08, wire: w })),
  { type: 'CNOT', col: 0.23, control: 0, target: 1 },
  { type: 'Rz', col: 0.23, wire: 3 },
  { type: 'CNOT', col: 0.37, control: 1, target: 2 },
  { type: 'H', col: 0.37, wire: 4 },
  { type: 'CNOT', col: 0.51, control: 2, target: 3 },
  { type: 'Rz', col: 0.51, wire: 0 },
  { type: 'CNOT', col: 0.65, control: 3, target: 4 },
  { type: 'H', col: 0.65, wire: 1 },
  { type: 'Rz', col: 0.79, wire: 2 },
  { type: 'Rz', col: 0.79, wire: 4 },
  { type: 'H', col: 0.79, wire: 0 },
  { type: 'CNOT', col: 0.92, control: 1, target: 3 },
];

const xAt = (col: number) => X0 + (X1 - X0) * col;

interface Part {
  segs: Segment[];
  disc?: { c: Vec3; r: number };
  wire: number;
  col: number;
  gate: number;
}

const box = (x: number, y: number): Segment[] => [
  { a: [x - S, y - S, 0], b: [x + S, y - S, 0] },
  { a: [x + S, y - S, 0], b: [x + S, y + S, 0] },
  { a: [x + S, y + S, 0], b: [x - S, y + S, 0] },
  { a: [x - S, y + S, 0], b: [x - S, y - S, 0] },
];

function partsOf(g: Gate, gi: number): Part[] {
  const x = xAt(g.col);
  if (g.type === 'CNOT') {
    const yc = WIRE_Y[g.control];
    const yt = WIRE_Y[g.target];
    const r = 0.22;
    const circle: Segment[] = [];
    for (let k = 0; k < 16; k++) {
      const a0 = (k / 16) * Math.PI * 2;
      const a1 = ((k + 1) / 16) * Math.PI * 2;
      circle.push({ a: [x + Math.cos(a0) * r, yt + Math.sin(a0) * r, 0], b: [x + Math.cos(a1) * r, yt + Math.sin(a1) * r, 0] });
    }
    circle.push({ a: [x - r, yt, 0], b: [x + r, yt, 0] });
    const dir = Math.sign(yc - yt);
    return [
      { segs: [], disc: { c: [x, yc, 0], r: 0.09 }, wire: g.control, col: g.col, gate: gi },
      { segs: [{ a: [x, yc, 0], b: [x, yt + dir * r, 0] }], wire: g.control, col: g.col, gate: gi },
      { segs: circle.concat([{ a: [x, yt - r, 0], b: [x, yt + r, 0] }]), wire: g.target, col: g.col, gate: gi },
    ];
  }
  const y = WIRE_Y[g.wire];
  const glyph: Segment[] =
    g.type === 'H'
      ? [
          { a: [x - 0.1, y - 0.14, 0], b: [x - 0.1, y + 0.14, 0] },
          { a: [x + 0.1, y - 0.14, 0], b: [x + 0.1, y + 0.14, 0] },
          { a: [x - 0.1, y, 0], b: [x + 0.1, y, 0] },
        ]
      : [
          { a: [x - 0.11, y + 0.13, 0], b: [x + 0.11, y + 0.13, 0] },
          { a: [x + 0.11, y + 0.13, 0], b: [x - 0.11, y - 0.13, 0] },
          { a: [x - 0.11, y - 0.13, 0], b: [x + 0.11, y - 0.13, 0] },
        ];
  return [{ segs: box(x, y).concat(glyph), wire: g.wire, col: g.col, gate: gi }];
}

/** 5 horizontal qubit wires with H / CNOT / Rz gate blocks, all made of points. */
export function lattice(n: number): ShapeData {
  const rng = mulberry32(89);
  const b = new Builder(n);

  const wirePts = Math.round(n * 0.36);
  for (let i = 0; i < wirePts; i++) {
    const w = i % WIRES;
    const t = rng();
    b.push(X0 + (X1 - X0) * t, WIRE_Y[w] + gauss(rng) * 0.012, gauss(rng) * 0.03, Kind.WIRE, w, t);
  }
  // Qubit labels: a small bright dot at the start of each wire.
  const starts = Math.round(n * 0.03);
  for (let i = 0; i < starts; i++) {
    const w = i % WIRES;
    b.push(X0 - 0.25 + gauss(rng) * 0.05, WIRE_Y[w] + gauss(rng) * 0.05, gauss(rng) * 0.04, Kind.WIRE, w, 0);
  }

  const parts = GATES.flatMap(partsOf);
  const weights = parts.map((p) => p.segs.reduce((s, g) => s + segLength(g), 0) + (p.disc ? 0.9 : 0));
  const counts = apportion(b.left, weights);
  parts.forEach((p, pi) => {
    const c = counts[pi];
    if (p.disc) {
      for (let i = 0; i < c; i++) {
        const a = rng() * Math.PI * 2;
        const r = Math.sqrt(rng()) * p.disc.r;
        b.push(p.disc.c[0] + Math.cos(a) * r, p.disc.c[1] + Math.sin(a) * r, gauss(rng) * 0.02, Kind.GATE, p.wire, p.col, p.gate);
      }
      return;
    }
    const lens = p.segs.map(segLength);
    const per = apportion(c, lens);
    p.segs.forEach((s, si) => {
      for (let i = 0; i < per[si]; i++) {
        const t = rng();
        b.push(
          s.a[0] + (s.b[0] - s.a[0]) * t + gauss(rng) * 0.008,
          s.a[1] + (s.b[1] - s.a[1]) * t + gauss(rng) * 0.008,
          gauss(rng) * 0.02,
          Kind.GATE,
          p.wire,
          p.col,
          p.gate,
        );
      }
    });
  });
  return b.finish(rng);
}
