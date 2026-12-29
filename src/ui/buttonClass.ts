import styles from './Button.module.css';

export interface ButtonLook {
  variant?: 'default' | 'primary' | 'quiet' | 'danger';
  /** Square, icon only: needs an aria-label. */
  icon?: boolean;
}

/** What a button and a link that looks like one share. */
export const buttonClass = ({ variant = 'default', icon = false }: ButtonLook, extra = '') =>
  [styles.button, variant !== 'default' && styles[variant], icon && styles.icon, extra]
    .filter(Boolean)
    .join(' ');
