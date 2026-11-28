import type { ButtonHTMLAttributes } from 'react';
import { Mancha } from '../brush/Brush';

type Props = ButtonHTMLAttributes<HTMLButtonElement>;

/**
 * Botão primário: rótulo nanquim sobre uma mancha amarela.
 * Hover/pressionado: deslocamento chapado em nanquim. Foco: contorno nanquim de 3px.
 * Desabilitado: use aria-disabled (continua focável) — a mancha vira cor de sombra.
 */
export function BrushButton({ className, children, ...rest }: Props) {
  return (
    <button type="button" {...rest} className={['amf-btn', 'text-label', className].filter(Boolean).join(' ')}>
      <Mancha className="amf-btn__mancha" />
      <span className="amf-btn__label">{children}</span>
    </button>
  );
}
