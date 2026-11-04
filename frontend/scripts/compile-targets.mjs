// Compila ../content/targets/*.jpg (em ordem de nome: 00-, 01-, ...) em public/ar/targets.mind.
// A posição de cada imagem aqui é o targetIndex gravado no banco.
import { OfflineCompiler } from 'mind-ar/src/image-target/offline-compiler.js';
import { loadImage } from 'canvas';
import { readdirSync, writeFileSync } from 'node:fs';

const dir = '../content/targets';
const names = readdirSync(dir).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort();
if (names.length === 0) throw new Error(`Nenhuma imagem em ${dir}`);

names.forEach((n, i) => console.log(`targetIndex ${i}: ${n}`));
const images = await Promise.all(names.map((n) => loadImage(`${dir}/${n}`)));
const compiler = new OfflineCompiler();
await compiler.compileImageTargets(images, (p) => process.stdout.write(`\r${p.toFixed(0)}%`));
writeFileSync('public/ar/targets.mind', Buffer.from(compiler.exportData()));
console.log('\npublic/ar/targets.mind gerado');
