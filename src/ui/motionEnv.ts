/**
 * Shared setup for DOM motion (phase 5): GSAP plugin registration and motion-preference helpers.
 * Lenis is owned by the scene workstream; nothing here touches it.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { prefersReducedMotion } from './prefs';

gsap.registerPlugin(ScrollTrigger, SplitText); // idempotent

export { gsap, ScrollTrigger, SplitText };

export const EASE = 'expo.out';

const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

/** Pointer-driven effects (cursor, magnetic, tilt) need a mouse-like pointer and full motion. */
export const pointerFxAllowed = (): boolean => finePointer.matches && !prefersReducedMotion();

/** Calls `cb` whenever the reduced-motion state (OS setting or footer toggle) or pointer type may have changed. */
export function onMotionEnvChange(cb: () => void): void {
  window.addEventListener('rb:motionchange', cb);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', cb);
  finePointer.addEventListener('change', cb);
}

/** Runs `fn` at most once per animation frame. */
export function rafThrottle(fn: () => void): () => void {
  let queued = false;
  return () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      fn();
    });
  };
}

/**
 * Runs `fn` once the page has loaded and the main thread is idle (requestIdleCallback with a
 * 1500ms timeout; setTimeout where rIC is missing). Keeps non-critical motion setup off the
 * critical path so the hero paints and LCP fires without waiting for it.
 */
export function whenIdle(fn: () => void): void {
  const schedule = () => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => fn(), { timeout: 1500 });
    else setTimeout(fn, 200);
  };
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
}
