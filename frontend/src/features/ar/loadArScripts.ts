import { AR_SCRIPTS, targetsUrl } from './preload';

let loading: Promise<void> | null = null;

// O MindAR pede a câmera sem resolução (o navegador entrega ~640x480) e não aceita configuração.
// Completa o pedido com HD e foco contínuo; o resto do pedido do MindAR é mantido.
// shortcut: 1280x720 equilibra nitidez e velocidade do rastreamento; subir para 1920x1080 se os celulares aguentarem.
function preferHdCamera() {
  const media = navigator.mediaDevices;
  if (!media?.getUserMedia) return;
  const original = media.getUserMedia.bind(media);
  media.getUserMedia = (constraints) => {
    const video = constraints?.video;
    if (!video || typeof video !== 'object') return original(constraints);
    return original({
      ...constraints,
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet],
        ...video,
      },
    });
  };
}

preferHdCamera(); // uma vez, quando a parte de RA é carregada

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.async = false; // baixa em paralelo, mas executa na ordem em que foi inserido
    el.onload = () => resolve();
    el.onerror = () => reject(new Error(`Falha ao carregar ${src}`));
    document.head.appendChild(el);
  });
}

/** Carrega os scripts de RA (uma vez) e o targets.mind em paralelo; devolve a URL do targets. */
export async function loadArScripts(): Promise<string> {
  loading ??= Promise.all(AR_SCRIPTS.map(loadScript))
    .then(() => {})
    .catch((err) => {
      loading = null; // permite tentar de novo
      throw err;
    });
  const [, url] = await Promise.all([loading, targetsUrl()]);
  return url;
}
