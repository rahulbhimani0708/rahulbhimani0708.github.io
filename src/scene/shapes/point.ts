import { Kind, type ShapeData } from '../kinds';
import { Builder, gauss, mulberry32, unitVec } from './util';

/**
 * Everything gathered into one tight glowing point at the origin. The director moves it to an anchor
 * clear of the contact text; the shader bursts it outward along each particle's direction.
 */
export function point(n: number): ShapeData {
  const rng = mulberry32(113);
  const b = new Builder(n);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = unitVec(rng);
    const r = 0.015 + Math.abs(gauss(rng)) * 0.05;
    b.push(x * r, y * r, z * r, Kind.POINT);
  }
  return b.finish(rng);
}
