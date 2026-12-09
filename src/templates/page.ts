import { meta, nav, person } from '../content/site';
import { renderFooter, renderNav } from './chrome';
import { esc, jsonLd } from './html';
import { renderSections, type RenderOptions } from './sections';
import { renderOverlays } from './sections/work';

/** Absolute URL for a path relative to the site root (OG/Twitter need absolute URLs). */
const abs = (path: string): string => new URL(path, meta.url).href;

/** JSON-LD `Person` — docs/DESIGN.md › SEO and sharing. */
function personSchema(): string {
  return jsonLd({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: person.name,
    url: meta.url,
    jobTitle: person.jobTitles,
    worksFor: { '@type': 'Organization', name: person.worksFor.name, url: person.worksFor.url },
    sameAs: [person.links.linkedin, person.links.github, person.links.kaggle],
  });
}

/** <head> tags driven by content, injected at <!--head-->: SEO, Open Graph, Twitter card, JSON-LD. */
export function renderHead(): string {
  const img = meta.ogImage;
  const imgUrl = abs(img.path);
  return `
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}" />
<meta name="author" content="${esc(person.name)}" />
<link rel="canonical" href="${esc(meta.url)}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="${esc(meta.siteName)}" />
<meta property="og:locale" content="${esc(meta.locale)}" />
<meta property="og:title" content="${esc(meta.title)}" />
<meta property="og:description" content="${esc(meta.description)}" />
<meta property="og:url" content="${esc(meta.url)}" />
<meta property="og:image" content="${esc(imgUrl)}" />
<meta property="og:image:type" content="image/png" />
<meta property="og:image:width" content="${img.width}" />
<meta property="og:image:height" content="${img.height}" />
<meta property="og:image:alt" content="${esc(img.alt)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(meta.title)}" />
<meta name="twitter:description" content="${esc(meta.description)}" />
<meta name="twitter:image" content="${esc(imgUrl)}" />
<meta name="twitter:image:alt" content="${esc(img.alt)}" />
<script type="application/ld+json">${personSchema()}</script>`;
}

/** Full <body> markup, injected into index.html at <!--app-->. */
export function renderPage(opts: RenderOptions): string {
  return `
<a class="skip-link" href="#main">${esc(nav.skipLink)}</a>
${renderNav()}
<main id="main" tabindex="-1">
${renderSections(opts)}
</main>
${renderFooter()}
${renderOverlays()}`;
}
