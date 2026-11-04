import { useEffect, useState } from 'react';
import ArScene from '../features/ar/ArScene';
import { fetchArtworks, type Artwork } from '../features/artworks/artworks';
import { narrator } from '../features/narration/narrator';

type Props = { onClose: () => void };

export default function ScanPage({ onClose }: Props) {
  const [artworks, setArtworks] = useState<Artwork[] | null>(null);
  const [current, setCurrent] = useState<Artwork | null>(null);
  const [error, setError] = useState<string | null>(
    window.isSecureContext ? null : 'A câmera só funciona em endereço https://.',
  );

  useEffect(() => {
    fetchArtworks()
      .then(setArtworks)
      .catch(() => setError('Não foi possível carregar as obras.'));
  }, []);

  function handleFound(targetIndex: number) {
    const artwork = artworks?.find((a) => a.targetIndex === targetIndex);
    if (!artwork) return;
    setCurrent(artwork); // continua na tela se a obra sair do quadro, como a narração
    if (artwork.audioUrl) narrator.play(artwork.audioUrl);
  }

  return (
    <main className="scan">
      {artworks && !error && <ArScene artworks={artworks} onFound={handleFound} onError={setError} />}
      {error && <p className="status">{error}</p>}
      <button className="close" onClick={onClose}>
        Fechar câmera
      </button>
      {current && (
        <section className="story" aria-live="polite">
          <h2>{current.title}</h2>
          <p className="artist">{current.artist}</p>
          <p>{current.story}</p>
        </section>
      )}
    </main>
  );
}
