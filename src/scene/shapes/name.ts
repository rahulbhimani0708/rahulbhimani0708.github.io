import { Kind, type NameMask, type ShapeData, type ViewInfo } from '../kinds';
import { Builder, mulberry32, range } from './util';

/** "RAHUL BHIMANI": particles sampled from lit pixels of an offscreen-canvas mask. */
export function name(n: number, view: ViewInfo, mask: NameMask): ShapeData {
  const rng = mulberry32(23);
  const b = new Builder(n);
  const count = mask.pts.length / 2;
  // Fit 86% of the visible width, and at most 70% of the visible height.
  const width = Math.min(view.hw * 2 * 0.86, (view.hh * 2 * 0.7) / mask.aspect);
  const jitter = (1 / 600) * width;
  for (let i = 0; i < n; i++) {
    if (!count) {
      b.push(range(rng, -1, 1), range(rng, -0.2, 0.2), 0, Kind.NAME);
      continue;
    }
    const k = Math.floor(rng() * count);
    const x = mask.pts[k * 2] * width + range(rng, -jitter, jitter);
    const y = -mask.pts[k * 2 + 1] * width + range(rng, -jitter, jitter);
    b.push(x, y, range(rng, -0.12, 0.12), Kind.NAME);
  }
  return b.finish(rng);
}
