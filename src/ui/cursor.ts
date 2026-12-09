/**
 * Custom cursor (fine pointers with full motion only): a 10px dot plus a 36px ring that lags.
 * The ring grows over links/buttons and shows "View" (from src/content via markup) over project
 * cards and linked quantum tiles. While the custom cursor is showing it replaces the native one
 * (html.cursor-on → cursor: none), except over text fields, where the native I-beam returns and the
 * custom cursor steps aside. It hides while the keyboard is in use and on touch input, and the
 * native cursor comes back whenever it is hidden. Focus rings are never touched.
 */
import { gsap, onMotionEnvChange, pointerFxAllowed, whenIdle } from './motionEnv';

const html = document.documentElement;
const LINK = 'a[href], button, [role="button"], label[for], select, summary';
const VIEW = '.project, .q-tile.is-linked';
const TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), textarea, [contenteditable="true"]';

/** Deferred to idle time after load: none of this is needed for first paint. */
export function initCursor(): void {
  whenIdle(setupCursor);
}

function setupCursor(): void {
  const root = document.querySelector<HTMLElement>('[data-cursor]');
  const dot = root?.querySelector<HTMLElement>('.cursor__dot');
  const ring = root?.querySelector<HTMLElement>('.cursor__ring');
  if (!root || !dot || !ring) return;

  let on = false;
  let placed = false;
  let dotX: gsap.QuickToFunc, dotY: gsap.QuickToFunc, ringX: gsap.QuickToFunc, ringY: gsap.QuickToFunc;

  const syncNative = () => {
    const live = root.classList.contains('is-visible') && !root.classList.contains('is-hidden');
    html.classList.toggle('cursor-on', on && live);
  };
  const show = (v: boolean) => {
    root.classList.toggle('is-visible', v);
    syncNative();
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') {
      show(false);
      return;
    }
    if (!placed) {
      gsap.set([dot, ring], { x: e.clientX, y: e.clientY });
      placed = true;
    }
    dotX(e.clientX);
    dotY(e.clientY);
    ringX(e.clientX);
    ringY(e.clientY);
    root.classList.remove('is-hidden');
    show(true);
  };

  const onOver = (e: PointerEvent) => {
    const t = e.target as Element | null;
    if (!t?.closest) return;
    const a = t.closest(LINK);
    const view = !!t.closest(VIEW) && (!a || a.classList.contains('stretched') || a.hasAttribute('data-project-link'));
    root.classList.toggle('is-text', !!t.closest(TEXT));
    root.classList.toggle('is-view', view);
    root.classList.toggle('is-link', !view && !!a);
  };

  const onDown = () => root.classList.add('is-down');
  const onUp = () => root.classList.remove('is-down');
  const onLeave = () => show(false);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Tab') {
      root.classList.add('is-hidden');
      syncNative();
    }
  };

  const enable = () => {
    if (on) return;
    on = true;
    dotX = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power3.out' });
    dotY = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power3.out' });
    ringX = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3.out' });
    ringY = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3.out' });
    html.classList.add('has-cursor');
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerover', onOver, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    window.addEventListener('keydown', onKey);
  };

  const disable = () => {
    if (!on) return;
    on = false;
    placed = false;
    html.classList.remove('has-cursor', 'cursor-on');
    root.classList.remove('is-visible', 'is-view', 'is-link', 'is-text', 'is-down', 'is-hidden');
    gsap.killTweensOf([dot, ring]);
    window.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerover', onOver);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('blur', onLeave);
    window.removeEventListener('keydown', onKey);
  };

  const sync = () => (pointerFxAllowed() ? enable() : disable());
  onMotionEnvChange(sync);
  sync();
}
