import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/** The built site may load and talk to these places only, so a script that gets in by some hole can't
 *  run or send anything away. Left out while developing: Vite's live reload needs an inline script. */
const contentPolicy = (api: string) => ({
  name: 'grove-content-policy',
  apply: 'build' as const,
  transformIndexHtml: () => [{
    tag: 'meta',
    injectTo: 'head-prepend' as const,
    attrs: {
      'http-equiv': 'Content-Security-Policy',
      content: [
        "default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", 'font-src https://fonts.gstatic.com',
        `img-src 'self' data: ${api}`, `media-src ${api}`, `connect-src ${api}`, "manifest-src 'self'", "worker-src 'self'", "base-uri 'none'", "form-action 'self'",
      ].join('; '),
    },
  }],
});

export default defineConfig(({ mode }) => ({
  plugins: [react(), contentPolicy(new URL(process.env.VITE_API_URL || loadEnv(mode, '.').VITE_API_URL || 'http://127.0.0.1:8000').origin)],
  server: {
    port: 8082,
    strictPort: false,
  },
}));
