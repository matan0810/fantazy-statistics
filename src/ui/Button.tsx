import type { ComponentProps } from 'react';
import { buttonClass, type ButtonLook } from './buttonClass';

export function Button({
  variant,
  icon,
  className,
  ...rest
}: ButtonLook & ComponentProps<'button'>) {
  return <button type="button" {...rest} className={buttonClass({ variant, icon }, className)} />;
}
