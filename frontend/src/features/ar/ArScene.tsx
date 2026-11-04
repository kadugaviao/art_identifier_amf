import { useEffect, useRef } from 'react';
import type { Artwork } from '../artworks/artworks';
import { loadArScripts } from './loadArScripts';

type Props = {
  artworks: Artwork[];
  onFound: (targetIndex: number) => void;
  onError: (message: string) => void;
};

type MindarSystem = { start(): void; stop(): void; video?: HTMLVideoElement };
type SceneEl = HTMLElement & { systems?: Record<string, MindarSystem | undefined> };

function el(tag: string, attrs: Record<string, string>, children: HTMLElement[] = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...children);
  return e;
}

// Monta a cena com DOM puro: o React só é dono do <div> container, nunca dos elementos A-Frame.
function buildScene(artworks: Artwork[], targetsSrc: string, onFound: (i: number) => void): SceneEl {
  const targets = artworks.map((a) => {
    const target = el('a-entity', { 'mindar-image-target': `targetIndex: ${a.targetIndex}` }, [
      // Na obra só título e artista; a história vai no painel fixo da ScanPage (legível a qualquer distância).
      el('a-plane', { color: '#000', opacity: '0.75', width: '1', height: '0.25', position: '0 0 0.01' }),
      el('a-troika-text', {
        value: `${a.title}\n${a.artist}`,
        font: '/fonts/roboto.woff',
        'font-size': '0.07',
        align: 'center',
        'max-width': '0.9',
        color: '#fff',
        position: '0 0 0.02',
      }),
    ]);
    target.addEventListener('targetFound', () => onFound(a.targetIndex));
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

export default function ArScene({ artworks, onFound, onError }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onFound, onError });
  callbacks.current = { onFound, onError };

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
        scene = buildScene(artworks, targetsSrc, (i) => callbacks.current.onFound(i));
        scene.addEventListener('arReady', () => {
          ready = true;
          restartIfRotated(); // girou enquanto ainda iniciava
        });
        scene.addEventListener('arError', () => callbacks.current.onError('Não foi possível abrir a câmera.'));
        containerRef.current.appendChild(scene);
      })
      .catch(() => callbacks.current.onError('Não foi possível carregar a realidade aumentada.'));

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
