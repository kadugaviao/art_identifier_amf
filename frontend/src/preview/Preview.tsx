// Prévia das duas telas sem câmera: uma foto faz o papel do vídeo e o rótulo em RA é simulado em HTML.
// /preview.html?screen=home
// /preview.html?screen=scan&view=loading|searching|story|lost|error-<tipo>
//   erros: error-https, error-obras, error-camera-denied, error-camera-busy, error-camera-missing,
//          error-camera-unsupported, error-camera, error-ar
//   &art=0|1  &long=1 (história longa)  &narr=playing|paused|ended|blocked|loading|idle
//   &scroll=px  &wall=light|dark
// &freeze=ms congela todas as animações nesse instante (para os quadros da animação).
import { useEffect, useLayoutEffect, useState } from 'react';
import HomePage from '../pages/HomePage';
import type { NarrationStatus } from '../features/narration/narrator';
import { ERRORS, type ErrorKind } from '../features/scan/errors';
import ScanOverlay, { type ScanView, type StoryArtwork } from '../features/scan/ScanOverlay';

// Mesmos textos do banco (migrations V3__obras_meneghetti.sql e V4__tecnica_da_obra.sql).
const ARTWORKS: (StoryArtwork & { img: string })[] = [
  {
    id: 1,
    img: '/preview-bg/00-fiori.jpg',
    title: 'Fiori',
    artist: 'Antonio Meneghetti, 2009',
    technique: 'Acrílica e esmalte sobre tela',
    story:
      'Este pequeno quadro de flores, um dos estilos que Meneghetti gostava muito de pintar, foi feito em 2009 na Galeria de OntoArte, em São Paulo. Ele riscou primeiro os galhos em preto usando os palitos de madeira com que se mexiam as latas de tinta. Depois fez a base do vaso com uma pincelada larga e densa, para sustentar as flores, e tingiu com verde, de forma gestual, misturando um pouco ao preto. As pétalas lilás nasceram dos palitos mergulhados na tinta, que ele deixava escorrer pela tela. Os toques de branco ao redor parecem brilhos saindo do vaso e deixam a composição mais leve. É um princípio da OntoArte: o máximo de sentido com o mínimo de sinal. Quem olha com atenção encontra entre as flores pequenos rostos alegres, uns virados para a direita, outros para a esquerda. No alto, à direita, aparece em violeta a silhueta da cabecinha de um passarinho que parece nos observar. O violeta é uma cor ligada à realeza, à espiritualidade e à transformação. O quadro ficava no escritório de Meneghetti em São Paulo, ao lado da sua mesa de trabalho: um vaso elegante que comunica a alegria das flores e uma natureza que se renova sem parar.',
  },
  {
    id: 2,
    img: '/preview-bg/01-tetti-di-gubbio.jpg',
    title: 'Tetti di Gubbio',
    artist: 'Antonio Meneghetti, 1965',
    technique: 'Óleo sobre tela',
    story:
      'Antonio Meneghetti fez essa pintura em uma noite de janeiro, logo depois de a neve parar de cair, quando havia um brilho extraordinário no céu. Estava muito frio e a luminosidade da neve dava vida a uma transparência quase turquesa no céu escuro. Poucas janelas estavam ainda abertas, simbolizando o despertar daqueles que, ao invés de dormirem, estavam fazendo coisas inteligentes por si mesmos, tais como estudando, lendo, meditando e assim por diante. Sobre ela, o próprio Meneghetti contou: “Eu sempre gostei desta pintura porque me lembra das minhas longas noites quando eu fazia pesquisa científica e artística; talvez seja uma imagem que explora aquela dos antigos telhados medievais protegidos pela novidade do branco da neve, mas tais telhados têm um aspecto de modéstia escondida que lembra a introspecção para alcançar os grandes mistérios da vida. Assim, em adição à paisagem, havia essa transparência minha, a qual eu ainda gosto muito hoje e tenho ternura, memórias totalmente ternas ainda hoje.”',
  },
];

const LONG_FILLER = [
  '[Texto de exemplo para testar a rolagem. Uma história longa continua aqui, com mais parágrafos curtos, no mesmo tom.]',
  '[Mais um parágrafo de exemplo. O painel não cresce além de 40% da tela: o texto rola por dentro, e a obra continua livre acima.]',
  '[Último parágrafo de exemplo.]',
];


const q = new URLSearchParams(location.search);

function useFreeze() {
  useEffect(() => {
    const at = q.get('freeze');
    if (at === null) return;
    // espera as fontes e um quadro, depois congela tudo no instante pedido
    document.fonts.ready.then(() =>
      requestAnimationFrame(() => {
        document.getAnimations().forEach((a) => {
          a.pause();
          a.currentTime = Number(at);
        });
        document.documentElement.dataset.frozen = 'true';
      }),
    );
  }, []);
}

/** Rótulo em RA simulado: no app é uma faixa plana no A-Frame, presa ao centro da obra. */
function ArLabelMock({ artwork }: { artwork: StoryArtwork }) {
  return (
    <div className="pv-ar" aria-hidden="true">
      <span className="pv-ar__title">{artwork.title}</span>
      <span className="pv-ar__rule" />
      <span className="pv-ar__artist">{artwork.artist}</span>
    </div>
  );
}

function ScanPreview() {
  const art = ARTWORKS[Number(q.get('art') ?? 0)] ?? ARTWORKS[0];
  const long = q.get('long') === '1';
  const artwork: StoryArtwork = long ? { ...art, story: [art.story, ...LONG_FILLER].join('\n\n') } : art;
  const kind = q.get('view') ?? 'story';
  const errorKind = (kind === 'error-obras' ? 'artworks' : kind.replace(/^error-/, '')) as ErrorKind;
  const [reading, setReading] = useState(false);
  const view: ScanView =
    kind === 'loading' || kind === 'searching'
      ? { kind }
      : kind === 'lost' && !reading
        ? { kind: 'lost', artwork }
        : kind.startsWith('error-') && errorKind in ERRORS
          ? { kind: 'error', ...ERRORS[errorKind] }
          : { kind: 'story', artwork };
  // O botão da narração alterna como no app: tocando ↔ pausada; bloqueada/acabou → tocando.
  const [narration, setNarration] = useState((q.get('narr') ?? 'playing') as NarrationStatus);
  const toggle = () => setNarration((n) => (n === 'playing' ? 'paused' : 'playing'));

  useLayoutEffect(() => {
    const scroll = Number(q.get('scroll') ?? 0);
    if (scroll) document.querySelector('.amf-speech__body')?.scrollTo(0, scroll);
  });

  const showVideo = kind !== 'loading' && !kind.startsWith('error');
  return (
    <main className="scan">
      {showVideo && (
        <div className={`pv-scene pv-scene--${q.get('wall') === 'dark' ? 'dark' : 'light'}`} aria-hidden="true">
          <div className="pv-artwork">
            <img src={art.img} alt="" />
            {kind === 'story' && <ArLabelMock artwork={art} />}
          </div>
        </div>
      )}
      <ScanOverlay
        view={view}
        narration={narration}
        onToggleNarration={toggle}
        expanded={reading}
        onExpandedChange={setReading}
        onClose={() => {}}
      />
    </main>
  );
}

export default function Preview() {
  useFreeze();
  if (q.get('screen') === 'home') return <HomePage onOpenCamera={() => {}} />;
  return <ScanPreview />;
}
