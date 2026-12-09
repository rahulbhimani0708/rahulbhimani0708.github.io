import type { ViewInfo } from './kinds';

export const FOV = 40;
/** Radius (world units) that must stay fully visible on every screen shape. */
const SAFE = 4.3;
const TAN = Math.tan((FOV / 2) * (Math.PI / 180));

/** Camera distance and the visible half-extents at z = 0 for a given canvas size. */
export function computeView(width: number, height: number): ViewInfo {
  const aspect = width / Math.max(1, height);
  const dist = SAFE / TAN / Math.min(1, aspect);
  const hh = dist * TAN;
  return { dist, hh, hw: hh * aspect };
}

/** Distance used to tune point size; on portrait screens the camera backs off and points grow to match. */
export const BASE_DIST = SAFE / TAN;
