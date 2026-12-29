import type { AnchorHTMLAttributes } from 'react';
import { buttonClass, type ButtonLook } from './buttonClass';

/** A link that looks like a button (downloads, navigation). */
export function ButtonLink({
  variant,
  icon,
  className,
  ...rest
}: ButtonLook & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...rest} className={buttonClass({ variant, icon }, className)} />;
}
