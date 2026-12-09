import { aillegent, person } from '../../content/site';
import { esc } from '../html';
import { linkAttrs, openSection, sectionEyebrow } from './shared';

export function renderAillegent(): string {
  const cards = aillegent.cards
    .map(
      (c, i) => `
      <li class="card ail-card" data-layer="${i}">
        <p class="card__index">${String(i + 1).padStart(2, '0')}</p>
        <h3 class="card__title">${esc(c.title)}</h3>
        <p class="card__body">${esc(c.body)}</p>
      </li>`,
    )
    .join('');

  const quotes = aillegent.testimonials.length
    ? `<ul class="quotes">${aillegent.testimonials
        .map(
          (t) => `<li class="card quote"><blockquote><p>${esc(t.quote)}</p></blockquote>
          <p class="quote__by">${esc(t.name)} · ${esc(t.company)}</p></li>`,
        )
        .join('')}</ul>`
    : '';

  return `
${openSection('aillegent')}
  <div class="container">
    <div class="section__head">
      ${sectionEyebrow('aillegent')}
      <h2 class="section__title" id="aillegent-heading">${esc(aillegent.heading)}</h2>
      <p class="section__body">${esc(aillegent.body.before)}<a class="inline-link" ${linkAttrs(person.links.aillegent)}>${esc(aillegent.body.linkText)}</a>${esc(aillegent.body.after)}</p>
    </div>
    <ul class="card-grid card-grid--3">${cards}
    </ul>
    ${quotes}
    <p class="section__foot"><a class="btn btn--ghost" ${linkAttrs(aillegent.link.href)}>${esc(aillegent.link.label)}</a></p>
  </div>
</section>`;
}
