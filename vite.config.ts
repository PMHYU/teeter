import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), '') };
  // Absolute site URL for link previews: VITE_SITE_URL, else Vercel's production domain
  const site = (env.VITE_SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : '')).replace(/\/$/, '');
  return {
    plugins: [{ name: 'site-url', transformIndexHtml: (html: string) => html.replaceAll('__SITE_URL__', site) }],
    server: {
      port: 5173,
      host: true,
      // Local API (vercel dev serves /api on 3000)
      proxy: { '/api': 'http://127.0.0.1:3000' },
    },
    build: { target: 'es2020', chunkSizeWarningLimit: 400 },
  };
});
