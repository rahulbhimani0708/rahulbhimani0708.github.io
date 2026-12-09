/** Mobile full-screen menu: toggle, Esc to close, close on link click. Active-section highlight lands in phase 5. */
export function initNav(): void {
  const root = document.querySelector<HTMLElement>('[data-nav-root]');
  const toggle = root?.querySelector<HTMLButtonElement>('.nav__toggle');
  const menu = root?.querySelector<HTMLElement>('.nav__menu');
  if (!root || !toggle || !menu) return;

  // While the full-screen menu is open, everything outside the header is inert, so
  // Tab cannot escape into the page hidden behind it. Only elements we made inert are restored.
  const madeInert = new Set<HTMLElement>();
  const setPageInert = (on: boolean): void => {
    if (on) {
      for (const el of Array.from(document.body.children) as HTMLElement[]) {
        if (el === root || el.tagName === 'SCRIPT' || el.inert) continue;
        el.inert = true;
        madeInert.add(el);
      }
    } else {
      madeInert.forEach((el) => (el.inert = false));
      madeInert.clear();
    }
  };

  const setOpen = (open: boolean, returnFocus = false): void => {
    setPageInert(open);
    root.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = (open ? toggle.dataset.labelClose : toggle.dataset.labelOpen) ?? '';
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (open) menu.querySelector<HTMLElement>('a')?.focus();
    else if (returnFocus) toggle.focus();
  };

  toggle.addEventListener('click', () => setOpen(!root.classList.contains('is-open')));
  menu.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('is-open')) setOpen(false, true);
  });
  // Leaving the mobile breakpoint with the menu open must not leave the page scroll-locked.
  matchMedia('(min-width: 900px)').addEventListener('change', (e) => {
    if (e.matches) setOpen(false);
  });
}
