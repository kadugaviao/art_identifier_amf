import type { HTMLAttributes, ReactNode } from 'react';
import { SpeechFrame } from '../brush/Brush';
import { Toninho, type ToninhoPose } from './Toninho';

type Props = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  /** story: a história aberta (painel com rolagem) · compact: só um recado curto */
  size?: 'story' | 'compact';
  pose?: ToninhoPose;
  /** Pinta a borda ao abrir (some com movimento reduzido). */
  paint?: boolean;
  as?: 'section' | 'div';
  children: ReactNode;
};

/**
 * A fala do Toninho: ele se apoia na borda de cima de uma placa sólida (visor) com moldura em pincelada.
 * O texto fica sempre dentro do padding, longe da pincelada.
 */
export function ToninhoSpeech({ size = 'story', pose = 'speaking', paint = true, as: Tag = 'div', className, children, ...rest }: Props) {
  const classes = ['amf-speech', `amf-speech--${size}`, paint && 'amf-speech--paint', className].filter(Boolean).join(' ');
  return (
    <Tag {...rest} className={classes} data-theme="camera">
      <Toninho className="amf-speech__toninho" view="tres-quartos" flip pose={pose} />
      <div className="amf-speech__block">
        <SpeechFrame className="amf-speech__frame" />
        <div className="amf-speech__content">{children}</div>
      </div>
    </Tag>
  );
}
