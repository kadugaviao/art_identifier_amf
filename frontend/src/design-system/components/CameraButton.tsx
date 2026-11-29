import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { IconClose } from './icons';

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  label?: string;
  showLabel?: boolean;
  icon?: ReactNode;
  /** 'top-start' | 'top-end' fixa no topo respeitando a safe-area; 'static' deixa no fluxo. */
  position?: 'top-start' | 'top-end' | 'static';
};

/**
 * Botão sobre a câmera — "Fechar câmera". Placa escura translúcida + contorno claro:
 * a placa aparece sobre vídeo claro, o contorno aparece sobre vídeo escuro.
 * Sempre no tema câmera, venha de onde vier.
 */
export function CameraButton({
  label = 'Fechar câmera',
  showLabel = true,
  icon = <IconClose />,
  position = 'top-start',
  className,
  ...rest
}: Props) {
  const classes = [
    'amf-cam-btn',
    'text-label',
    !showLabel && 'amf-cam-btn--icon',
    position !== 'static' && `amf-pin amf-pin--${position}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button
      {...rest}
      type="button"
      data-theme="camera"
      className={classes}
      aria-label={showLabel ? undefined : label}
    >
      {icon}
      {showLabel ? <span>{label}</span> : null}
    </button>
  );
}
