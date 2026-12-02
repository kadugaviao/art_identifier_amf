// O Toninho 3D em camadas (WebP com fundo transparente): corpo parado embaixo, cabeça (com visor vazio e
// chapéu) por cima e os olhos dentro da cabeça. Mesmo personagem nas duas telas, só muda o tamanho.
// As camadas são HTML, e não SVG, porque só assim o Safari anima transform na GPU; na câmera a thread
// principal está ocupada com o MindAR, e uma animação SVG ali engasga.
// Entrada (paint): o Toninho é "pintado" por pinceladas numa máscara SVG, só depois que as camadas carregaram
// (no celular elas chegam depois da página); a máscara sai no fim e os olhos acendem.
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
// A barra dos ombros (onde os braços pendem) fica a 86,8% da altura nas duas vistas (na de três quartos, a frente
// da barra entre os braços foi repintada: o recorte do render a deixara transparente).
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

// Pinceladas da entrada, na caixa 0..1: [caminho, largura (fração da altura), início, duração] (frações de
// --duration-paint). Ondas alternando o sentido, de cima para baixo, um começando antes de o outro acabar;
// a última é um gesto diagonal largo que fecha as frestas. Cada uma leva fiapos (cerdas) nas bordas.
const STROKES: [number[], number, number, number][] = [
  [[-0.08, 0.1, 0.3, 0.01, 0.7, 0.17, 1.08, 0.06], 0.17, 0, 0.24],
  [[1.08, 0.24, 0.7, 0.16, 0.32, 0.31, -0.08, 0.22], 0.17, 0.08, 0.24],
  [[-0.08, 0.37, 0.35, 0.3, 0.66, 0.45, 1.08, 0.35], 0.18, 0.16, 0.24],
  [[1.08, 0.51, 0.62, 0.44, 0.36, 0.57, -0.08, 0.48], 0.17, 0.24, 0.24],
  [[0.12, 0.64, 0.4, 0.57, 0.62, 0.71, 0.94, 0.63], 0.15, 0.32, 0.22],
  [[-0.08, 0.79, 0.35, 0.72, 0.66, 0.87, 1.08, 0.77], 0.18, 0.4, 0.24],
  [[1.08, 0.93, 0.62, 0.86, 0.36, 0.99, -0.08, 0.94], 0.17, 0.48, 0.24],
  [[0.1, 0.02, 0.34, 0.38, 0.62, 0.62, 0.9, 1.02], 0.3, 0.56, 0.3],
];
const BRISTLES = [-0.62, -0.5, 0.5, 0.62]; // deslocamento das cerdas, em larguras da pincelada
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
  // As pinceladas esperam as camadas: pintar antes mostraria só o fim da pintura (o resto, sobre o vazio).
  const [loaded, setLoaded] = useState(false);
  const [woke, setWoke] = useState(false);
  const bodyRef = useRef<HTMLImageElement>(null);
  const headRef = useRef<HTMLImageElement>(null);
  useBlink(ref, pose !== 'alert');
  useEffect(() => {
    if (!painting) return;
    let alive = true;
    const decoded = [bodyRef.current, headRef.current].map((img) => img?.decode().catch(() => undefined));
    Promise.all(decoded).then(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, [painting]);
  // Rede de segurança: se o navegador não animar a máscara nem avisar o fim (Safari), tira a máscara assim mesmo.
  // A folga cobre a espera da tela inicial pelas fontes (até 1 s), em que a pintura fica parada.
  useEffect(() => {
    if (!painting || !loaded || !ref.current) return;
    const ms = parseFloat(getComputedStyle(ref.current).getPropertyValue('--duration-paint')) || 1800;
    const timer = window.setTimeout(() => finish(), ms + 1500);
    return () => clearTimeout(timer);
  }, [painting, loaded]);
  const finish = () => {
    setPainting(false);
    setWoke(true);
  };

  const classes = [
    'toninho',
    `toninho--${pose}`,
    flip && 'toninho--flip',
    painting && 'toninho--paint',
    painting && loaded && 'toninho--painting',
    woke && 'toninho--wake',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const strokes = STROKES.flatMap(([c, width, at, len], i) => {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = c;
    const sw = width * h;
    // a direção média da pincelada dá a perpendicular onde as cerdas se afastam do centro
    const dx = (x3 - x0) * w;
    const dy = (y3 - y0) * h;
    const n = Math.hypot(dx, dy);
    const [px, py] = [-dy / n, dx / n];
    const path = (o: number) => {
      const [ox, oy] = [px * sw * o, py * sw * o];
      return `M${x0 * w + ox} ${y0 * h + oy}C${x1 * w + ox} ${y1 * h + oy} ${x2 * w + ox} ${y2 * h + oy} ${x3 * w + ox} ${y3 * h + oy}`;
    };
    // cerdas: finas, um pouco atrasadas ou adiantadas e de comprimentos diferentes, como tinta seca na borda
    const bristles = BRISTLES.map((o, j) => ({
      d: path(o),
      width: sw * (0.1 + 0.04 * ((i + j) % 3)),
      at: at + 0.02 * ((i * 3 + j) % 4),
      len: len * (0.8 + 0.1 * ((i + 2 * j) % 4)),
    }));
    return [{ d: path(0), width: sw, at, len }, ...bristles];
  });
  const mask = painting ? `url(#${id})` : undefined;

  return (
    <div ref={ref} className={classes} style={{ aspectRatio: `${w} / ${h}` }} aria-hidden="true">
      {painting && (
        <svg className="toninho__mask" width="0" height="0" focusable="false">
          <mask id={id} maskContentUnits="objectBoundingBox">
            {/* borda de pincel seco: um ruído desloca as bordas das pinceladas (só durante a entrada) */}
            <filter id={`${id}-dry`} x="-10%" y="-10%" width="120%" height="120%" primitiveUnits="userSpaceOnUse">
              <feTurbulence type="fractalNoise" baseFrequency="0.04 0.16" numOctaves={2} seed={7} />
              <feDisplacementMap in="SourceGraphic" scale={w * 0.06} xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <g transform={`scale(${1 / w} ${1 / h})`}>
              <g filter={`url(#${id}-dry)`}>
                {strokes.map((s) => (
                  <path
                    key={s.d}
                    className="toninho__paint"
                    d={s.d}
                    pathLength={1}
                    fill="none"
                    stroke="#fff"
                    strokeWidth={s.width}
                    strokeLinecap="round"
                    style={{ '--at': s.at, '--len': s.len } as CSSProperties}
                  />
                ))}
              </g>
              {/* garante o Toninho inteiro no fim (cobre as frestas); quando termina, a máscara sai */}
              <rect className="toninho__paint-fill" width={w} height={h} fill="#fff" onAnimationEnd={finish} />
            </g>
          </mask>
        </svg>
      )}
      <div className="toninho__figure" style={{ mask, WebkitMask: mask }}>
        <img ref={bodyRef} className="toninho__layer" src={body} alt="" draggable={false} decoding="async" />
        <div className="toninho__head" style={{ transformOrigin: `${pct(pivot[0], w)} ${pct(pivot[1], h)}` }}>
          <img ref={headRef} className="toninho__layer" src={head} alt="" draggable={false} decoding="async" />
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
