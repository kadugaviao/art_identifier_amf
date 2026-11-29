// Prévia das duas telas sem câmera: uma foto faz o papel do vídeo e o rótulo em RA é simulado em HTML.
// /preview.html?screen=home
// /preview.html?screen=scan&view=loading|searching|story|lost|error-<tipo>
//   erros: error-https, error-obras, error-camera-denied, error-camera-busy, error-camera-missing,
//          error-camera-unsupported, error-camera, error-ar
//   &art=0|1|2  &long=1 (história longa)  &narr=playing|paused|ended|blocked|loading|idle
//   &scroll=px  &wall=light|dark
// &freeze=ms congela todas as animações nesse instante (para os quadros da animação).
import { useEffect, useLayoutEffect, useState } from 'react';
import HomePage from '../pages/HomePage';
import type { NarrationStatus } from '../features/narration/narrator';
import { ERRORS, type ErrorKind } from '../features/scan/errors';
import ScanOverlay, { type ScanView, type StoryArtwork } from '../features/scan/ScanOverlay';

// Mesmos textos do seed do banco (backend/src/main/resources/db/migration/V2__seed_artworks.sql).
const ARTWORKS: (StoryArtwork & { img: string })[] = [
  {
    id: 1,
    img: '/preview-bg/00-grande-onda.jpg',
    title: 'A Grande Onda de Kanagawa',
    artist: 'Katsushika Hokusai, c. 1831',
    story:
      'A Grande Onda de Kanagawa é uma xilogravura do artista japonês Katsushika Hokusai, criada por volta de 1831. Ela faz parte da série Trinta e Seis Vistas do Monte Fuji. Repare no monte, pequeno ao fundo, quase engolido pela onda gigante que ameaça três barcos de pescadores. Hokusai tinha cerca de setenta anos quando a fez. Por ser uma gravura, milhares de cópias foram impressas e vendidas a preço baixo no Japão. Quando chegou à Europa, no século dezenove, influenciou artistas como Monet e Van Gogh. Hoje é uma das imagens mais reproduzidas do mundo.',
  },
  {
    id: 2,
    img: '/preview-bg/01-noite-estrelada.jpg',
    title: 'A Noite Estrelada',
    artist: 'Vincent van Gogh, 1889',
    story:
      'A Noite Estrelada foi pintada pelo holandês Vincent van Gogh em junho de 1889, quando ele estava internado num asilo em Saint-Rémy-de-Provence, no sul da França. A paisagem vem da vista da janela do seu quarto, mas a vila e o cipreste foram acrescentados de memória e imaginação. Repare nas pinceladas em espiral, que dão movimento ao céu, e no cipreste escuro, que parece uma chama ligando a terra ao céu. Van Gogh não considerava este quadro um dos seus melhores. Hoje ele está no Museu de Arte Moderna de Nova York.',
  },
  {
    id: 3,
    img: '/preview-bg/02-o-grito.jpg',
    title: 'O Grito',
    artist: 'Edvard Munch, 1893',
    story:
      'O Grito é a obra mais conhecida do norueguês Edvard Munch. Esta versão, pintada em 1893 com óleo, têmpera e pastel sobre papelão, está no Museu Nacional da Noruega, em Oslo. Munch contou que caminhava ao pôr do sol quando o céu ficou vermelho como sangue, e ele sentiu um grito infinito atravessando a natureza. Repare que a figura não está gritando: ela tapa os ouvidos para não ouvir esse grito. As linhas ondulantes do céu e da paisagem parecem vibrar com a mesma angústia. Munch fez várias versões da cena, em pintura e em gravura.',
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
