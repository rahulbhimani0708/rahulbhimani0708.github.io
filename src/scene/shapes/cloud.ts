import { Kind, type ShapeData, type ViewInfo } from '../kinds';
import { Builder, gauss, mulberry32, unitVec } from './util';

/** Random cloud the name assembles from: a loose ball bigger than the viewport. */
export function cloud(n: number, view: ViewInfo): ShapeData {
  const rng = mulberry32(11);
  const b = new Builder(n);
  const R = Math.max(view.hw, view.hh) * 1.1;
  for (let i = 0; i < n; i++) {
    const [x, y, z] = unitVec(rng);
    const r = R * Math.cbrt(rng()) + gauss(rng) * 0.2;
    b.push(x * r, y * r, z * r * 0.6 - 1, Kind.CLOUD);
  }
  return b.finish(rng);
}
