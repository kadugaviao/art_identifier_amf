// Um único <audio> para o app inteiro: o iOS só libera o elemento que já tocou dentro de um toque.
const audio = new Audio();
audio.preload = 'auto';
let currentUrl: string | null = null;

// Avisa a interface quando a narração começa ou para (o silêncio do unlock não conta).
let playing = false;
const listeners = new Set<() => void>();
function setPlaying(value: boolean) {
  if (value === playing) return;
  playing = value;
  listeners.forEach((l) => l());
}
audio.addEventListener('playing', () => setPlaying(currentUrl !== null && audio.src.endsWith(currentUrl)));
audio.addEventListener('pause', () => setPlaying(false));
audio.addEventListener('ended', () => setPlaying(false));

export const narrator = {
  /** Chamar de forma síncrona no handler do toque, antes de qualquer await. */
  unlock() {
    const silence = '/audio/silence.mp3';
    audio.src = silence;
    // Só pausa se ainda for o silêncio (uma narração pode ter começado nesse meio-tempo).
    audio.play().then(() => audio.src.endsWith(silence) && audio.pause()).catch(() => {});
  },

  /** Toca a narração; se já é a mesma, não reinicia. */
  play(url: string) {
    if (url === currentUrl) return;
    currentUrl = url;
    audio.src = url;
    audio.play().catch((err) => console.warn('Falha ao tocar narração', err));
  },

  stop() {
    audio.pause();
    currentUrl = null;
  },

  /** Para useSyncExternalStore. */
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  isPlaying() {
    return playing;
  },
};
