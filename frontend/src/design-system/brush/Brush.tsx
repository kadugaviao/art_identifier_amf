// As seis pinceladas base do design system (Toninho) + a moldura da fala.
// Todas em currentColor (cor vem do CSS) e decorativas (aria-hidden).
// As esticáveis usam preserveAspectRatio="none": o desenho se adapta ao tamanho do elemento.
import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;
const deco = { 'aria-hidden': true, focusable: false } as const;

/** mancha — fundo do botão. Corpo cheio com a ponta direita seca, em fiapos. */
export function Mancha(props: P) {
  return (
    <svg viewBox="0 0 240 64" preserveAspectRatio="none" {...deco} {...props}>
      <path
        fill="currentColor"
        d="M14 17C34 6 72 8 112 7c38-1 70 1 92 3l34-4-24 9 26 2-27 6 25 8-26 3 22 11-27 1 18 11-30-5C166 57 112 60 68 58 38 57 15 54 8 44 2 35 5 25 14 17Z"
      />
    </svg>
  );
}

/** traço — divisor, sublinhado e o "parapeito" onde o Toninho se apoia. Afina nas pontas. */
export function Traco(props: P) {
  return (
    <svg viewBox="0 0 400 10" preserveAspectRatio="none" {...deco} {...props}>
      <path
        fill="currentColor"
        d="M2 6C60 3.4 140 2.6 220 2.8 300 3 360 3.9 398 5.1 360 6.5 300 7.5 220 7.7 140 7.9 60 7.5 2 6Zm376-1.6 21-.5-19 1.6Z"
      />
    </svg>
  );
}

/** vírgula — marcador, acento. */
export function Virgula(props: P) {
  return (
    <svg viewBox="0 0 100 50" {...deco} {...props}>
      <path
        fill="currentColor"
        d="M18 22C14 10 28 4 40 8c10-4 20 2 22 10 12 4 26 12 36 24-14-6-26-8-38-10-8 8-24 10-34 4-10-2-14-8-8-14Z"
      />
    </svg>
  );
}

/** seco — marca-texto: fiapos paralelos de tinta seca. */
export function Seco(props: P) {
  return (
    <svg viewBox="0 0 200 24" preserveAspectRatio="none" {...deco} {...props}>
      <g fill="currentColor">
        <path d="M6 6c64-3 114-3 174-1l-2 1.4c-60-1.4-110-1.2-172 1.4Z" />
        <path d="M4 10c56-4 136-4 192-1v1.6c-56-2.6-136-2-192 1.6Z" />
        <path d="M10 14c60-3 120-3 180-1l-2 1.6c-58-1.6-118-1-178 1.6Z" />
        <path d="M2 18c58-2 118-2 168-.5l-2 1.5c-48-1-108-.5-166 1.5Z" />
      </g>
    </svg>
  );
}

/** respingo — acento mínimo. */
export function Respingo(props: P) {
  return (
    <svg viewBox="0 0 70 36" {...deco} {...props}>
      <g fill="currentColor">
        <circle cx="8" cy="20" r="5" />
        <circle cx="26" cy="10" r="2.5" />
        <circle cx="30" cy="27" r="3.5" />
        <circle cx="46" cy="16" r="2" />
        <circle cx="53" cy="29" r="1.6" />
        <circle cx="64" cy="12" r="1.4" />
      </g>
    </svg>
  );
}

/** mancha-fundo — fundo de cartão. */
export function ManchaFundo(props: P) {
  return (
    <svg viewBox="0 0 300 160" preserveAspectRatio="none" {...deco} {...props}>
      <path
        fill="currentColor"
        d="M8 12c62-6 152-4 232-6l50-2-28 12 34 6-28 12 30 14-26 12 22 16-24 16 26 12-30 14 24 16-40 12c-80 6-160 8-236 4C6 120 4 60 8 12Z"
      />
    </svg>
  );
}

/**
 * Moldura da fala do Toninho: placa sólida (visor) com borda irregular em pincelada,
 * nanquim por fora (aparece sobre vídeo claro) e fiapos amarelos (aparecem sobre vídeo escuro).
 * Os traços não escalam com o tamanho (vector-effect) e ficam fora da área do texto (padding).
 * A borda de cima fica no topo (y ≈ 0): a moldura estica com a altura do painel, e uma borda mais baixa
 * abria um vão, que cresce com o painel, entre os ombros do Toninho (apoiados no topo) e a placa.
 */
export function SpeechFrame(props: P) {
  const ns = { vectorEffect: 'non-scaling-stroke' } as const;
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="none" {...deco} {...props}>
      <path
        className="frame__fill"
        d="M10 3C120 0 280 1 392 2c4 78 2 198-2 288-110 4-270 6-382 2C4 200 6 90 10 3Z"
      />
      <g className="frame__ink" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path
          {...ns}
          strokeWidth="3"
          d="M10 3C120 0 280 1 392 2c4 78 2 198-2 288-110 4-270 6-382 2C4 200 6 90 10 3Z"
        />
        <path {...ns} strokeWidth="2" d="M6 8C110 0 260 1 396-2M4 296c116 3 276 1 390-5" />
      </g>
      <g className="frame__accent" fill="none" strokeLinecap="round">
        <path {...ns} strokeWidth="5" d="M16-1C80-6 160-5 232-3" />
        <path {...ns} strokeWidth="2" d="M40 5c60-3 120-3 170-2" />
        <path {...ns} strokeWidth="4" d="M396 176c2 40 0 82-4 118" />
      </g>
    </svg>
  );
}
