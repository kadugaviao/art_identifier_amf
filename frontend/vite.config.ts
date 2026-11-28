import { readFile } from 'node:fs/promises';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Só no `npm run dev`: serve as imagens de content/targets em /preview-bg/ para a prévia (preview.html)
// usar como "vídeo" de câmera. Apenas nomes simples de .jpg, nada fora da pasta.
function previewTargets(): Plugin {
  return {
    name: 'preview-targets',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/preview-bg/', async (req, res, next) => {
        const name = decodeURIComponent((req.url ?? '').slice(1).split('?')[0]);
        if (!/^[\w-]+\.jpg$/.test(name)) return next();
        try {
          const data = await readFile(new URL(`../content/targets/${name}`, import.meta.url));
          res.setHeader('Content-Type', 'image/jpeg');
          res.end(data);
        } catch {
          next();
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), previewTargets()],
  server: {
    // Libera o acesso pelo Cloudflare Quick Tunnel (HTTPS no celular).
    allowedHosts: ['.trycloudflare.com'],
    proxy: { '/api': 'http://localhost:8080', '/media': 'http://localhost:8080' },
  },
});
