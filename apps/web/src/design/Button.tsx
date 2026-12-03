import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'md' | 'lg';

interface ButtonStyle {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icône décorative (masquée aux lecteurs d'écran) placée avant le libellé. */
  icon?: ReactNode;
}

export function buttonClassName(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  extra?: string,
): string {
  return [styles.button, styles[variant], styles[size], extra].filter(Boolean).join(' ');
}

function Icon({ icon }: Readonly<{ icon: ReactNode }>) {
  return (
    <span className={styles.icon} aria-hidden="true">
      {icon}
    </span>
  );
}

export type ButtonProps = Readonly<ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyle>;

/** Bouton d'action. `type="button"` par défaut pour ne jamais soumettre un formulaire par accident. */
export function Button({
  variant,
  size,
  icon,
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={buttonClassName(variant, size, className)} {...rest}>
      {icon === undefined ? null : <Icon icon={icon} />}
      {children}
    </button>
  );
}

export type ButtonLinkProps = Readonly<LinkProps & ButtonStyle>;

/** Lien de navigation qui ressemble à un bouton (c'est bien un `<a>` : il change de page). */
export function ButtonLink({ variant, size, icon, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClassName(variant, size, className)} {...rest}>
      {icon === undefined ? null : <Icon icon={icon} />}
      {children}
    </Link>
  );
}
