import { useEffect, useState, useSyncExternalStore } from 'react';
import ArScene from '../features/ar/ArScene';
import { fetchArtworks, type Artwork } from '../features/artworks/artworks';
import { narrator } from '../features/narration/narrator';
import ScanOverlay, { type ScanView } from '../features/scan/ScanOverlay';

type Props = { onClose: () => void };

// O que o Toninho diz em cada erro: o que aconteceu + o que fazer, sem termo técnico.
const ERRORS = {
  https: { title: 'A câmera não abriu.', detail: 'Escaneie o QR code de novo para abrir o link certo.' },
  artworks: { title: 'Não consegui carregar as obras.', detail: 'Confira a internet, feche a câmera e tente de novo.' },
  camera: { title: 'A câmera não abriu.', detail: 'Permita o acesso à câmera no navegador, feche e tente de novo.' },
  ar: { title: 'Não consegui preparar a câmera.', detail: 'Confira a internet, feche a câmera e tente de novo.' },
} as const;
type ErrorKind = keyof typeof ERRORS;

export default function ScanPage({ onClose }: Props) {
  const [artworks, setArtworks] = useState<Artwork[] | null>(null);
  const [error, setError] = useState<ErrorKind | null>(window.isSecureContext ? null : 'https');
  const [ready, setReady] = useState(false);
  const [current, setCurrent] = useState<Artwork | null>(null);
  const [visible, setVisible] = useState(false);
  const playing = useSyncExternalStore(narrator.subscribe, narrator.isPlaying);

  useEffect(() => {
    fetchArtworks()
      .then(setArtworks)
      .catch(() => setError('artworks'));
  }, []);

  function handleFound(targetIndex: number) {
    const artwork = artworks?.find((a) => a.targetIndex === targetIndex);
    if (!artwork) return;
    setCurrent(artwork);
    setVisible(true);
    if (artwork.audioUrl) narrator.play(artwork.audioUrl);
  }

  function handleLost(targetIndex: number) {
    // O texto some; a narração continua (o Toninho fica compacto, ainda falando).
    if (current?.targetIndex === targetIndex) setVisible(false);
  }

  const view: ScanView = error
    ? { kind: 'error', ...ERRORS[error] }
    : current && visible
      ? { kind: 'story', artwork: current }
      : current
        ? { kind: 'lost', artwork: current }
        : ready
          ? { kind: 'searching' }
          : { kind: 'loading' };

  return (
    <main className="scan">
      {artworks && !error && (
        <ArScene
          artworks={artworks}
          onReady={() => setReady(true)}
          onFound={handleFound}
          onLost={handleLost}
          onError={(kind) => setError(kind)}
        />
      )}
      <ScanOverlay view={view} playing={playing} onClose={onClose} />
    </main>
  );
}
