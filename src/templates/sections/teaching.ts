import { teaching } from '../../content/teaching';
import { esc } from '../html';
import { openSection, sectionEyebrow, tags } from './shared';

export function renderTeaching(): string {
  const cards = teaching.programmes
    .map(
      (p, i) => `
      <li class="card programme" data-node="${i}">
        <p class="card__index" aria-hidden="true">${String(i + 1).padStart(2, '0')}</p>
        <h3 class="card__title">${esc(p.title)}</h3>
        ${tags(p.facts)}
        ${'via' in p && p.via ? `<p class="programme__via">${esc(teaching.viaPrefix)} ${esc(p.via)}</p>` : ''}
      </li>`,
    )
    .join('');

  return `
${openSection('teaching')}
  <div class="container">
    <div class="section__head">
      ${sectionEyebrow('teaching')}
      <h2 class="section__title" id="teaching-heading">${esc(teaching.heading)}</h2>
      <p class="section__body">${esc(teaching.body)}</p>
    </div>
    <ul class="card-grid card-grid--2">${cards}
    </ul>
    <p class="section__foot"><a class="btn btn--primary" href="${esc(teaching.cta.href)}" data-contact-type="${esc(teaching.cta.contactType)}">${esc(teaching.cta.label)}</a></p>
  </div>
</section>`;
}
