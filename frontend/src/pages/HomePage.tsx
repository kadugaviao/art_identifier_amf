import { BrushButton, Toninho, Traco } from '../design-system/components';

type Props = { onOpenCamera: () => void };

export default function HomePage({ onOpenCamera }: Props) {
  return (
    <main className="home">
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
