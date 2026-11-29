// Copia os scripts de RA e a fonte do node_modules para public/, servidos sem CDN.
import { cpSync, mkdirSync } from 'node:fs';

const files = {
  'node_modules/aframe/dist/aframe-v1.5.0.min.js': 'public/ar/aframe.min.js',
  'node_modules/mind-ar/dist/mindar-image-aframe.prod.js': 'public/ar/mindar-image-aframe.prod.js',
  'node_modules/aframe-troika-text/dist/aframe-troika-text.min.js': 'public/ar/aframe-troika-text.min.js',
  // Rótulo em RA (troika-text só lê fonte estática .woff/.ttf): Fraunces 700, a fonte de títulos do design system.
  'node_modules/@fontsource/fraunces/files/fraunces-latin-700-normal.woff': 'public/fonts/fraunces-700.woff',
};

mkdirSync('public/ar', { recursive: true });
mkdirSync('public/fonts', { recursive: true });
for (const [from, to] of Object.entries(files)) cpSync(from, to);
console.log('AR assets copied to public/');
