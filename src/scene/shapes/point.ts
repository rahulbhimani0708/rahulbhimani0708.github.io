import { Kind, type ShapeData, type ViewInfo } from '../kinds';
import { Builder, gauss, mulberry32, unitVec } from './util';

/** Everything gathered into one tight glowing point; the shader bursts it outward along each direction. */
export function point(n: number, view: ViewInfo): ShapeData {
  const rng = mulberry32(113);
  const b = new Builder(n);
  // On wide screens the contact form fills the right side, so the point sits over the left column.
  const wide = view.hw / view.hh > 1.2;
  const cx = wide ? -view.hw * 0.42 : 0;
  const cy = wide ? -view.hh * 0.8 : -view.hh * 0.55;
  for (let i = 0; i < n; i++) {
    const [x, y, z] = unitVec(rng);
    const r = 0.015 + Math.abs(gauss(rng)) * 0.05;
    b.push(cx + x * r, cy + y * r, z * r, Kind.POINT, cx, cy, 0);
  }
  return b.finish(rng);
}
