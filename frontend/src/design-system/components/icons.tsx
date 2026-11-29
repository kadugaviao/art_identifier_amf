// Ícones simples, de traço, em currentColor. Sempre decorativos (aria-hidden):
// o nome acessível vem do texto do controle.
import type { ReactNode } from 'react';

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      className="amf-icon"
      width="1em"
      height="1em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const IconClose = () => (
  <Icon>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);

/** Seta para cima; virada (CSS) quando o painel já está aberto. */
export const IconChevronUp = () => (
  <Icon>
    <path d="M6 15l6-6 6 6" />
  </Icon>
);

export const IconPause = () => (
  <Icon>
    <path d="M9 5v14M15 5v14" />
  </Icon>
);

export const IconPlay = () => (
  <Icon>
    <path d="M8 5.5v13l10-6.5z" />
  </Icon>
);

export const IconInfo = () => (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </Icon>
);

export const IconAlert = () => (
  <Icon>
    <path d="M12 3.5l9.5 16.5h-19z" />
    <path d="M12 10v4.5M12 17.5h.01" />
  </Icon>
);

// Indicador de carregamento: gira; com prefers-reduced-motion fica parado (o texto já diz "Carregando…").
export const Spinner = () => <span className="amf-spinner" aria-hidden="true" />;
