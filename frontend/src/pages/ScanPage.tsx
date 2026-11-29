import { useEffect, useState, useSyncExternalStore } from 'react';
import ArScene from '../features/ar/ArScene';
import { fetchArtworks, type Artwork } from '../features/artworks/artworks';
import { narrator } from '../features/narration/narrator';
import { ERRORS, type ErrorKind } from '../features/scan/errors';
import ScanOverlay, { type ScanView } from '../features/scan/ScanOverlay';

type Props = { onClose: () => void };

export default function ScanPage({ onClose }: Props) {
  const [artworks, setArtworks] = useState<Artwork[] | null>(null);
  const [error, setError] = useState<ErrorKind | null>(window.isSecureContext ? null : 'https');
  const [ready, setReady] = useState(false);
  const [current, setCurrent] = useState<Artwork | null>(null);
  const [visible, setVisible] = useState(false);
  // História aberta (botão de abrir ou "Ler a história"): fica aberta mesmo com a obra fora do quadro,
  // porque quem está lendo costuma baixar o celular. Fecha ao recolher ou ao reconhecer outra obra.
  const [reading, setReading] = useState(false);
  const narration = useSyncExternalStore(narrator.subscribe, narrator.status);

  useEffect(() => {
    fetchArtworks()
      .then(setArtworks)
      .catch(() => setError('artworks'));
  }, []);

  function handleFound(targetIndex: number) {
    const artwork = artworks?.find((a) => a.targetIndex === targetIndex);
    if (!artwork) return;
    if (artwork.id !== current?.id) setReading(false);
    setCurrent(artwork);
    setVisible(true);
    // Obra sem áudio gerado: para a narração da anterior, para não contar uma história com o texto de outra.
    if (artwork.audioUrl) narrator.play(artwork.audioUrl);
    else narrator.stop();
  }

  function handleLost(targetIndex: number) {
    // O texto recolhe; a narração continua (o Toninho fica compacto, ainda falando).
    if (current?.targetIndex === targetIndex) setVisible(false);
  }

  const view: ScanView = error
    ? { kind: 'error', ...ERRORS[error] }
    : current && (visible || reading)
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
      <ScanOverlay
        view={view}
        narration={narration}
        onToggleNarration={narrator.toggle}
        expanded={reading}
        onExpandedChange={setReading}
        onClose={onClose}
      />
    </main>
  );
}
