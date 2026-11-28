// Tudo o que fica por cima da câmera. Só apresentação: a ScanPage decide o estado.
// Mantém as classes .close, .story e .status.
import {
  CameraButton,
  IconAlert,
  NarrationControl,
  NarrationIndicator,
  Seco,
  ToninhoSpeech,
  Traco,
  type NarrationState,
} from '../../design-system/components';

export type StoryArtwork = { id: number; title: string; artist: string; story: string };

export type ScanView =
  | { kind: 'loading' }
  | { kind: 'searching' }
  | { kind: 'story'; artwork: StoryArtwork }
  | { kind: 'lost'; artwork: StoryArtwork }
  | { kind: 'error'; title: string; detail: string };

type Props = {
  view: ScanView;
  /** A narração está tocando agora. */
  playing: boolean;
  onClose: () => void;
  /** FUNCIONALIDADE NOVA (variação): um só botão que pausa, retoma e, no fim, "Ouvir de novo". */
  controls?: { state: NarrationState; onToggle: () => void };
};

function paragraphs(text: string) {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

/** Recado curto do Toninho dentro da região live (.status). */
function Note({ view, playing }: { view: ScanView; playing: boolean }) {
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
    case 'lost':
      // A obra saiu do quadro: o texto some, a narração continua.
      return playing ? (
        <ToninhoSpeech size="compact" pose="speaking">
          <NarrationIndicator>
            Ainda contando sobre <strong>{view.artwork.title}</strong>
          </NarrationIndicator>
        </ToninhoSpeech>
      ) : (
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
    case 'story':
      // A história tem seu próprio painel; aqui só o anúncio para leitor de tela.
      return (
        <span className="sr-only">
          Obra reconhecida: {view.artwork.title}, de {view.artwork.artist}.
        </span>
      );
  }
}

export default function ScanOverlay({ view, playing, onClose, controls }: Props) {
  return (
    <>
      <CameraButton className="close" onClick={onClose} />

      <div className="status" role="status" aria-live="polite" aria-atomic="true">
        <Note view={view} playing={playing} />
      </div>

      {view.kind === 'story' && (
        // key: outra obra reconhecida → o painel é repintado com a nova história.
        <ToninhoSpeech
          key={view.artwork.id}
          as="section"
          className="story"
          pose={playing ? 'speaking' : 'idle'}
          aria-labelledby="story-title"
        >
          <p className="amf-speech__eyebrow text-eyebrow">Obra reconhecida</p>
          <h2 id="story-title" className="amf-speech__title text-title">
            {view.artwork.title}
          </h2>
          <Traco className="amf-speech__underline" />
          <p className="amf-speech__artist text-caption">{view.artwork.artist}</p>
          {controls ? (
            <div className="amf-speech__meta">
              <NarrationControl state={controls.state} onToggle={controls.onToggle} />
            </div>
          ) : (
            playing && (
              <div className="amf-speech__meta">
                <NarrationIndicator>O Toninho está contando a história</NarrationIndicator>
              </div>
            )
          )}
          <div className="amf-speech__body text-body" tabIndex={0} aria-label="História da obra">
            {paragraphs(view.artwork.story).map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </ToninhoSpeech>
      )}
    </>
  );
}
