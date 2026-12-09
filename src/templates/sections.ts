import { renderAillegent } from './sections/aillegent';
import { renderCapabilities } from './sections/capabilities';
import { renderContact } from './sections/contact';
import { renderHero } from './sections/hero';
import { renderQuantum } from './sections/quantum';
import { renderTeaching } from './sections/teaching';
import { renderWork } from './sections/work';

export interface RenderOptions {
  /** Formspree endpoint from VITE_FORMSPREE_ENDPOINT; empty disables the form with a notice. */
  formEndpoint: string;
}

export function renderSections(opts: RenderOptions): string {
  return [
    renderHero(),
    renderAillegent(),
    renderQuantum(),
    renderWork(),
    renderTeaching(),
    renderCapabilities(),
    renderContact(opts.formEndpoint),
  ].join('\n');
}
