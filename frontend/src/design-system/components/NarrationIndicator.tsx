import type { ReactNode } from 'react';

/** Mostra que a narração está tocando: três barras em verde-olho que sobem e descem (paradas com movimento reduzido). */
export function NarrationIndicator({ children }: { children: ReactNode }) {
  return (
    <span className="amf-voice text-caption">
      <span className="amf-voice__bars" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="amf-voice__label">{children}</span>
    </span>
  );
}
