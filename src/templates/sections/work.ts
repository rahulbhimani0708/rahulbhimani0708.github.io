import { filters, projects, workCopy, type Project } from '../../content/projects';
import { esc } from '../html';
import { glyph, linkAttrs, newTabHint, openSection, sectionEyebrow, tags } from './shared';

const catKey = (c: string) => c.toLowerCase().replace(/[^a-z0-9]+/g, '-');

const projectLinks = (p: Project, cls: string) =>
  p.links.length
    ? `<ul class="${cls}">${p.links
        .slice(0, 2)
        .map((l) => `<li><a class="link-arrow" ${linkAttrs(l.href)}>${esc(l.label)} ${glyph('↗')}${newTabHint(l.href)}</a></li>`)
        .join('')}</ul>`
    : '';

function renderCard(p: Project): string {
  return `
      <li class="work__item" data-category="${esc(catKey(p.category))}">
        <article class="card project">
          <p class="project__cat">${esc(p.category)}</p>
          <h3 class="card__title"><a class="stretched" href="#work/${esc(p.slug)}" data-project-open="${esc(p.slug)}">${esc(p.title)}</a></h3>
          <p class="card__body">${esc(p.outcome)}</p>
          ${tags(p.stack)}
          ${projectLinks(p, 'project__links')}
        </article>
      </li>`;
}

export function renderWork(): string {
  const filterButtons = filters
    .map(
      (f, i) =>
        `<li><button class="filter" type="button" data-filter="${esc(f === 'All' ? 'all' : catKey(f))}" aria-pressed="${i === 0}">${esc(f)}</button></li>`,
    )
    .join('');

  return `
${openSection('work')}
  <div class="container">
    <div class="section__head">
      ${sectionEyebrow('work')}
      <h2 class="section__title" id="work-heading">${esc(workCopy.heading)}</h2>
    </div>
    <ul class="filters" aria-label="${esc(workCopy.filterLabel)}" data-filters hidden>${filterButtons}</ul>
    <ul class="card-grid card-grid--3 work__grid" data-work-grid>${projects.map(renderCard).join('')}
    </ul>
  </div>
</section>`;
}

/** One dialog per project, addressable at #work/<slug>. Works without JS via :target. */
export function renderOverlays(): string {
  const o = workCopy.overlay;
  return projects
    .map((p) => {
      const rows: string[] = [];
      if (p.problem) rows.push(`<div class="detail__row"><dt>${esc(o.problem)}</dt><dd>${esc(p.problem)}</dd></div>`);
      if (p.approach) rows.push(`<div class="detail__row"><dt>${esc(o.approach)}</dt><dd>${esc(p.approach)}</dd></div>`);
      if (p.stack.length) rows.push(`<div class="detail__row"><dt>${esc(o.stack)}</dt><dd>${tags(p.stack)}</dd></div>`);
      rows.push(`<div class="detail__row"><dt>${esc(o.outcome)}</dt><dd>${esc(p.outcome)}</dd></div>`);
      if (p.links.length) rows.push(`<div class="detail__row"><dt>${esc(o.links)}</dt><dd>${projectLinks(p, 'detail__links')}</dd></div>`);

      const media = p.media.length
        ? `<div class="detail__media">${p.media
            .slice(0, 3)
            .map((m) =>
              m.kind === 'video'
                ? `<video src="${esc(m.src)}" muted loop playsinline autoplay aria-label="${esc(m.alt)}"></video>`
                : `<img src="${esc(m.src)}" alt="${esc(m.alt)}" loading="lazy" decoding="async" />`,
            )
            .join('')}</div>`
        : '';

      return `
<div class="overlay" id="work/${esc(p.slug)}" data-overlay="${esc(p.slug)}" role="dialog" aria-modal="true" aria-labelledby="ov-${esc(p.slug)}" hidden>
  <div class="overlay__panel">
    <div class="container">
      <a class="overlay__back" href="#work" data-overlay-close>${glyph('←')} ${esc(o.back)}</a>
      <p class="eyebrow">${esc(p.category)}</p>
      <h2 class="overlay__title" id="ov-${esc(p.slug)}" tabindex="-1">${esc(p.title)}</h2>
      <dl class="detail">${rows.join('')}</dl>
      ${media}
    </div>
  </div>
</div>`;
    })
    .join('\n');
}
