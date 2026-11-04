type Props = { onOpenCamera: () => void };

export default function HomePage({ onOpenCamera }: Props) {
  return (
    <main className="home">
      <h1>Museu AMF</h1>
      <p>Aponte a câmera para uma obra para ouvir a história dela.</p>
      <button onClick={onOpenCamera}>Abrir câmera</button>
    </main>
  );
}
