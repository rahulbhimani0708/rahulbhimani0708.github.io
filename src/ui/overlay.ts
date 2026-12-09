/**
 * Project detail overlay at #work/<slug>.
 * Back button, browser Back and Esc close it and return to the same scroll position.
 * Without JS the same markup opens through CSS :target.
 */

const PREFIX = '#work/';
const html = document.documentElement;

let current: HTMLElement | null = null;
let opener: HTMLElement | null = null;
let savedY = 0;
let pushed = false;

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

const scrollToY = (y: number) => window.scrollTo({ top: y, behavior: 'instant' });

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
  current.hidden = true;
  current = null;
  html.classList.remove('has-overlay');

  if (!fromHistory) {
    if (pushed) history.back();
    else history.replaceState(null, '', '#work');
  }
  pushed = false;
  scrollToY(savedY);
  opener?.focus({ preventScroll: true });
  opener = null;
  window.dispatchEvent(new CustomEvent('rb:overlay', { detail: { open: false } }));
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
  }
}
