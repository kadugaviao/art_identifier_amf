import type { NarrationState } from '../../design-system/components';

// Um único <audio> para o app inteiro: o iOS só libera o elemento que já tocou dentro de um toque.
const audio = new Audio();
audio.preload = 'auto';
let currentUrl: string | null = null;

/** idle: nenhuma narração · blocked: o navegador não deixou tocar sozinho; um toque no botão toca. */
export type NarrationStatus = NarrationState | 'idle';

let status: NarrationStatus = 'idle';
const listeners = new Set<() => void>();
function setStatus(value: NarrationStatus) {
  if (value === status) return;
  status = value;
  listeners.forEach((l) => l());
}

// O estado segue os eventos do <audio>; o silêncio do unlock não conta.
const isCurrent = () => currentUrl !== null && audio.src.endsWith(currentUrl);
audio.addEventListener('playing', () => isCurrent() && setStatus('playing'));
audio.addEventListener('pause', () => isCurrent() && !audio.ended && setStatus('paused'));
audio.addEventListener('ended', () => isCurrent() && setStatus('ended'));

function start(url: string) {
  audio.play().catch((err: DOMException) => {
    // AbortError: outra narração (ou o stop) trocou o áudio no meio; não é falha desta.
    if (url !== currentUrl || err.name === 'AbortError') return;
    console.warn('Narração não tocou sozinha', err);
    setStatus('blocked');
  });
}

export const narrator = {
  /** Chamar de forma síncrona no handler do toque, antes de qualquer await. */
  unlock() {
    const silence = '/audio/silence.mp3';
    audio.src = silence;
    // Só pausa se ainda for o silêncio (uma narração pode ter começado nesse meio-tempo).
    audio.play().then(() => audio.src.endsWith(silence) && audio.pause()).catch(() => {});
  },

  /** Toca a narração; se já é a mesma, não reinicia (mas tenta de novo se tinha sido bloqueada). */
  play(url: string) {
    if (url === currentUrl && status !== 'blocked') return;
    if (url !== currentUrl) {
      currentUrl = url;
      audio.src = url;
    }
    setStatus('loading');
    start(url);
  },

  /** O botão da narração: pausa, retoma, toca a bloqueada ou recomeça a que acabou. */
  toggle() {
    if (!currentUrl || status === 'loading') return;
    if (status === 'playing') return audio.pause();
    if (status === 'ended') audio.currentTime = 0;
    start(currentUrl); // dentro do toque: no iPhone isto destrava a narração bloqueada
  },

  stop() {
    currentUrl = null;
    audio.pause();
    setStatus('idle');
  },

  /** Para useSyncExternalStore. */
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  status() {
    return status;
  },
};
