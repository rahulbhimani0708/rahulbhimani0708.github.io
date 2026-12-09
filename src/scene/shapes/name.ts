import { Kind, type NameMask, type ShapeData } from '../kinds';
import { Builder, mulberry32, range } from './util';

/** Half-width of the name in world units; the director scales and places it in the free slot. */
export const NAME_HALF_WIDTH = 4.2;

/** "RAHUL BHIMANI": particles sampled from lit pixels of an offscreen-canvas mask. */
export function name(n: number, mask: NameMask): ShapeData {
  const rng = mulberry32(23);
  const b = new Builder(n);
  const count = mask.pts.length / 2;
  const width = NAME_HALF_WIDTH * 2;
  const jitter = (1 / 600) * width;
  for (let i = 0; i < n; i++) {
    if (!count) {
      b.push(range(rng, -1, 1), range(rng, -0.2, 0.2), 0, Kind.NAME);
      continue;
    }
    const k = Math.floor(rng() * count);
    const x = mask.pts[k * 2] * width + range(rng, -jitter, jitter);
    const y = -mask.pts[k * 2 + 1] * width + range(rng, -jitter, jitter);
    b.push(x, y, range(rng, -0.1, 0.1), Kind.NAME);
  }
  return b.finish(rng);
}
