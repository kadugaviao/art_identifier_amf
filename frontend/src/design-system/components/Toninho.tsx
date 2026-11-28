// O Toninho 3D: o render recortado (WebP com fundo transparente), o mesmo nas duas telas, só muda o tamanho.
// Entrada: o render é "pintado" por pinceladas largas numa máscara SVG (stroke-dashoffset em CSS), de cima para baixo.
// Poses (movem o corpo todo, porque é uma imagem): idle respira, speaking acena, searching olha em volta, alert inclina.
import { useId, type CSSProperties } from 'react';
import frente from '../assets/toninho-frente-560.webp';
import tresQuartos from '../assets/toninho-tres-quartos-280.webp';

export type ToninhoPose = 'idle' | 'searching' | 'speaking' | 'alert';

// w×h = tamanho do arquivo; a barra dos ombros (onde os braços pendem) fica a 86,8% da altura nos dois.
const VIEWS = {
  frente: { src: frente, w: 560, h: 744 },
  'tres-quartos': { src: tresQuartos, w: 280, h: 354 },
} as const;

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
  const { src, w, h } = VIEWS[view];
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
        <g className="toninho__figure">
          <image href={src} width={w} height={h} mask={paint ? `url(#${id})` : undefined} />
        </g>
      </g>
    </svg>
  );
}
