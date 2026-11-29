// Tudo o que fica por cima da câmera. Só apresentação: a ScanPage decide o estado.
// Mantém as classes .close, .story e .status.
import { useEffect, useRef, useState } from 'react';
import {
  CameraButton,
  IconAlert,
  IconChevronUp,
  IconInfo,
  NarrationControl,
  NarrationIndicator,
  Seco,
  ToninhoSpeech,
  Traco,
} from '../../design-system/components';
import type { NarrationStatus } from '../narration/narrator';

export type StoryArtwork = { id: number; title: string; artist: string; story: string };

export type ScanView =
  | { kind: 'loading' }
  | { kind: 'searching' }
  | { kind: 'story'; artwork: StoryArtwork }
  | { kind: 'lost'; artwork: StoryArtwork }
  | { kind: 'error'; title: string; detail: string };

type Props = {
  view: ScanView;
  /** Estado da narração da obra atual; idle = sem narração (o controle some). */
  narration: NarrationStatus;
  /** Pausa, retoma, toca a bloqueada ou recomeça a que acabou. */
  onToggleNarration?: () => void;
  /** Reabre a história com a obra fora do quadro. */
  onReadStory?: () => void;
  onClose: () => void;
};

function paragraphs(text: string) {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

/** Recado curto do Toninho dentro da região live (.status). */
function Note({ view }: { view: ScanView }) {
  switch (view.kind) {
    case 'loading':
      return (
        <ToninhoSpeech size="compact" pose="searching">
          <p className="amf-msg text-caption">Carregando…</p>
        </ToninhoSpeech>
      );
    case 'searching':
      return (
        <ToninhoSpeech size="compact" pose="searching">
          <p className="amf-msg text-caption">Aponte a câmera para uma obra.</p>
        </ToninhoSpeech>
      );
    case 'error':
      return (
        <ToninhoSpeech size="compact" pose="alert">
          <p className="amf-msg text-caption">
            <span className="amf-msg__icon">
              <IconAlert />
            </span>
            <span className="amf-msg__text">
              <strong className="amf-msg__title">
                <Seco className="amf-msg__mark" />
                {view.title}
              </strong>{' '}
              <span className="amf-msg__detail">{view.detail}</span>
            </span>
          </p>
        </ToninhoSpeech>
      );
    // A história e a obra fora do quadro têm painel próprio (com botões); aqui só o anúncio para leitor de tela.
    case 'story':
      return (
        <span className="sr-only">
          Obra reconhecida: {view.artwork.title}, de {view.artwork.artist}.
        </span>
      );
    case 'lost':
      return <span className="sr-only">A obra saiu do quadro. A história continua disponível.</span>;
  }
}

export default function ScanOverlay({ view, narration, onToggleNarration, onReadStory, onClose }: Props) {
  const playing = narration === 'playing';
  const control = narration !== 'idle' && <NarrationControl state={narration} onToggle={onToggleNarration} />;

  // Depois de "Ler a história" o botão some: o foco vai para o texto, e não se perde.
  const focusStory = useRef(false);
  // História aberta até quase a tela toda (cobre a obra por escolha de quem quer ler). Vale só para a obra
  // em que foi aberta: outra obra reconhecida volta ao painel baixo.
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const storyBody = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (view.kind !== 'story' || !focusStory.current) return;
    focusStory.current = false;
    storyBody.current?.focus();
  }, [view]);

  return (
    <>
      <CameraButton className="close" onClick={onClose} />

      <div className="status" role="status" aria-live="polite" aria-atomic="true">
        <Note view={view} />
      </div>

      {view.kind === 'story' && (
        // key: outra obra reconhecida → o painel é repintado com a nova história.
        <ToninhoSpeech
          key={view.artwork.id}
          as="section"
          className={expandedId === view.artwork.id ? 'story story--expanded' : 'story'}
          pose={playing ? 'speaking' : 'idle'}
          aria-labelledby="story-title"
        >
          <CameraButton
            className="story__expand"
            position="static"
            showLabel={false}
            icon={<IconChevronUp />}
            label={expandedId === view.artwork.id ? 'Recolher a história' : 'Abrir a história inteira'}
            aria-expanded={expandedId === view.artwork.id}
            onClick={() => setExpandedId(expandedId === view.artwork.id ? null : view.artwork.id)}
          />
          <p className="amf-speech__eyebrow text-eyebrow">Obra reconhecida</p>
          <h2 id="story-title" className="amf-speech__title text-title">
            {view.artwork.title}
          </h2>
          <Traco className="amf-speech__underline" />
          <p className="amf-speech__artist text-caption">{view.artwork.artist}</p>
          {control && (
            <div className="amf-speech__meta">
              {control}
              {/* só as barras ao lado do botão (o texto quebraria a linha e roubaria altura da história) */}
              {playing && (
                <NarrationIndicator>
                  <span className="sr-only">O Toninho está contando a história</span>
                </NarrationIndicator>
              )}
            </div>
          )}
          <div ref={storyBody} className="amf-speech__body text-body" tabIndex={0} aria-label="História da obra">
            {paragraphs(view.artwork.story).map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </ToninhoSpeech>
      )}

      {view.kind === 'lost' && (
        // A obra saiu do quadro: o texto longo recolhe, mas título, artista e a narração continuam à mão.
        <ToninhoSpeech
          key={view.artwork.id}
          as="section"
          size="compact"
          className="lost"
          pose={playing ? 'speaking' : 'idle'}
          aria-labelledby="lost-title"
        >
          {playing ? (
            <NarrationIndicator>Ainda contando sobre</NarrationIndicator>
          ) : (
            <p className="amf-speech__eyebrow text-eyebrow">Obra fora do quadro</p>
          )}
          <h2 id="lost-title" className="amf-speech__title text-title-sm">
            {view.artwork.title}
          </h2>
          <p className="amf-speech__artist text-caption">{view.artwork.artist}</p>
          <div className="amf-speech__meta">
            {control}
            <button
              type="button"
              className="amf-narr amf-narr--sheet text-label"
              onClick={() => {
                focusStory.current = true;
                setExpandedId(view.artwork.id); // quem pediu para ler recebe o texto inteiro
                onReadStory?.();
              }}
            >
              <IconInfo />
              <span>Ler a história</span>
            </button>
          </div>
        </ToninhoSpeech>
      )}
    </>
  );
}
