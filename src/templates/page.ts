import { meta, nav } from '../content/site';
import { renderFooter, renderNav } from './chrome';
import { esc } from './html';
import { renderSections, type RenderOptions } from './sections';
import { renderOverlays } from './sections/work';

/** <head> tags driven by content, injected at <!--head-->. SEO/OG/JSON-LD are completed in phase 6. */
export function renderHead(): string {
  return `
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}" />
<link rel="canonical" href="${esc(meta.url)}" />`;
}

/** Full <body> markup, injected into index.html at <!--app-->. */
export function renderPage(opts: RenderOptions): string {
  return `
<a class="skip-link" href="#main">${esc(nav.skipLink)}</a>
${renderNav()}
<main id="main">
${renderSections(opts)}
</main>
${renderFooter()}
${renderOverlays()}`;
}
