import { sections, type SectionMeta } from '../content/site';
import { esc } from './html';

/** Section eyebrow: mono, uppercase, accent colour, e.g. "02 / AILLEGENT". */
export const eyebrow = (s: SectionMeta): string =>
  `<p class="eyebrow">${esc(s.num)} / ${esc(s.label.toUpperCase())}</p>`;

/**
 * Phase 1: seven empty sections with anchors, eyebrows and accents.
 * Phase 2 fills each body from src/content/*.ts.
 */
export function renderSections(): string {
  return sections
    .map(
      (s) => `
<section class="section section--${esc(s.id)}" id="${esc(s.id)}" data-section="${esc(s.id)}" data-accent="${esc(s.accent)}"
  aria-label="${esc(s.label)}">
  <div class="container">
    ${eyebrow(s)}
  </div>
</section>`,
    )
    .join('\n');
}
