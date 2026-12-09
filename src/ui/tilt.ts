/**
 * Glass-card tilt: up to 6° in 3D following the pointer, CSS transforms only.
 * Fine pointers with full motion only; the contact form card is excluded.
 * Only rotationX/rotationY are touched, so GSAP tweens from other workstreams on the same card compose.
 */
import { gsap, onMotionEnvChange, pointerFxAllowed, whenIdle } from './motionEnv';

const MAX = 6;
const SELECTOR = '.card:not(.form)';

/** Deferred to idle time after load: none of this is needed for first paint. */
export function initTilt(): void {
  whenIdle(setupTilt);
}

function setupTilt(): void {
  const cards = Array.from(document.querySelectorAll<HTMLElement>(SELECTOR)).filter((c) => !c.closest('.overlay'));
  if (!cards.length) return;

  const cleanups: Array<() => void> = [];

  const enable = () => {
    if (cleanups.length) return;
    for (const card of cards) {
      const rx = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3.out' });
      const ry = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3.out' });
      const enter = () => gsap.set(card, { transformPerspective: 900 });
      const move = (e: PointerEvent) => {
        if (e.pointerType === 'touch') return;
        // Measured per move: the page may scroll (Lenis) under a still pointer.
        const rect = card.getBoundingClientRect();
        const px = gsap.utils.clamp(0, 1, (e.clientX - rect.left) / rect.width) - 0.5;
        const py = gsap.utils.clamp(0, 1, (e.clientY - rect.top) / rect.height) - 0.5;
        ry(px * 2 * MAX);
        rx(-py * 2 * MAX);
      };
      const leave = () => {
        rx(0);
        ry(0);
      };

      card.addEventListener('pointerenter', enter);
      card.addEventListener('pointermove', move);
      card.addEventListener('pointerleave', leave);
      cleanups.push(() => {
        card.removeEventListener('pointerenter', enter);
        card.removeEventListener('pointermove', move);
        card.removeEventListener('pointerleave', leave);
        gsap.killTweensOf(card, 'rotationX,rotationY');
        gsap.set(card, { rotationX: 0, rotationY: 0 });
      });
    }
  };

  const disable = () => {
    cleanups.splice(0).forEach((fn) => fn());
  };

  const sync = () => (pointerFxAllowed() ? enable() : disable());
  onMotionEnvChange(sync);
  sync();
}
