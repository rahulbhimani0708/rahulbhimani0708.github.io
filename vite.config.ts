import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { renderHead, renderPage } from './src/templates/page';

/**
 * Renders every section from src/content/*.ts into index.html at dev and build time,
 * so the whole page is real HTML: readable with JavaScript off, and crawlable.
 * Runtime code in src/ only adds behaviour on top of this markup.
 * Vite restarts the dev server when a content/template file changes.
 */
function staticPage(): Plugin {
  return {
    name: 'static-page',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (!ctx.filename.endsWith('index.html')) return html;
        return html.replace('<!--head-->', renderHead()).replace('<!--app-->', renderPage());
      },
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [staticPage()],
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        about: resolve(__dirname, 'about.html'),
        projects: resolve(__dirname, 'projects.html'),
        contact: resolve(__dirname, 'contact.html'),
      },
    },
  },
});
