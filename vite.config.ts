import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base: './'` makes every asset path relative, so the same build works at
// https://<user>.github.io/<repo>/, at a custom domain root, or in any subfolder.
// Routing uses HashRouter (URLs like /#/projects), which GitHub Pages serves
// without any 404 redirect tricks.
export default defineConfig(({ mode }) => ({
  base: './',
  // The map's debug view is compiled in only for local development, or for a
  // build made with VITE_MAP_DEBUG=1. On the published site it does not exist.
  define: { __MAP_DEBUG__: JSON.stringify(mode === 'development' || (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.VITE_MAP_DEBUG === '1') },
  plugins: [react()],
  build: {
    target: 'es2019',
    assetsInlineLimit: 2048,
  },
}));
