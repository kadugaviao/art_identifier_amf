// Arquivo leve (sem MindAR/A-Frame): pode ser importado pela tela inicial.
// Ordem importa na execução: MindAR e troika registram componentes no AFRAME global.
export const AR_SCRIPTS = ['/ar/aframe.min.js', '/ar/mindar-image-aframe.prod.js', '/ar/aframe-troika-text.min.js'];

let targets: Promise<string> | null = null;

/**
 * targets.mind já baixado, como blob URL. Sem isso o MindAR só começa a baixá-lo
 * depois que a câmera abre, e o carregamento fica vários segundos na tela.
 */
export function targetsUrl(): Promise<string> {
  // no-cache: o servidor guarda o arquivo por 1 dia sob o mesmo nome; assim o navegador pergunta se mudou
  // (resposta 304 quando não mudou), e obras novas são reconhecidas sem esperar o cache vencer.
  targets ??= fetch('/ar/targets.mind', { cache: 'no-cache' })
    .then((r) => {
      if (!r.ok) throw new Error(`targets.mind: HTTP ${r.status}`);
      return r.blob();
    })
    .then((blob) => URL.createObjectURL(blob))
    .catch((err) => {
      targets = null; // permite tentar de novo
      throw err;
    });
  return targets;
}

/** Baixa a RA em segundo plano (sem executar) enquanto o visitante está na tela inicial. */
export function preloadAr() {
  for (const src of AR_SCRIPTS) fetch(src).catch(() => {}); // só aquece o cache HTTP
  targetsUrl().catch(() => {}); // erro reaparece quando a câmera abrir
}
