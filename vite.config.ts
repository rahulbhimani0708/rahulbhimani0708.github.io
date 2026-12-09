import { resolve } from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { renderHead, renderPage } from './src/templates/page';

/**
 * Renders every section from src/content/*.ts into index.html at dev and build time,
 * so the whole page is real HTML: readable with JavaScript off, and crawlable.
 * Runtime code in src/ only adds behaviour on top of this markup.
 * Vite restarts the dev server when a content/template file changes.
 */
function staticPage(formEndpoint: string): Plugin {
  return {
    name: 'static-page',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (!ctx.filename.endsWith('index.html')) return html;
        return html.replace('<!--head-->', renderHead()).replace('<!--app-->', renderPage({ formEndpoint }));
      },
    },
  };
}

export default defineConfig(({ mode }) => {
  // .env files locally; a plain environment variable in CI (repo variable VITE_FORMSPREE_ENDPOINT).
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env };
  const formEndpoint = (env.VITE_FORMSPREE_ENDPOINT ?? '').trim();

  return {
    base: '/',
    plugins: [staticPage(formEndpoint)],
    build: {
      target: 'es2022',
      // three.js lives in its own lazily loaded chunk (~137 KB gzip); total JS budget is tracked by hand (≤ 220 KB gzip).
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          about: resolve(__dirname, 'about.html'),
          projects: resolve(__dirname, 'projects.html'),
          contact: resolve(__dirname, 'contact.html'),
        },
      },
    },
  };
});
