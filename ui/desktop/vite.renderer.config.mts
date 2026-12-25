import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

// https://vitejs.dev/config
export default defineConfig({
  define: {
    'process.env.BATAK_TUNNEL': JSON.stringify(process.env.BATAK_TUNNEL !== 'no' && process.env.BATAK_TUNNEL !== 'none'),
    'process.env.BATAK_DISABLE_UPDATES': JSON.stringify(process.env.BATAK_DISABLE_UPDATES ?? ''),
  },

  plugins: [tailwindcss()],

  // Vite caches a copy of @aaif/batak-acp-client and doesn't notice when we rebuild it
  // locally, so it serves stale code until you clear node_modules/.vite by hand.
  // Excluding it makes Vite always read the latest ui/batak-acp-client/dist build.
  // Dev-server only — release builds ignore optimizeDeps.
  optimizeDeps: {
    exclude: ['@aaif/batak-acp-client'],
  },

  build: {
    target: 'esnext'
  },
});
