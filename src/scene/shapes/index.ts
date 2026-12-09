import { SHAPE_NAMES, type ShapeData, type ShapeName, type ShapeRequest } from '../kinds';
import { bloch } from './bloch';
import { cloud } from './cloud';
import { constellation } from './constellation';
import { field } from './field';
import { lattice } from './lattice';
import { name } from './name';
import { network } from './network';
import { point } from './point';
import { rings } from './rings';

/** Builds every requested shape for `count` particles. Runs in the shape worker (or main thread as a fallback). */
export function buildShapes(req: Omit<ShapeRequest, 'id'>): Partial<Record<ShapeName, ShapeData>> {
  const { count: n, view, mask } = req;
  const make: Record<ShapeName, () => ShapeData> = {
    cloud: () => cloud(n, view),
    name: () => name(n, view, mask),
    field: () => field(n, view),
    network: () => network(n),
    bloch: () => bloch(n),
    lattice: () => lattice(n),
    constellation: () => constellation(n),
    rings: () => rings(n),
    point: () => point(n, view),
  };
  const out: Partial<Record<ShapeName, ShapeData>> = {};
  for (const s of req.only ?? SHAPE_NAMES) out[s] = make[s]();
  return out;
}
