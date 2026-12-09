import { Kind, type ShapeData, type ViewInfo } from '../kinds';
import { Builder, mulberry32, range } from './util';

const NEAR = 1.5;
const FAR = -7;

/**
 * Starfield filling the view frustum. meta.param = depth 0 (far)..1 (near),
 * meta.extra = this point's half-height, used by the shader to wrap vertical parallax.
 */
export function field(n: number, view: ViewInfo): ShapeData {
  const rng = mulberry32(37);
  const b = new Builder(n);
  for (let i = 0; i < n; i++) {
    // Bias toward the back so the field reads as depth, not a curtain.
    const d = Math.pow(rng(), 1.6);
    const z = FAR + (NEAR - FAR) * d;
    const grow = (view.dist - z) / view.dist;
    const hx = view.hw * grow * 1.06;
    const hy = view.hh * grow * 1.06 + 0.5;
    b.push(range(rng, -hx, hx), range(rng, -hy, hy), z, Kind.FIELD, 0, d, hy);
  }
  return b.finish(rng);
}
