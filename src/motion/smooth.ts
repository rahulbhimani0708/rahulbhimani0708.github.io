import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';

/**
 * Lenis smooth scroll, driven by gsap's ticker and feeding ScrollTrigger, so DOM motion, scroll scenes
 * and the WebGL frame all update in the same tick. Owned by the scene workstream; others use getLenis().
 * Off with reduced motion (native scrolling instead).
 */
let lenis: Lenis | null = null;
let raf: ((time: number) => void) | null = null;
let cleanup: (() => void)[] = [];
/** Bumped by destroySmoothScroll so an init still waiting for the lenis chunk does nothing. */
let gen = 0;
let starting: Promise<Lenis | null> | null = null;

gsap.registerPlugin(ScrollTrigger);

export const getLenis = (): Lenis | null => lenis;

/** Scroll to a target with Lenis when it's running, natively otherwise. */
export function scrollToTarget(target: HTMLElement | number, offset = 0): void {
  if (lenis) {
    lenis.scrollTo(target, { offset });
    return;
  }
  const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({ top: y });
}

const navOffset = (): number => {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--nav-h');
  return -(parseFloat(v) || 64);
};

/** Starts Lenis (its code is a lazy chunk, loaded on first use). Resolves to null if destroyed meanwhile. */
export function initSmoothScroll(): Promise<Lenis | null> {
  if (lenis) return Promise.resolve(lenis);
  if (starting) return starting;
  const g = gen;
  const p: Promise<Lenis | null> = import('lenis')
    .then(({ default: LenisCtor }) => (g === gen && !lenis ? start(LenisCtor) : lenis))
    .finally(() => {
      if (starting === p) starting = null;
    });
  starting = p;
  return p;
}

function start(LenisCtor: typeof Lenis): Lenis {
  const l = new LenisCtor({
    autoRaf: false,
    lerp: 0.1,
    smoothWheel: true,
    // Never hijack wheel/touch inside the project overlay or anything marked data-lenis-prevent.
    prevent: (node: HTMLElement) => node.classList?.contains('overlay'),
  });
  lenis = l;
  l.on('scroll', ScrollTrigger.update);
  raf = (time: number) => lenis?.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  // In-page anchors (#aillegent …) glide with Lenis. #work/<slug> overlay links are left to overlay.ts,
  // which handles them first and calls preventDefault.
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a || !lenis) return;
    const id = a.getAttribute('href')?.slice(1) ?? '';
    if (!id || id.includes('/')) return;
    const el = id === 'top' ? document.body : document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    lenis.scrollTo(id === 'top' ? 0 : el, { offset: navOffset() });
    history.pushState(null, '', `#${id}`);
    // Keyboard users: move focus to the section without a second jump.
    const focusTarget = id === 'top' ? document.getElementById('top') : el;
    if (focusTarget) {
      if (!focusTarget.hasAttribute('tabindex')) focusTarget.setAttribute('tabindex', '-1');
      focusTarget.focus({ preventScroll: true });
    }
  };
  document.addEventListener('click', onClick);

  const onOverlay = (e: Event) => {
    if ((e as CustomEvent<{ open?: boolean }>).detail?.open) lenis?.stop();
    else lenis?.start();
  };
  window.addEventListener('rb:overlay', onOverlay);

  cleanup = [() => document.removeEventListener('click', onClick), () => window.removeEventListener('rb:overlay', onOverlay)];
  return l;
}

export function destroySmoothScroll(): void {
  gen++;
  starting = null;
  cleanup.forEach((fn) => fn());
  cleanup = [];
  if (raf) gsap.ticker.remove(raf);
  raf = null;
  lenis?.destroy();
  lenis = null;
}
