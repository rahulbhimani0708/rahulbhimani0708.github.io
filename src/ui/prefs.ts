/** Footer behaviour: current year, and the visible "Reduce motion" toggle. */

const KEY = 'rb:reduced-motion';
const html = document.documentElement;

/** True when the OS asks for reduced motion or the visitor used the footer toggle. */
export function prefersReducedMotion(): boolean {
  return html.hasAttribute('data-reduced-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function initPrefs(): void {
  document.querySelectorAll<HTMLElement>('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  const btn = document.querySelector<HTMLButtonElement>('[data-motion-toggle]');
  if (!btn) return;

  const render = (): void => {
    const on = html.hasAttribute('data-reduced-motion');
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = (on ? btn.dataset.labelOn : btn.dataset.labelOff) ?? '';
  };

  btn.addEventListener('click', () => {
    const on = !html.hasAttribute('data-reduced-motion');
    html.toggleAttribute('data-reduced-motion', on);
    try {
      if (on) localStorage.setItem(KEY, '1');
      else localStorage.removeItem(KEY);
    } catch {
      /* storage unavailable: the toggle still works for this visit */
    }
    render();
    window.dispatchEvent(new CustomEvent('rb:motionchange', { detail: { reduced: on } }));
  });

  render();
}
