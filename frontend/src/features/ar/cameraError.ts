// Por que a câmera não abriu. O MindAR só dispara `arError`, sem o motivo; então, depois da falha,
// pedimos a câmera de novo só para ler o `err.name`. Antes da falha nada muda: o caminho feliz não fica mais lento.

export type CameraError = 'camera-denied' | 'camera-busy' | 'camera-missing' | 'camera-unsupported' | 'camera';

export const cameraSupported = () => typeof navigator.mediaDevices?.getUserMedia === 'function';

export async function cameraErrorReason(): Promise<CameraError> {
  if (!cameraSupported()) return 'camera-unsupported';
  try {
    // No Safari isto pode mostrar o pedido de permissão de novo. Se der certo, o problema não era permissão:
    // fica o erro genérico (fechar e abrir de novo já funciona).
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    stream.getTracks().forEach((t) => t.stop());
    return 'camera';
  } catch (err) {
    switch ((err as DOMException).name) {
      case 'NotAllowedError':
        return 'camera-denied';
      case 'NotReadableError':
        return 'camera-busy';
      case 'NotFoundError':
        return 'camera-missing';
      default: // OverconstrainedError, AbortError, SecurityError…
        return 'camera';
    }
  }
}
