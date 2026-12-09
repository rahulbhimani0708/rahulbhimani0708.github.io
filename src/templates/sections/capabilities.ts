import { capabilities } from '../../content/site';
import { esc } from '../html';
import { openSection, sectionEyebrow, tags } from './shared';

export function renderCapabilities(): string {
  const groups = capabilities.groups
    .map(
      (g, i) => `
      <li class="cap-group" data-ring="${i}">
        <h3 class="cap-group__title">${esc(g.title)}</h3>
        ${tags(g.tags)}
      </li>`,
    )
    .join('');

  return `
${openSection('stack')}
  <div class="container">
    <div class="section__head">
      ${sectionEyebrow('stack')}
      <h2 class="section__title" id="stack-heading">${esc(capabilities.heading)}</h2>
    </div>
    <ul class="cap-grid">${groups}
    </ul>
  </div>
</section>`;
}
