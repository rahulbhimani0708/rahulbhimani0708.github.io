/**
 * Active nav: the link whose section contains the viewport's centre line gets `is-active` and
 * aria-current="true". Rects are read live each frame, so pinned sections (position: fixed inside a
 * pin spacer) and Lenis smoothing are handled. Sections without a nav link (hero, capabilities)
 * clear the highlight.
 */
import { rafThrottle } from './motionEnv';

export function initActiveNav(): void {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.nav__link[data-nav]'));
  const sections = Array.from(document.querySelectorAll<HTMLElement>('main [data-section]'));
  if (!links.length || !sections.length) return;

  let current: string | null = null;

  const update = rafThrottle(() => {
    const mid = window.innerHeight / 2;
    let id: string | null = null;
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) id = s.id; // later sections win (a pinned one may overlap the next)
    }
    if (id === current) return;
    current = id;
    for (const l of links) {
      const on = l.dataset.nav === id;
      l.classList.toggle('is-active', on);
      if (on) l.setAttribute('aria-current', 'true');
      else l.removeAttribute('aria-current');
    }
  });

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('hashchange', update);
  update();
}
