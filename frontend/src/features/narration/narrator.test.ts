// O narrator com um <audio> falso: testa a lógica de estado sem navegador (o e2e cobre o áudio de verdade).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

class FakeAudio extends EventTarget {
  static blocked = false; // como o iPhone: play() fora de um toque é recusado
  static plays = 0;
  src = '';
  preload = '';
  paused = true;
  ended = false;
  currentTime = 0;
  play() {
    FakeAudio.plays++;
    if (FakeAudio.blocked) return Promise.reject(new DOMException('bloqueado', 'NotAllowedError'));
    this.paused = false;
    queueMicrotask(() => this.dispatchEvent(new Event('playing')));
    return Promise.resolve();
  }
  pause() {
    if (this.paused) return;
    this.paused = true;
    queueMicrotask(() => this.dispatchEvent(new Event('pause')));
  }
  finish() {
    this.paused = true;
    this.ended = true;
    this.dispatchEvent(new Event('pause'));
    this.dispatchEvent(new Event('ended'));
  }
}

let audio: FakeAudio;
let narrator: typeof import('./narrator').narrator;
const flush = () => new Promise((r) => setTimeout(r));

beforeEach(async () => {
  FakeAudio.blocked = false;
  FakeAudio.plays = 0;
  vi.stubGlobal(
    'Audio',
    class extends FakeAudio {
      constructor() {
        super();
        audio = this; // eslint-disable-line @typescript-eslint/no-this-alias
      }
    },
  );
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.resetModules(); // um <audio> novo por teste
  ({ narrator } = await import('./narrator'));
});
afterEach(() => vi.unstubAllGlobals());

describe('narrator', () => {
  it('toca e não reinicia quando a mesma obra é reencontrada', async () => {
    narrator.play('/media/audio/onda.mp3');
    await flush();
    expect(narrator.status()).toBe('playing');
    narrator.play('/media/audio/onda.mp3');
    expect(FakeAudio.plays).toBe(1);
  });

  it('bloqueada: avisa, tenta de novo ao reencontrar e toca no toque do botão', async () => {
    FakeAudio.blocked = true;
    narrator.play('/media/audio/onda.mp3');
    await flush();
    expect(narrator.status()).toBe('blocked');
    narrator.play('/media/audio/onda.mp3'); // reencontrou a obra: tenta de novo
    await flush();
    expect(FakeAudio.plays).toBe(2);
    FakeAudio.blocked = false; // agora dentro de um toque
    narrator.toggle();
    await flush();
    expect(narrator.status()).toBe('playing');
  });

  it('pausa, retoma e, no fim, recomeça do início', async () => {
    narrator.play('/media/audio/onda.mp3');
    await flush();
    narrator.toggle();
    await flush();
    expect(narrator.status()).toBe('paused');
    narrator.toggle();
    await flush();
    expect(narrator.status()).toBe('playing');
    audio.currentTime = 40;
    audio.finish();
    expect(narrator.status()).toBe('ended');
    narrator.toggle();
    await flush();
    expect(audio.currentTime).toBe(0);
    expect(narrator.status()).toBe('playing');
  });

  it('a falha de uma narração trocada no meio (AbortError) não vira "bloqueada"', async () => {
    const play = FakeAudio.prototype.play;
    audio.play = () => Promise.reject(new DOMException('trocou', 'AbortError'));
    narrator.play('/media/audio/onda.mp3');
    audio.play = play;
    narrator.play('/media/audio/noite.mp3');
    await flush();
    expect(narrator.status()).toBe('playing');
  });

  it('parar volta a idle e ignora o "pause" que chega depois', async () => {
    narrator.play('/media/audio/onda.mp3');
    await flush();
    narrator.stop();
    await flush();
    expect(narrator.status()).toBe('idle');
  });
});
