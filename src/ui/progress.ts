/**
 * Scroll progress line (.progress__bar scaleX 0→1, transform only) and the `has-scrolled` flag
 * that stops and fades the hero scroll cue once the visitor starts scrolling.
 * Reads live scroll metrics every frame, so pin spacers added later (scene workstream) and
 * Lenis-driven native scrolling are both picked up without a ScrollTrigger refresh.
 */
import { gsap, rafThrottle } from './motionEnv';

const html = document.documentElement;

export function initProgress(): void {
  const bar = document.querySelector<HTMLElement>('.progress__bar');
  const setScale = bar ? gsap.quickSetter(bar, 'scaleX') : null;

  const update = rafThrottle(() => {
    const max = html.scrollHeight - window.innerHeight;
    const y = window.scrollY;
    setScale?.(max > 0 ? Math.min(1, Math.max(0, y / max)) : 0);
    if (y > 40 && !html.classList.contains('has-scrolled')) html.classList.add('has-scrolled');
  });

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}
