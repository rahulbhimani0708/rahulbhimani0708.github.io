export type TierName = 'high' | 'medium' | 'low';

export interface TierSpec {
  name: TierName;
  count: number;
  /** Max pixel ratio. */
  pixelRatio: number;
  /** Bloom resolution scale: 1 full, 0.5 half, 0 off. */
  bloom: number;
  grain: boolean;
  pointer: boolean;
  /** Point size multiplier so fewer particles still read as a solid shape. */
  size: number;
}

/** docs/DESIGN.md › Quality tiers. */
export const TIERS: Record<TierName, TierSpec> = {
  high: { name: 'high', count: 12000, pixelRatio: 2, bloom: 1, grain: true, pointer: true, size: 1 },
  medium: { name: 'medium', count: 6000, pixelRatio: 1.5, bloom: 0.5, grain: false, pointer: true, size: 1.2 },
  low: { name: 'low', count: 2500, pixelRatio: 1, bloom: 0, grain: false, pointer: false, size: 1.5 },
};

export function hasWebGL2(): boolean {
  return typeof window !== 'undefined' && 'WebGL2RenderingContext' in window;
}

/**
 * First guess from hardware and screen; a 1-second fps probe in the stage can only lower it.
 * Phone → low, tablet / modest laptop → medium, desktop-class → high.
 */
export function guessTier(): TierName {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const cores = nav.hardwareConcurrency || 4;
  const memory = nav.deviceMemory ?? 8;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const minSide = Math.min(screen.width, screen.height);
  const maxSide = Math.max(screen.width, screen.height);

  if (nav.connection?.saveData) return 'low';
  if (coarse && minSide < 600) return 'low';
  // Phone-sized screen and viewport, even without a coarse pointer (e.g. emulated or stylus devices).
  if (screen.width < 768 && window.innerWidth < 600) return 'low';
  if (coarse || cores < 6 || memory < 4 || maxSide < 1280) return 'medium';
  return 'high';
}
