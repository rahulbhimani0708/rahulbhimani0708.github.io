/** Work grid filter: All · AI Agents · LLMs · Quantum · Products. Without JS every card shows. */
export function initWorkFilter(): void {
  const list = document.querySelector<HTMLElement>('[data-filters]');
  const items = document.querySelectorAll<HTMLElement>('[data-work-grid] > [data-category]');
  if (!list || !items.length) return;

  const buttons = list.querySelectorAll<HTMLButtonElement>('[data-filter]');
  list.hidden = false;

  list.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-filter]');
    if (!btn) return;
    const filter = btn.dataset.filter;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    items.forEach((item) => {
      item.hidden = filter !== 'all' && item.dataset.category !== filter;
    });
  });
}
