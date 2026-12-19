import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

const rawSiteUrl = process.env.SITE_URL ?? 'https://teamloop.dberchiyan.com';
const siteUrl = rawSiteUrl.replace(/\/+$/, '');

export default defineConfig({
  site: siteUrl,
  output: 'static',
  trailingSlash: 'never',
  compressHTML: true,
  devToolbar: {
    enabled: false,
  },
  build: {
    format: 'file',
    assets: '_landing',
    inlineStylesheets: 'never',
  },
  integrations: [
    sitemap({
      filter: (page) => !page.endsWith('/404'),
      serialize: (item) => ({
        ...item,
        lastmod: new Date('2026-12-10T00:00:00.000Z').toISOString(),
      }),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    build: {
      assetsInlineLimit: 0,
    },
  },
});
