import { footer, nav, person, ui } from '../content/site';
import { esc } from './html';

export function renderNav(): string {
  const links = nav.links
    .map((l) => `<li><a class="nav__link" href="${esc(l.href)}" data-nav="${esc(l.href.slice(1))}">${esc(l.label)}</a></li>`)
    .join('');

  return `
<div class="progress" aria-hidden="true"><div class="progress__bar"></div></div>
<div class="cursor" aria-hidden="true" data-cursor>
  <div class="cursor__ring"><div class="cursor__ring-shape"></div><span class="cursor__label">${esc(ui.cursorView)}</span></div>
  <div class="cursor__dot"></div>
</div>
<header class="nav" data-nav-root>
  <div class="nav__inner">
    <a class="nav__logo" href="#top" aria-label="${esc(nav.logoLabel)}">${esc(person.initials)}</a>
    <nav class="nav__menu" id="nav-menu" aria-label="Primary">
      <ul class="nav__links">${links}</ul>
      <a class="btn btn--primary nav__cta" href="${esc(nav.cta.href)}">${esc(nav.cta.label)}</a>
    </nav>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-controls="nav-menu"
      data-label-open="${esc(nav.menuOpen)}" data-label-close="${esc(nav.menuClose)}">${esc(nav.menuOpen)}</button>
  </div>
</header>`;
}

export function renderFooter(): string {
  const year = new Date().getFullYear();
  return `
<footer class="footer">
  <div class="container footer__inner">
    <p class="footer__copy">&copy; <span data-year>${year}</span> ${esc(footer.owner)} &middot; ${esc(footer.builtWith)}</p>
    <button class="footer__motion" type="button" aria-pressed="false" data-motion-toggle
      data-label-off="${esc(footer.reduceMotion)}" data-label-on="${esc(footer.reduceMotionOn)}">${esc(footer.reduceMotion)}</button>
  </div>
</footer>`;
}
