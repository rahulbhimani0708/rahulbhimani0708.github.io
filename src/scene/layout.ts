/**
 * DOM measurements that keep shapes out from behind text (no three.js here).
 * Rects are CSS px in viewport coordinates.
 */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SceneLayout {
  width: number;
  height: number;
  /** Desktop two-column layout: pinned sections keep text left and the shape in the right column. */
  split: boolean;
  /** Free area beside / above the hero text for the assembling name. */
  name: Rect;
  /** Where network / Bloch / lattice / constellation sit. */
  content: Rect;
}

/** Same condition in CSS (sections.css) and JS (choreography): wide and tall enough to pin a split section. */
export const SPLIT_QUERY = '(min-width: 1024px) and (min-height: 560px)';

const navHeight = (): number =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 64;

/** Two lines ("RAHUL" / "BHIMANI") unless the slot is a wide band. */
export const nameLines = (r: Rect): 1 | 2 => (window.innerWidth >= 600 && r.w / Math.max(1, r.h) > 3.2 ? 1 : 2);

export function measureLayout(): SceneLayout {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const nav = navHeight();
  const split = matchMedia(SPLIT_QUERY).matches;

  // Content slot: the right column of the section container on desktop, the top band on small screens.
  const container = document.querySelector<HTMLElement>('#aillegent > .container');
  let content: Rect;
  if (split && container) {
    const c = container.getBoundingClientRect();
    const x0 = c.left + c.width / 2 + 32;
    content = { x: x0, y: nav + 16, w: Math.max(200, c.right - x0), h: H - nav - 32 };
  } else {
    content = { x: 0, y: nav, w: W, h: (H - nav) * 0.42 };
  }

  // Name slot: beside the headline when there's room, else the larger band above/below the hero text.
  let name: Rect = { x: W * 0.1, y: nav + 8, w: W * 0.8, h: Math.max(110, H * 0.18) };
  const head = document.querySelector<HTMLElement>('.hero__headline');
  const hero = document.querySelector<HTMLElement>('.hero');
  if (head && hero) {
    const box = hero.getBoundingClientRect();
    // The real text extent: the line boxes, not the 15ch-wide block.
    const range = document.createRange();
    range.selectNodeContents(head);
    const lines = Array.from(range.getClientRects());
    const textRight = lines.length ? Math.max(...lines.map((r) => r.right)) : head.getBoundingClientRect().right;
    const x0 = textRight + 48;
    const x1 = Math.min(W - 24, box.right);
    if (W >= 900 && x1 - x0 > W * 0.17) {
      name = { x: x0, y: nav + 24, w: x1 - x0, h: H - nav - 48 };
    } else {
      const top = box.top + window.scrollY;
      const bottom = box.bottom + window.scrollY;
      const above = top - nav;
      const below = H - bottom;
      name =
        below > above && below > 110
          ? { x: 16, y: bottom + 8, w: W - 32, h: below - 16 }
          : { x: 16, y: nav + 4, w: W - 32, h: Math.max(110, above - 8) };
    }
  }
  return { width: W, height: H, split, name, content };
}
