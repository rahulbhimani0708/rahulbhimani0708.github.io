/** Tiny helpers for build-time HTML templates (run in Node via vite.config.ts). */

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape text for safe use in HTML content and attribute values. */
export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ESC[c]);

/**
 * Serialise data for an inline <script type="application/ld+json">.
 * `<`, `>` and `&` are escaped so text can never close the script element;
 * U+2028/2029 are escaped for older JS parsers.
 */
export const jsonLd = (data: unknown): string =>
  JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

/** Join template parts, dropping empty/false values. */
export const join = (parts: Array<string | false | null | undefined>): string => parts.filter(Boolean).join('\n');
