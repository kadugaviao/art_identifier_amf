import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Libera o acesso pelo Cloudflare Quick Tunnel (HTTPS no celular).
    allowedHosts: ['.trycloudflare.com'],
    proxy: { '/api': 'http://localhost:8080', '/media': 'http://localhost:8080' },
  },
});
