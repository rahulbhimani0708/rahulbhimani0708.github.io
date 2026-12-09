/** Tiny helpers for build-time HTML templates (run in Node via vite.config.ts). */

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape text for safe use in HTML content and attribute values. */
export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ESC[c]);

/** Join template parts, dropping empty/false values. */
export const join = (parts: Array<string | false | null | undefined>): string => parts.filter(Boolean).join('\n');
