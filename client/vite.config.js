import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // The GitHub Pages build lives under /<repo>/ and has no server.
  const isStatic = env.VITE_STATIC === '1';
  return {
    base: isStatic ? env.VITE_BASE || '/marap/' : '/',
    plugins: [react(), tailwindcss()],
    server: {
      port: 5180, strictPort: true,
      proxy: { '/api': 'http://localhost:4100' },
      fs: { allow: ['..'] }, // the static build reads the content catalog from ../server
    },
    build: {
      rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom', 'react-router-dom'], motion: ['framer-motion'] } } },
    },
  };
});
