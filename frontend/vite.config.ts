import { resolve } from 'node:path';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import checker from 'vite-plugin-checker';

const previewApiTarget = process.env.VITE_PREVIEW_API_TARGET ?? 'http://127.0.0.1:3100';

export default defineConfig({
  plugins: [react(), tailwindcss(), checker({ typescript: true, enableBuild: false })],
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: false,
      },
      '/health': {
        target: 'http://localhost:3000',
        changeOrigin: false,
      },
      '/ready': {
        target: 'http://localhost:3000',
        changeOrigin: false,
      },
    },
  },
  preview: {
    port: 4173,
    strictPort: true,
    proxy: {
      '/api': {
        target: previewApiTarget,
        changeOrigin: false,
      },
      '/health': {
        target: previewApiTarget,
        changeOrigin: false,
      },
      '/ready': {
        target: previewApiTarget,
        changeOrigin: false,
      },
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules\/(react|react-dom|scheduler)\// },
            { name: 'radix', test: /node_modules\/@radix-ui\// },
            { name: 'forms', test: /node_modules\/(zod|react-hook-form|@hookform)\// },
            { name: 'i18n', test: /node_modules\/(i18next|react-i18next)\// },
            { name: 'vendor', test: /node_modules\/(@tanstack|react-router|sonner|openapi-fetch)\// },
          ],
        },
      },
    },
  },
});
