import { useEffect, useState } from 'react';
import { BrushButton, Toninho, Traco } from '../design-system/components';

type Props = { onOpenCamera: () => void };

// A entrada espera as fontes (até 1 s): com a fonte reserva o texto quebra em outra altura, e o traço e o
// título pulariam no meio da animação quando a fonte chegasse.
const FONTS = ['700 1em "Fraunces Variable"', '400 1em "Source Sans 3"', '600 1em "Source Sans 3"'];

export default function HomePage({ onOpenCamera }: Props) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    const go = () => alive && setReady(true);
    Promise.all(FONTS.map((f) => document.fonts.load(f))).then(go, go);
    const timer = window.setTimeout(go, 1000);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);

  return (
    <main className={ready ? 'home home--ready' : 'home'}>
      {/* O Toninho se apoia num traço de nanquim, como num parapeito; o botão não espera a pintura. */}
      <div className="home__stage">
        <Traco className="home__ledge" />
        <div className="home__toninho">
          <Toninho paint pose="idle" />
        </div>
      </div>
      <div className="home__text">
        <h1 className="home__title text-display">Museu AMF</h1>
        <p className="home__lead text-lead">O Toninho conta a história de cada obra.</p>
        <BrushButton className="home__start" onClick={onOpenCamera}>
          Começar visita
        </BrushButton>
        <p className="home__note text-caption">O site vai pedir acesso à câmera.</p>
      </div>
    </main>
  );
}
