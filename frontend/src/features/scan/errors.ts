import type { CameraError } from '../ar/cameraError';

// O que o Toninho diz em cada erro: o que aconteceu + o que fazer, sem termo técnico.
export const ERRORS: Record<CameraError | 'https' | 'artworks' | 'ar', { title: string; detail: string }> = {
  https: { title: 'A câmera não abriu.', detail: 'Escaneie o QR code de novo para abrir o link certo.' },
  artworks: { title: 'Não consegui carregar as obras.', detail: 'Confira a internet, feche a câmera e tente de novo.' },
  // Futuro: aqui entra o link "Ver obras sem câmera" (ainda não existe).
  'camera-denied': {
    title: 'Não tenho permissão para usar a câmera.',
    detail: 'Libere a câmera para este site nos ajustes do navegador, feche e tente de novo.',
  },
  'camera-busy': {
    title: 'Outro app está usando a câmera.',
    detail: 'Feche o outro app (como uma chamada de vídeo), feche a câmera aqui e tente de novo.',
  },
  'camera-missing': { title: 'Não encontrei uma câmera.', detail: 'Abra este link num celular com câmera.' },
  'camera-unsupported': {
    title: 'Este navegador não abre a câmera.',
    detail: 'Abra o link no Chrome ou no Safari, atualizados.',
  },
  camera: { title: 'A câmera não abriu.', detail: 'Feche a câmera e tente de novo.' },
  ar: { title: 'Não consegui preparar a câmera.', detail: 'Confira a internet, feche a câmera e tente de novo.' },
};

export type ErrorKind = keyof typeof ERRORS;
