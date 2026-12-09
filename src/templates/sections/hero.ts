import { hero } from '../../content/site';
import { esc } from '../html';
import { linkAttrs, openSection } from './shared';

export function renderHero(): string {
  const stats = hero.stats.length
    ? `<ul class="hero__stats">${hero.stats
        .map((s) => `<li class="stat"><span class="stat__num">${esc(s.value)}</span><span class="stat__label">${esc(s.label)}</span></li>`)
        .join('')}</ul>`
    : '';

  return `
${openSection('top')}
  <div class="container hero">
    <p class="eyebrow hero__eyebrow">${esc(hero.eyebrow)}</p>
    <h1 class="hero__headline" id="top-heading">${esc(hero.headline)}</h1>
    <p class="hero__sub">${esc(hero.sub)}</p>
    <div class="hero__actions">
      <a class="btn btn--primary" ${linkAttrs(hero.primary.href)}>${esc(hero.primary.label)}</a>
      <a class="btn btn--ghost" ${linkAttrs(hero.secondary.href)}>${esc(hero.secondary.label)}</a>
    </div>
    <p class="status-chip"><span class="status-chip__dot" aria-hidden="true"></span>${esc(hero.status)}</p>
    ${stats}
  </div>
  <p class="scroll-cue" aria-hidden="true"><span class="scroll-cue__label">${esc(hero.scrollCue)}</span><span class="scroll-cue__line"></span></p>
</section>`;
}
