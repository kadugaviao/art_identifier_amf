import type { ButtonHTMLAttributes, MouseEvent } from 'react';
import { IconPause, IconPlay, Spinner } from './icons';

export type NarrationState = 'playing' | 'paused' | 'blocked' | 'ended' | 'loading';

// Rótulo visível e nome acessível são o mesmo texto: o que se vê é o que se ouve.
const LABELS: Record<NarrationState, string> = {
  playing: 'Pausar narração',
  paused: 'Retomar narração',
  blocked: 'Ouvir narração',
  ended: 'Ouvir de novo',
  loading: 'Preparando narração…',
};

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick'> & {
  state?: NarrationState;
  onToggle?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** 'sheet' (dentro do painel da história) | 'camera' (placa flutuante sobre o vídeo) */
  variant?: 'sheet' | 'camera';
  position?: 'top-start' | 'top-end' | 'static';
  labels?: Partial<Record<NarrationState, string>>;
};

/** Controle da narração. A narração começa sozinha; este botão sempre a interrompe. */
export function NarrationControl({
  state = 'playing',
  onToggle,
  variant = 'sheet',
  position = 'static',
  labels,
  className,
  ...rest
}: Props) {
  const text = labels?.[state] ?? LABELS[state];
  const loading = state === 'loading';
  const icon = loading ? <Spinner /> : state === 'playing' ? <IconPause /> : <IconPlay />;
  const classes = [
    'amf-narr',
    'text-label',
    `amf-narr--${variant}`,
    position !== 'static' && `amf-pin amf-pin--${position}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button
      {...rest}
      type="button"
      data-theme={variant === 'camera' ? 'camera' : undefined}
      className={classes}
      data-state={state}
      aria-disabled={loading ? 'true' : undefined}
      onClick={(event) => {
        if (!loading) onToggle?.(event);
      }}
    >
      {icon}
      <span>{text}</span>
    </button>
  );
}
