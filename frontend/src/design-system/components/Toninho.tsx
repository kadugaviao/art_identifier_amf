// O Toninho 3D em camadas (WebP com fundo transparente): corpo parado embaixo, cabeça (com visor vazio e
// chapéu) por cima, e os olhos em SVG dentro da cabeça. Mesmo personagem nas duas telas, só muda o tamanho.
// Entrada: o Toninho é "pintado" por pinceladas largas numa máscara SVG (stroke-dashoffset em CSS), de cima para baixo.
// Poses (por enquanto movem o Toninho inteiro): idle respira, speaking acena, searching olha em volta, alert inclina.
import { useId, type CSSProperties } from 'react';
import frenteCabeca from '../assets/toninho-frente-cabeca-560.webp';
import frenteCorpo from '../assets/toninho-frente-corpo-560.webp';
import tresQuartosCabeca from '../assets/toninho-tres-quartos-cabeca-280.webp';
import tresQuartosCorpo from '../assets/toninho-tres-quartos-corpo-280.webp';

export type ToninhoPose = 'idle' | 'searching' | 'speaking' | 'alert';

type Eye = { cx: number; cy: number; w: number; h: number; rot: number };

// Coordenadas no tamanho dos renders de origem (telas/toninho-camadas/olhos.json); os WebP são menores
// e só preenchem a mesma caixa. pivot = topo do pescoço, onde a cabeça gira. rot em graus, horário.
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

export function Toninho({ pose = 'idle', view = 'frente', flip = false, paint = false, className }: Props) {
  const id = `t${useId().replace(/:/g, '')}`;
  const { head, body, w, h, pivot, eyes } = VIEWS[view];
  const classes = ['toninho', `toninho--${pose}`, paint && 'toninho--paint', className].filter(Boolean).join(' ');

  // Seis pinceladas largas, alternando o sentido, levemente tortas: cada uma revela uma faixa do render.
  const band = h / ROWS;
  const strokes = Array.from({ length: ROWS }, (_, i) => {
    const y = band * (i + 0.5);
    const [x0, x1] = i % 2 ? [w * 1.05, -w * 0.05] : [-w * 0.05, w * 1.05];
    return `M${x0} ${y + band * 0.18}C${w * 0.35} ${y - band * 0.25} ${w * 0.65} ${y + band * 0.25} ${x1} ${y - band * 0.12}`;
  });

  return (
    <svg className={classes} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
      {paint && (
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width={w} height={h}>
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
          {/* garante a imagem inteira no fim (cobre as frestas entre pinceladas) */}
          <rect className="toninho__paint-fill" width={w} height={h} fill="#fff" />
        </mask>
      )}
      <g transform={flip ? `translate(${w} 0) scale(-1 1)` : undefined}>
        <g className="toninho__figure" mask={paint ? `url(#${id})` : undefined}>
          <image className="toninho__body" href={body} width={w} height={h} />
          <g className="toninho__head" style={{ transformOrigin: `${pivot[0]}px ${pivot[1]}px` }}>
            <image href={head} width={w} height={h} />
            <g className="toninho__eyes">
              {eyes.map((e) => (
                <rect
                  key={e.cx}
                  className="toninho__eye"
                  x={e.cx - e.w / 2}
                  y={e.cy - e.h / 2}
                  width={e.w}
                  height={e.h}
                  rx={e.w / 2}
                  transform={`rotate(${e.rot} ${e.cx} ${e.cy})`}
                />
              ))}
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
