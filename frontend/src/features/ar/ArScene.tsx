import { useEffect, useRef } from 'react';
import type { Artwork } from '../artworks/artworks';
import { loadArScripts } from './loadArScripts';

type Props = {
  artworks: Artwork[];
  onReady: () => void;
  onFound: (targetIndex: number) => void;
  onLost: (targetIndex: number) => void;
  /** camera: o navegador não abriu a câmera · ar: os scripts da RA não carregaram */
  onError: (kind: 'camera' | 'ar') => void;
};

type Handlers = Pick<Props, 'onFound' | 'onLost'>;

// Rótulo em RA, com o estilo simples que o A-Frame faz bem: uma faixa plana visor, sólida,
// título em Fraunces 700 e uma faixa fina amarela sob ele. As cores são os tokens ar-* do styles.css,
// lidos ao montar a cena, para a RA seguir o tokens.json.
function arStyle() {
  const css = getComputedStyle(document.documentElement);
  const token = (name: string) => css.getPropertyValue(`--ar-${name}`).trim();
  return {
    plate: token('plate'),
    plateOpacity: Number(token('plate-opacity') || 1),
    text: token('text'),
    secondary: token('text-secondary'),
    rule: token('rule'),
    font: '/fonts/fraunces-700.woff',
  };
}

type MindarSystem = { start(): void; stop(): void; video?: HTMLVideoElement };
type SceneEl = HTMLElement & { systems?: Record<string, MindarSystem | undefined> };

function el(tag: string, attrs: Record<string, string>, children: HTMLElement[] = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...children);
  return e;
}

// Monta a cena com DOM puro: o React só é dono do <div> container, nunca dos elementos A-Frame.
function buildScene(artworks: Artwork[], targetsSrc: string, on: Handlers): SceneEl {
  const AR = arStyle();
  const plateMaterial = `shader: flat; color: ${AR.plate}; opacity: ${AR.plateOpacity}; transparent: ${AR.plateOpacity < 1}`;
  const targets = artworks.map((a) => {
    const target = el('a-entity', { 'mindar-image-target': `targetIndex: ${a.targetIndex}` }, [
      // Na obra só título e artista; a história vai na fala do Toninho (legível a qualquer distância).
      el('a-plane', { material: plateMaterial, width: '1', height: '0.3', position: '0 0 0.01' }),
      el('a-troika-text', {
        value: a.title,
        font: AR.font,
        'font-size': '0.075',
        align: 'center',
        'max-width': '0.9',
        color: AR.text,
        position: '0 0.055 0.02',
      }),
      el('a-plane', { material: `shader: flat; color: ${AR.rule}`, width: '0.16', height: '0.008', position: '0 0 0.02' }),
      el('a-troika-text', {
        value: a.artist,
        font: AR.font,
        'font-size': '0.045',
        align: 'center',
        'max-width': '0.9',
        color: AR.secondary,
        position: '0 -0.065 0.02',
      }),
    ]);
    target.addEventListener('targetFound', () => on.onFound(a.targetIndex));
    target.addEventListener('targetLost', () => on.onLost(a.targetIndex));
    return target;
  });

  return el(
    'a-scene',
    {
      'mindar-image': `imageTargetSrc: ${targetsSrc}; maxTrack: 1; uiScanning: no; uiError: no; filterMinCF: 0.0001; filterBeta: 0.001`,
      'color-space': 'sRGB',
      renderer: 'colorManagement: true',
      'vr-mode-ui': 'enabled: false',
      'device-orientation-permission-ui': 'enabled: false',
      embedded: '',
    },
    [el('a-camera', { position: '0 0 0', 'look-controls': 'enabled: false' }), ...targets],
  );
}

export default function ArScene({ artworks, onReady, onFound, onLost, onError }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onReady, onFound, onLost, onError });
  callbacks.current = { onReady, onFound, onLost, onError };

  useEffect(() => {
    let cancelled = false; // StrictMode monta duas vezes: a primeira montagem não cria cena
    let scene: SceneEl | null = null;
    let ready = false;

    // O MindAR lê o tamanho da câmera só ao iniciar; ao girar o celular a imagem troca de
    // largura/altura e ele para de reconhecer. Então reinicia quando a orientação muda.
    const isPortrait = () => window.innerHeight > window.innerWidth;
    let startedPortrait = isPortrait();
    const restartIfRotated = () => {
      if (!scene || !ready || isPortrait() === startedPortrait) return;
      startedPortrait = isPortrait();
      ready = false;
      const system = scene.systems?.['mindar-image-system'];
      system?.stop();
      system?.start();
    };
    window.addEventListener('resize', restartIfRotated);

    loadArScripts()
      .then((targetsSrc) => {
        if (cancelled || !containerRef.current) return;
        scene = buildScene(artworks, targetsSrc, {
          onFound: (i) => callbacks.current.onFound(i),
          onLost: (i) => callbacks.current.onLost(i),
        });
        scene.addEventListener('arReady', () => {
          ready = true;
          callbacks.current.onReady();
          restartIfRotated(); // girou enquanto ainda iniciava
        });
        scene.addEventListener('arError', () => callbacks.current.onError('camera'));
        containerRef.current.appendChild(scene);
      })
      .catch(() => callbacks.current.onError('ar'));

    return () => {
      cancelled = true;
      window.removeEventListener('resize', restartIfRotated);
      if (!scene) return;
      const s = scene;
      const system = () => s.systems?.['mindar-image-system'];
      if (ready) {
        system()?.stop(); // desliga a câmera
      } else {
        // Fechou enquanto a câmera abria (fora da página o MindAR nunca fica "pronto"):
        // espera o stream aparecer e desliga direto.
        // shortcut: desiste após 60 s (permissão nunca respondida); basta para o protótipo.
        const t0 = Date.now();
        const id = setInterval(() => {
          const stream = system()?.video?.srcObject as MediaStream | null | undefined;
          stream?.getTracks().forEach((t) => t.stop());
          if (stream || Date.now() - t0 > 60_000) clearInterval(id);
        }, 200);
      }
      s.remove();
    };
  }, [artworks]);

  return <div ref={containerRef} className="ar-container" />;
}
