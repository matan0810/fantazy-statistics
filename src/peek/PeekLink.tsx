import type { AnchorHTMLAttributes } from 'react';
import { peekAt } from '../hooks/usePeek';

/** A link to a player or a season that is shown in a window over the page first. */
export function PeekLink(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...props} onClick={peekAt} />;
}
