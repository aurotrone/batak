import { defineConfig } from 'vite';

// https://vitejs.dev/config
export default defineConfig({
  define: {
    'process.env.GITHUB_OWNER': JSON.stringify(process.env.GITHUB_OWNER || 'aaif-batak'),
    'process.env.GITHUB_REPO': JSON.stringify(process.env.GITHUB_REPO || 'batak'),
    'process.env.BATAK_BUNDLE_NAME': JSON.stringify(process.env.BATAK_BUNDLE_NAME || 'Batak'),
    'process.env.BATAK_DISABLE_UPDATES': JSON.stringify(process.env.BATAK_DISABLE_UPDATES ?? ''),
  },
});
