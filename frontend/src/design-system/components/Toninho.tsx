// O Toninho 3D em camadas (WebP com fundo transparente): corpo parado embaixo, cabeça (com visor vazio e
// chapéu) por cima e os olhos dentro da cabeça. Mesmo personagem nas duas telas, só muda o tamanho.
// As camadas são HTML, e não SVG, porque só assim o Safari anima transform na GPU; na câmera a thread
// principal está ocupada com o MindAR, e uma animação SVG ali engasga.
// Entrada (paint): o Toninho é "pintado" por pinceladas largas numa máscara SVG; a máscara sai no fim.
// Poses: idle respira e pisca, searching olha de um lado ao outro, speaking acena olhando para a fala,
// alert inclina a cabeça com os olhos menores. O movimento fica todo no components.css.
import { useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from 'react';
import frenteCabeca from '../assets/toninho-frente-cabeca-575.webp';
import frenteCorpo from '../assets/toninho-frente-corpo-575.webp';
import tresQuartosCabeca from '../assets/toninho-tres-quartos-cabeca-280.webp';
import tresQuartosCorpo from '../assets/toninho-tres-quartos-corpo-280.webp';

export type ToninhoPose = 'idle' | 'searching' | 'speaking' | 'alert';

type Eye = { cx: number; cy: number; w: number; h: number; rot: number };

// Coordenadas em px dos renders de origem (telas/toninho-camadas/olhos.json); viram % da caixa.
// pivot = topo do pescoço, onde a cabeça gira. rot em graus, horário.
// A barra dos ombros (onde os braços pendem) fica a 86,8% da altura nas duas vistas.
const VIEWS: Record<'frente' | 'tres-quartos', { head: string; body: string; w: number; h: number; pivot: [number, number]; eyes: Eye[] }> = {
  frente: {
    head: frenteCabeca,
    body: frenteCorpo,
    w: 575,
    h: 764,
    pivot: [273.5, 522],
    eyes: [
      { cx: 170.3, cy: 298.1, w: 51, h: 80, rot: 2.7 },
      { cx: 345.7, cy: 292.1, w: 51, h: 80, rot: 1.2 },
    ],
  },
  'tres-quartos': {
    head: tresQuartosCabeca,
    body: tresQuartosCorpo,
    w: 607,
    h: 768,
    pivot: [349.5, 525],
    eyes: [
      { cx: 161.7, cy: 292.7, w: 41.8, h: 83.5, rot: 20.4 },
      { cx: 316.8, cy: 286.4, w: 43.9, h: 85.1, rot: 20.7 },
    ],
  },
};

type Props = {
  pose?: ToninhoPose;
  /** frente (tela inicial) · tres-quartos (câmera) */
  view?: keyof typeof VIEWS;
  /** Espelha (na câmera ele olha para a fala, à direita). */
  flip?: boolean;
  /** Pinta o Toninho ao aparecer (some com prefers-reduced-motion). */
  paint?: boolean;
  className?: string;
};

const ROWS = 6;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/** Baixa as camadas de uma vista antes de ela aparecer (a da câmera, enquanto o visitante está na tela inicial). */
export function preloadToninho(view: keyof typeof VIEWS) {
  for (const src of [VIEWS[view].head, VIEWS[view].body]) new Image().src = src;
}

/** Pisca em intervalos sorteados de 4 a 7 s; às vezes duas vezes seguidas. Só alterna uma classe. */
function useBlink(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || reducedMotion()) return;
    const blinkMs = parseFloat(getComputedStyle(el).getPropertyValue('--duration-blink')) || 180;
    let timer = 0;
    let double = false;
    const schedule = (ms: number) => {
      timer = window.setTimeout(() => {
        el.classList.add('toninho--blink'); // fecha em meio piscar, abre no outro meio
        timer = window.setTimeout(() => {
          el.classList.remove('toninho--blink');
          double = !double && Math.random() < 0.2;
          schedule(double ? blinkMs * 2 : 4000 + Math.random() * 3000);
        }, blinkMs / 2);
      }, ms);
    };
    schedule(2000 + Math.random() * 3000);
    return () => {
      clearTimeout(timer);
      el.classList.remove('toninho--blink');
    };
  }, [ref, enabled]);
}

export function Toninho({ pose = 'idle', view = 'frente', flip = false, paint = false, className }: Props) {
  const id = `t${useId().replace(/:/g, '')}`;
  const ref = useRef<HTMLDivElement>(null);
  const { head, body, w, h, pivot, eyes } = VIEWS[view];
  // A máscara só existe durante a entrada; depois sai, para nada além de transform ser animado.
  const [painting, setPainting] = useState(() => paint && !reducedMotion());
  useBlink(ref, pose !== 'alert');
  // Rede de segurança: se o navegador não animar a máscara nem avisar o fim (Safari), tira a máscara assim mesmo.
  useEffect(() => {
    if (!painting || !ref.current) return;
    const ms = parseFloat(getComputedStyle(ref.current).getPropertyValue('--duration-paint')) || 1600;
    const timer = window.setTimeout(() => setPainting(false), ms + 400);
    return () => clearTimeout(timer);
  }, [painting]);

  const classes = ['toninho', `toninho--${pose}`, flip && 'toninho--flip', painting && 'toninho--paint', className]
    .filter(Boolean)
    .join(' ');

  // Seis pinceladas largas, alternando o sentido, levemente tortas: cada uma revela uma faixa do Toninho.
  const band = h / ROWS;
  const strokes = Array.from({ length: ROWS }, (_, i) => {
    const y = band * (i + 0.5);
    const [x0, x1] = i % 2 ? [w * 1.05, -w * 0.05] : [-w * 0.05, w * 1.05];
    return `M${x0} ${y + band * 0.18}C${w * 0.35} ${y - band * 0.25} ${w * 0.65} ${y + band * 0.25} ${x1} ${y - band * 0.12}`;
  });
  const mask = painting ? `url(#${id})` : undefined;

  return (
    <div ref={ref} className={classes} style={{ aspectRatio: `${w} / ${h}` }} aria-hidden="true">
      {painting && (
        <svg className="toninho__mask" width="0" height="0" focusable="false">
          <mask id={id} maskContentUnits="objectBoundingBox">
            <g transform={`scale(${1 / w} ${1 / h})`}>
              {strokes.map((d, i) => (
                <path
                  key={d}
                  className="toninho__paint"
                  d={d}
                  pathLength={1}
                  fill="none"
                  stroke="#fff"
                  strokeWidth={band * 1.5}
                  strokeLinecap="round"
                  style={{ '--at': i * 0.13, '--len': 0.2 } as CSSProperties}
                />
              ))}
              {/* garante o Toninho inteiro no fim (cobre as frestas); quando termina, a máscara sai */}
              <rect className="toninho__paint-fill" width={w} height={h} fill="#fff" onAnimationEnd={() => setPainting(false)} />
            </g>
          </mask>
        </svg>
      )}
      <div className="toninho__figure" style={{ mask, WebkitMask: mask }}>
        <img className="toninho__layer" src={body} alt="" draggable={false} decoding="async" />
        <div className="toninho__head" style={{ transformOrigin: `${pct(pivot[0], w)} ${pct(pivot[1], h)}` }}>
          <img className="toninho__layer" src={head} alt="" draggable={false} decoding="async" />
          <div className="toninho__eyes">
            {eyes.map((e) => (
              <span
                key={e.cx}
                className="toninho__eye-box"
                style={{
                  left: pct(e.cx - e.w / 2, w),
                  top: pct(e.cy - e.h / 2, h),
                  width: pct(e.w, w),
                  height: pct(e.h, h),
                  rotate: `${e.rot}deg`,
                }}
              >
                <span className="toninho__eye" />
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
