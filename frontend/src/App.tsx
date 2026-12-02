import { lazy, Suspense, useEffect, useState } from 'react';
import HomePage from './pages/HomePage';
import ScanOverlay from './features/scan/ScanOverlay';
import { narrator } from './features/narration/narrator';
import { preloadAr } from './features/ar/preload';
import { preloadToninho } from './design-system/components';

// A página da câmera só executa A-Frame/MindAR depois do toque.
const ScanPage = lazy(() => import('./pages/ScanPage'));

export default function App() {
  const [scanning, setScanning] = useState(false);

  // Depois que a tela inicial já apareceu, adianta o download da RA, do Toninho da câmera e da página da câmera.
  useEffect(() => {
    preloadAr();
    preloadToninho('tres-quartos');
    import('./pages/ScanPage');
    // Com a tela inicial já parada (fontes até 1 s + pintura ~2,5 s), executa A-Frame/MindAR: ~1 s de CPU num celular
    // médio que antes só rodava depois do toque, com o "Carregando…" na tela. Tocou antes: a câmera espera
    // a mesma carga (loadArScripts roda uma vez só).
    const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 0)); // Safari não tem
    const timer = setTimeout(
      () => idle(() => import('./features/ar/loadArScripts').then((m) => m.loadArScripts()).catch(() => {})),
      3500,
    );
    return () => clearTimeout(timer);
  }, []);

  function openCamera() {
    narrator.unlock(); // precisa ser síncrono, dentro do toque, por causa do iOS
    setScanning(true);
  }

  function closeCamera() {
    narrator.stop();
    setScanning(false);
  }

  if (!scanning) return <HomePage onOpenCamera={openCamera} />;
  return (
    <Suspense
      fallback={
        <main className="scan">
          <ScanOverlay view={{ kind: 'loading' }} narration="idle" onClose={closeCamera} />
        </main>
      }
    >
      <ScanPage onClose={closeCamera} />
    </Suspense>
  );
}
