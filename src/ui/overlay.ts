/**
 * Project detail overlay at #work/<slug>.
 * Back button, browser Back and Esc close it and return to the same scroll position.
 * Without JS the same markup opens through CSS :target.
 */

import { getLenis } from '../motion/smooth';

const PREFIX = '#work/';
const html = document.documentElement;

let current: HTMLElement | null = null;
let opener: HTMLElement | null = null;
let savedY = 0;
let pushed = false;
/** True when the overlay was opened from a deep link at boot: savedY predates ScrollTrigger's pin spacers. */
let staleY = false;
/** Scroll + focus to re-apply once the history.back() we triggered has landed (traversal can restore its own scroll). */
let pendingRestore: (() => void) | null = null;

const slugFromHash = (hash: string): string | null =>
  hash.startsWith(PREFIX) ? decodeURIComponent(hash.slice(PREFIX.length)) : null;

const findOverlay = (slug: string) => document.getElementById(`work/${slug}`);

/** Everything except the open dialog becomes inert. */
const setBackgroundInert = (on: boolean): void => {
  for (const el of Array.from(document.body.children)) {
    if (el === current || el.tagName === 'SCRIPT') continue;
    (el as HTMLElement).inert = on;
  }
};

/** Jump without animation; keeps Lenis's internal position in sync (it is stopped while the overlay is open). */
const scrollToY = (y: number): void => {
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  window.scrollTo({ top: y, behavior: 'instant' });
};

/** Live top of #work, read after layout (pin spacers included). */
const workTop = (): number | null => {
  const work = document.getElementById('work');
  return work ? work.getBoundingClientRect().top + window.scrollY : null;
};

function open(slug: string, push: boolean): void {
  const el = findOverlay(slug);
  if (!el) return;
  if (current && current !== el) current.hidden = true;
  else if (!current) savedY = window.scrollY;

  if (push) history.pushState({ overlay: slug }, '', `${PREFIX}${slug}`);
  pushed = push || (pushed && current !== null);

  current = el;
  el.hidden = false;
  el.scrollTop = 0;
  html.classList.add('has-overlay');
  setBackgroundInert(true);
  el.querySelector<HTMLElement>('.overlay__title')?.focus({ preventScroll: true });
  window.dispatchEvent(new CustomEvent('rb:overlay', { detail: { open: true, slug } }));
}

function close(fromHistory = false): void {
  if (!current) return;
  setBackgroundInert(false);
  const slug = current.dataset.overlay ?? '';
  current.hidden = true;
  current = null;
  html.classList.remove('has-overlay');

  const y = (staleY ? workTop() : savedY) ?? savedY;
  staleY = false;
  // Return focus to whatever opened the dialog; for a deep link, to the matching card link.
  const target =
    opener && opener.isConnected
      ? opener
      : document.querySelector<HTMLElement>(`a[data-project-open="${CSS.escape(slug)}"]`);
  opener = null;
  const restore = (): void => {
    scrollToY(y);
    target?.focus({ preventScroll: true });
  };

  if (!fromHistory && pushed) {
    pendingRestore = restore;
    history.back();
  } else if (!fromHistory) {
    history.replaceState(null, '', '#work');
  }
  pushed = false;
  restore();
  window.dispatchEvent(new CustomEvent('rb:overlay', { detail: { open: false } }));

  // Safety nudge: if layout was measured while scroll was locked, let ScrollTrigger re-measure once.
  requestAnimationFrame(() => {
    if (html.scrollWidth > html.clientWidth) window.dispatchEvent(new Event('resize'));
  });
}

export function initOverlay(): void {
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
    if (!a) return;

    if (a.hasAttribute('data-overlay-close')) {
      e.preventDefault();
      close();
      return;
    }
    const slug = slugFromHash(a.getAttribute('href') ?? '');
    if (slug && findOverlay(slug)) {
      e.preventDefault();
      opener = a;
      open(slug, true);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && current) {
      e.preventDefault();
      close();
    }
  });

  window.addEventListener('popstate', () => {
    if (pendingRestore) {
      const restore = pendingRestore;
      pendingRestore = null;
      restore();
      return;
    }
    const slug = slugFromHash(location.hash);
    if (slug && findOverlay(slug)) {
      open(slug, false);
      pushed = true;
    } else if (current) {
      close(true);
    }
  });

  // Deep link: land on the Work section with the overlay open over it.
  const initial = slugFromHash(location.hash);
  if (initial && findOverlay(initial)) {
    const work = document.getElementById('work');
    if (work) scrollToY(work.getBoundingClientRect().top + window.scrollY);
    open(initial, false);
    staleY = true;
  }
}
