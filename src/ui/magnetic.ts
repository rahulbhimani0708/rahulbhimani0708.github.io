/** Magnetic primary buttons: drift up to 6px toward the pointer, spring back on leave. Fine pointers, full motion only. */
import { gsap, onMotionEnvChange, pointerFxAllowed, whenIdle } from './motionEnv';

const MAX = 6;

/** Deferred to idle time after load: none of this is needed for first paint. */
export function initMagnetic(): void {
  whenIdle(setupMagnetic);
}

function setupMagnetic(): void {
  const buttons = Array.from(document.querySelectorAll<HTMLElement>('.btn--primary'));
  if (!buttons.length) return;

  const cleanups: Array<() => void> = [];

  const enable = () => {
    if (cleanups.length) return;
    for (const el of buttons) {
      const move = (e: PointerEvent) => {
        if (e.pointerType === 'touch') return;
        // Measure the resting box (minus the current offset) so the pull does not feed back on itself.
        const r = el.getBoundingClientRect();
        const cx = r.left - Number(gsap.getProperty(el, 'x')) + r.width / 2;
        const cy = r.top - Number(gsap.getProperty(el, 'y')) + r.height / 2;
        const nx = gsap.utils.clamp(-1, 1, (e.clientX - cx) / (r.width / 2));
        const ny = gsap.utils.clamp(-1, 1, (e.clientY - cy) / (r.height / 2));
        gsap.to(el, { x: nx * MAX, y: ny * MAX, duration: 0.4, ease: 'power3.out', overwrite: true });
      };
      const leave = () => {
        gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.45)', overwrite: true });
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      cleanups.push(() => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
        gsap.killTweensOf(el, 'x,y');
        gsap.set(el, { x: 0, y: 0 });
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
