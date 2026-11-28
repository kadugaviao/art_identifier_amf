import { lazy, Suspense, useEffect, useState } from 'react';
import HomePage from './pages/HomePage';
import ScanOverlay from './features/scan/ScanOverlay';
import { narrator } from './features/narration/narrator';
import { preloadAr } from './features/ar/preload';

// A página da câmera só executa A-Frame/MindAR depois do toque.
const ScanPage = lazy(() => import('./pages/ScanPage'));

export default function App() {
  const [scanning, setScanning] = useState(false);

  // Depois que a tela inicial já apareceu, adianta o download da RA e da página da câmera.
  useEffect(() => {
    preloadAr();
    import('./pages/ScanPage');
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
          <ScanOverlay view={{ kind: 'loading' }} playing={false} onClose={closeCamera} />
        </main>
      }
    >
      <ScanPage onClose={closeCamera} />
    </Suspense>
  );
}
