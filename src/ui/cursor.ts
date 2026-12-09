/**
 * Custom cursor (fine pointers with full motion only): a 10px dot plus a 36px ring that lags.
 * The ring grows over links/buttons and shows "View" (from src/content via markup) over project
 * cards and linked quantum tiles. The native cursor and focus rings are left untouched; the
 * custom cursor hides while the keyboard is in use and on touch input.
 */
import { gsap, onMotionEnvChange, pointerFxAllowed } from './motionEnv';

const html = document.documentElement;
const LINK = 'a[href], button, [role="button"], label[for], select, summary';
const VIEW = '.project, .q-tile.is-linked';

export function initCursor(): void {
  const root = document.querySelector<HTMLElement>('[data-cursor]');
  const dot = root?.querySelector<HTMLElement>('.cursor__dot');
  const ring = root?.querySelector<HTMLElement>('.cursor__ring');
  if (!root || !dot || !ring) return;

  let on = false;
  let placed = false;
  let dotX: gsap.QuickToFunc, dotY: gsap.QuickToFunc, ringX: gsap.QuickToFunc, ringY: gsap.QuickToFunc;

  const show = (v: boolean) => root.classList.toggle('is-visible', v);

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
    root.classList.toggle('is-view', view);
    root.classList.toggle('is-link', !view && !!a);
  };

  const onDown = () => root.classList.add('is-down');
  const onUp = () => root.classList.remove('is-down');
  const onLeave = () => show(false);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Tab') root.classList.add('is-hidden');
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
    html.classList.remove('has-cursor');
    root.classList.remove('is-visible', 'is-view', 'is-link', 'is-down', 'is-hidden');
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
