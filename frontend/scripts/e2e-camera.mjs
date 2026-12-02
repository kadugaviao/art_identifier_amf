// Teste do app real com câmera falsa (Chrome instalado + playwright-core): RA, narração (inclusive bloqueada
// como no iPhone), obra fora do quadro, "Ler a história", troca de obra e os erros de câmera.
// Precisa do back e do front rodando: `docker compose up -d --wait db app` e `npm run dev`.
// Uso: npm run e2e [-- ar|preloaded|blocked|sequence|expanded|errors]   (prints e vídeos da câmera falsa ficam em e2e-out/)
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';

const dir = 'e2e-out';
const only = process.argv[2];
mkdirSync(dir, { recursive: true });

// Vídeos da câmera falsa: a Fiori parada, e a sequência obra → parede → outra obra → parede (em loop).
const T = '../content/targets';
const V = 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=0xe8e4dc,setsar=1';
const ffmpeg = (...args) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args]);
if (!existsSync(`${dir}/fiori.mjpeg`)) ffmpeg('-loop', '1', '-t', '3', '-i', `${T}/00-fiori.jpg`, '-vf', V, '-r', '15', `${dir}/fiori.mjpeg`);
if (!existsSync(`${dir}/sequencia-fiori-tetti.mjpeg`))
  ffmpeg(
    '-f', 'lavfi', '-i', 'color=c=0xe8e4dc:s=1280x720:r=15:d=6', '-f', 'lavfi', '-i', 'color=c=0xe8e4dc:s=1280x720:r=15:d=1',
    '-loop', '1', '-t', '8', '-i', `${T}/00-fiori.jpg`, '-loop', '1', '-t', '8', '-i', `${T}/01-tetti-di-gubbio.jpg`,
    '-filter_complex', `[2]${V}[a];[3]${V}[b];[0]setsar=1[g];[1]setsar=1[h];[a][g][b][h]concat=n=4:v=1[o]`,
    '-map', '[o]', '-r', '15', '-c:v', 'mjpeg', '-q:v', '3', `${dir}/sequencia-fiori-tetti.mjpeg`,
  );

const APP = 'http://localhost:5173/';
const gl = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'];
const cam = (file) => ['--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${process.cwd()}/${dir}/${file}`, '--use-fake-ui-for-media-stream'];
const log = (...a) => console.log(...a);
const results = [];
const check = (name, ok, extra = '') => { results.push([name, ok]); log(ok ? 'OK  ' : 'FALHOU', name, extra); };

async function open({ args, viewport = { width: 390, height: 844 }, init, permissions, beforeTap }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args });
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, permissions });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => log('  erro na página:', e.message));
  await page.goto(APP);
  if (beforeTap) await beforeTap(page);
  await page.getByRole('button', { name: 'Começar visita' }).click();
  return { browser, page };
}
const narrButton = (page) => page.locator('.amf-narr[data-state]').first();

async function ar(name, viewport) {
  const { browser, page } = await open({ args: [...gl, ...cam('fiori.mjpeg')], viewport });
  await page.locator('.story').waitFor({ timeout: 45000 });
  await page.waitForTimeout(2500); // narração começa, rótulo assenta
  await page.screenshot({ path: `${dir}/ar-${name}.png` });
  check(`RA ${name}: obra reconhecida`, (await page.locator('#story-title').textContent()) === 'Fiori');
  check(`RA ${name}: narração tocando`, (await narrButton(page).getAttribute('data-state')) === 'playing');
  await browser.close();
}

async function blocked() {
  // Simula o iPhone: narração só toca dentro de um toque.
  const init = () => {
    // libera só durante o próprio toque (a ativação do Chrome dura ~5 s, mais que a do iPhone)
    let inTap = false;
    addEventListener('click', () => { inTap = true; setTimeout(() => (inTap = false)); }, true);
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes('/media/audio/') && !inTap)
        return Promise.reject(new DOMException('bloqueado no teste', 'NotAllowedError'));
      return play.call(this);
    };
  };
  const { browser, page } = await open({ args: [...gl, ...cam('fiori.mjpeg')], init });
  await page.locator('.story').waitFor({ timeout: 45000 });
  await page.waitForTimeout(1500);
  const btn = narrButton(page);
  check('bloqueada: mostra "Ouvir narração"', (await btn.getAttribute('data-state')) === 'blocked', await btn.textContent());
  await page.screenshot({ path: `${dir}/narr-blocked.png` });
  await btn.click();
  await page.waitForTimeout(1500);
  check('bloqueada: o toque toca', (await btn.getAttribute('data-state')) === 'playing');
  await btn.click();
  await page.waitForTimeout(500);
  check('pausar', (await btn.getAttribute('data-state')) === 'paused', await btn.textContent());
  await btn.click();
  await page.waitForTimeout(800);
  check('retomar', (await btn.getAttribute('data-state')) === 'playing');
  await browser.close();
}

async function sequence() {
  const { browser, page } = await open({ args: [...gl, ...cam('sequencia-fiori-tetti.mjpeg')] });
  await page.locator('.story').waitFor({ timeout: 45000 });
  check('sequência: reconhece a primeira', (await page.locator('#story-title').textContent()) === 'Fiori');
  // Painel grande e compacto da mesma obra são o mesmo elemento (mesma key): a pintura não se repete quando a
  // câmera perde e reencontra a obra. Outra obra cria um painel novo, pintado de novo.
  await page.evaluate(() => (document.querySelector('.amf-speech--story').dataset.e2e = 'fiori'));
  const samePanel = () => page.evaluate(() => document.querySelector('section.amf-speech')?.dataset.e2e === 'fiori');
  await page.locator('.lost').waitFor({ timeout: 20000 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${dir}/lost.png` });
  check('fora do quadro: título visível', (await page.locator('#lost-title').textContent()) === 'Fiori');
  check('fora do quadro: controle visível', await narrButton(page).isVisible());
  check('pintura: a mesma obra fora do quadro não repinta', await samePanel());
  await page.getByRole('button', { name: 'Ler a história' }).click();
  await page.locator('.story').waitFor();
  check('ler a história: abre o texto', await page.locator('.story .amf-speech__body').isVisible());
  check('ler a história: foco no texto', await page.evaluate(() => document.activeElement?.classList.contains('amf-speech__body')));
  check('pintura: a mesma obra de volta não repinta', await samePanel());
  await page.screenshot({ path: `${dir}/ler-historia.png` });
  await page.waitForFunction(() => document.querySelector('#story-title')?.textContent === 'Tetti di Gubbio', null, { timeout: 30000 });
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${dir}/troca-150ms.png` });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${dir}/troca-depois.png` });
  check('troca: outra obra e outra narração', (await narrButton(page).getAttribute('data-state')) !== 'idle');
  check('pintura: outra obra é pintada', !(await samePanel()) && (await page.locator('.story.amf-speech--paint').count()) === 1);
  await browser.close();
}

// Aberta pelo botão, a história não recolhe quando a obra sai do quadro; outra obra volta ao painel baixo.
async function expanded() {
  const { browser, page } = await open({ args: [...gl, ...cam('sequencia-fiori-tetti.mjpeg')] });
  await page.locator('.story').waitFor({ timeout: 45000 });
  await page.getByRole('button', { name: 'Abrir a história inteira' }).click();
  await page.evaluate(() => {
    window.__lostShown = false;
    new MutationObserver(() => { if (document.querySelector('.lost')) window.__lostShown = true; })
      .observe(document.body, { childList: true, subtree: true });
  });
  await page.waitForFunction(() => document.querySelector('#story-title')?.textContent === 'Tetti di Gubbio', null, { timeout: 45000 });
  check('aberta: não recolhe com a obra fora do quadro', !(await page.evaluate(() => window.__lostShown)));
  check('aberta: outra obra volta ao painel baixo', !(await page.locator('.story--expanded').count()));
  await browser.close();
}

async function cameraError(name, opts, expected) {
  const { browser, page } = await open(opts);
  await page.locator('.amf-msg__title').waitFor({ timeout: 30000 });
  const title = await page.locator('.amf-msg__title').textContent();
  await page.screenshot({ path: `${dir}/erro-${name}.png` });
  check(`erro ${name}`, title.includes(expected), title);
  await browser.close();
}

// Quem fica na tela inicial encontra a RA já executada (adiantada com a tela parada) ao tocar.
async function preloaded() {
  const { browser, page } = await open({ args: [...gl, ...cam('fiori.mjpeg')], beforeTap: async (p) => {
    await p.waitForFunction(() => window.AFRAME && window.MINDAR, null, { timeout: 20000 }).catch(() => {});
    check('pré-carga: RA executada na tela inicial', await p.evaluate(() => !!(window.AFRAME && window.MINDAR)));
    check('pré-carga: tela inicial intacta', await p.getByRole('button', { name: 'Começar visita' }).isVisible() &&
      (await p.locator('a-scene').count()) === 0);
  } });
  await page.locator('.story').waitFor({ timeout: 45000 });
  check('pré-carga: obra reconhecida', (await page.locator('#story-title').textContent()) === 'Fiori');
  await browser.close();
}

const tests = {
  ar: async () => { await ar('em-pe', { width: 390, height: 844 }); await ar('deitado', { width: 844, height: 390 }); },
  preloaded, blocked, sequence, expanded,
  errors: async () => {
    // sem a flag de aceitar a permissão: o Chrome automatizado nega
    await cameraError('negada', { args: [...gl, '--use-fake-device-for-media-stream'] }, 'permissão');
    // o Chrome automatizado sempre tem uma câmera falsa: simula o aparelho sem câmera
    await cameraError('sem-camera', { args: [...gl, ...cam('fiori.mjpeg')], init: () => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('sem câmera no teste', 'NotFoundError'));
    } }, 'Não encontrei');
    await cameraError('ocupada', { args: [...gl, ...cam('fiori.mjpeg')], init: () => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('ocupada no teste', 'NotReadableError'));
    } }, 'Outro app');
    await cameraError('sem-suporte', { args: gl, init: () => { delete Object.getPrototypeOf(navigator.mediaDevices).getUserMedia; } }, 'navegador');
  },
};
for (const [name, fn] of Object.entries(tests)) if (!only || only === name) await fn();
log(`\n${results.filter((r) => r[1]).length}/${results.length} passaram`);
process.exit(results.every((r) => r[1]) ? 0 : 1);
