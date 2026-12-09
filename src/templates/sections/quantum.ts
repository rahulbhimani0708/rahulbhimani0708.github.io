import { quantum } from '../../content/site';
import { esc } from '../html';
import { linkAttrs, newTabHint, openSection, sectionEyebrow } from './shared';

export function renderQuantum(): string {
  const tiles = quantum.tiles
    .map((t, i) => {
      const link = 'link' in t && t.link;
      const title = link
        ? `<a class="stretched" ${linkAttrs(link.href)} data-project-link>${esc(t.title)}${newTabHint(link.href)}</a>`
        : esc(t.title);
      return `
      <li class="card q-tile${link ? ' is-linked' : ''}" data-wire="${i}">
        <p class="card__index" aria-hidden="true">q${i}</p>
        <h3 class="card__title">${title}</h3>
        <p class="card__body">${esc(t.body)}</p>
        ${link ? `<p class="card__more" aria-hidden="true">${esc(link.label)} →</p>` : ''}
      </li>`;
    })
    .join('');

  return `
${openSection('quantum')}
  <div class="container">
    <div class="section__head">
      ${sectionEyebrow('quantum')}
      <h2 class="section__title" id="quantum-heading">${esc(quantum.heading)}</h2>
      <p class="section__body">${esc(quantum.body)}</p>
    </div>
    <ul class="card-grid card-grid--2">${tiles}
    </ul>
  </div>
</section>`;
}
