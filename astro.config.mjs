// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  server: { port: 5173 },
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss()] },
});
