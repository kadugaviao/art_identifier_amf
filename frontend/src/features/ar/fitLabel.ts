// Mantém o rótulo em RA (título e artista) inteiro na tela e fora de baixo da fala do Toninho.
// O rótulo nasce do tamanho da obra; com o celular perto do quadro, a obra fica maior que a tela e o
// rótulo sairia pelas bordas. A cada quadro: projeta a obra na tela, encolhe o rótulo se não couber na
// área livre e o desloca para dentro dela. A área livre é a tela menos o "Fechar câmera" e a fala
// (embaixo em pé, coluna da direita deitado), lida do DOM a cada 250 ms.

type Vec3 = { x: number; y: number; z: number; set(x: number, y: number, z: number): Vec3; applyMatrix4(m: unknown): Vec3; project(c: unknown): Vec3 };
type Object3D = { visible: boolean; matrixWorld: unknown; position: Vec3; scale: { setScalar(s: number): void }; updateWorldMatrix(p: boolean, c: boolean): void };
type AframeEl = HTMLElement & { object3D: Object3D; parentEl: AframeEl; sceneEl: AframeEl & { camera: unknown; canvas: HTMLCanvasElement } };
type Aframe = {
  components: Record<string, unknown>;
  registerComponent(name: string, def: Record<string, unknown> & ThisType<FitState & { el: AframeEl }>): void;
};
type FitState = { a: Vec3; b: Vec3; free: Rect | null; readAt: number };
type Rect = { left: number; top: number; right: number; bottom: number };

/** Tamanho do rótulo em unidades da obra (1 = largura da obra): a placa do ArScene. */
export const LABEL = { w: 1, h: 0.3 };
const MARGIN = 8;

function freeArea(w: number, h: number): Rect {
  const free = { left: MARGIN, top: MARGIN, right: w - MARGIN, bottom: h - MARGIN };
  const close = document.querySelector('.close')?.getBoundingClientRect();
  if (close) free.top = Math.max(free.top, close.bottom + MARGIN);
  const panel = document.querySelector('.story, .lost');
  if (!panel) return free;
  const sheet = panel.getBoundingClientRect();
  if (sheet.width > w * 0.6) {
    // em pé: a fala embaixo, com o Toninho apoiado na borda de cima
    const toninho = panel.querySelector('.amf-speech__toninho')?.getBoundingClientRect();
    free.bottom = Math.min(free.bottom, (toninho?.top ?? sheet.top) - MARGIN);
  } else {
    free.right = Math.min(free.right, sheet.left - MARGIN); // deitado: coluna da direita
  }
  return free;
}

const clamp = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(Math.max(v, lo), hi));

export function registerFitLabel() {
  const AFRAME = (window as unknown as { AFRAME: Aframe; THREE: { Vector3: new () => Vec3 } }).AFRAME;
  const { THREE } = window as unknown as { THREE: { Vector3: new () => Vec3 } };
  if (AFRAME.components['amf-fit']) return;
  AFRAME.registerComponent('amf-fit', {
    init() {
      this.a = new THREE.Vector3();
      this.b = new THREE.Vector3();
      this.free = null;
      this.readAt = -Infinity;
    },
    tick(time: number) {
      const target = this.el.parentEl.object3D; // a entidade do MindAR: 1 unidade = largura da obra
      if (!target.visible) return;
      const { camera, canvas } = this.el.sceneEl;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (time - this.readAt > 250) {
        this.readAt = time;
        this.free = freeArea(w, h);
      }
      const free = this.free!;
      target.updateWorldMatrix(true, false);
      const center = this.a.set(0, 0, 0).applyMatrix4(target.matrixWorld).project(camera);
      const edge = this.b.set(0.5, 0, 0).applyMatrix4(target.matrixWorld).project(camera);
      const cx = ((center.x + 1) / 2) * w;
      const cy = ((1 - center.y) / 2) * h;
      const unit = Math.hypot(((edge.x - center.x) / 2) * w, ((edge.y - center.y) / 2) * h) * 2; // px por unidade
      if (!unit) return;
      const s = Math.min(1, (free.right - free.left) / (LABEL.w * unit), (free.bottom - free.top) / (LABEL.h * unit));
      const hw = (LABEL.w * unit * s) / 2;
      const hh = (LABEL.h * unit * s) / 2;
      const x = clamp(cx, free.left + hw, free.right - hw);
      const y = clamp(cy, free.top + hh, free.bottom - hh);
      // shortcut: trata a obra como de frente para a câmera; com o celular muito inclinado o ajuste é aproximado.
      this.el.object3D.position.set((x - cx) / unit, -(y - cy) / unit, 0);
      this.el.object3D.scale.setScalar(s);
    },
  });
}
