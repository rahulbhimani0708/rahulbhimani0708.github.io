import { a11y, sections, type SectionId } from '../../content/site';
import { esc } from '../html';

const byId = (id: SectionId) => {
  const s = sections.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown section ${id}`);
  return s;
};

/** Section eyebrow: mono, uppercase, accent colour, e.g. "02 / AILLEGENT". */
export const sectionEyebrow = (id: SectionId): string => {
  const s = byId(id);
  return `<p class="eyebrow">${esc(s.num)} / ${esc(s.label.toUpperCase())}</p>`;
};

/** Opening <section> tag with anchor, accent and heading reference. */
export const openSection = (id: SectionId, extraClass = ''): string => {
  const s = byId(id);
  return `<section class="section section--${esc(id)}${extraClass ? ' ' + extraClass : ''}" id="${esc(id)}" data-section="${esc(id)}" data-accent="${esc(s.accent)}" aria-labelledby="${esc(id)}-heading">`;
};

export const tags = (items: readonly string[], cls = 'tags'): string =>
  items.length ? `<ul class="${cls}">${items.map((t) => `<li class="tag">${esc(t)}</li>`).join('')}</ul>` : '';

const isExternal = (href: string) => /^https?:\/\//.test(href);

/** Attributes for a link: external links open in a new tab safely. */
export const linkAttrs = (href: string): string =>
  `href="${esc(href)}"${isExternal(href) ? ' target="_blank" rel="noopener noreferrer"' : ''}`;

/** Visually hidden "(opens in a new tab)" for links that linkAttrs sends to a new tab. Place it inside the <a>. */
export const newTabHint = (href: string): string =>
  isExternal(href) ? `<span class="visually-hidden"> ${esc(a11y.newTab)}</span>` : '';

/** Decorative glyph (arrows etc.) hidden from screen readers. */
export const glyph = (g: string): string => `<span aria-hidden="true">${esc(g)}</span>`;
