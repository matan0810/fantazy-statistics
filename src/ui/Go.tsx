import { ChevronIcon } from './icons';

/** The small gold arrow at the end of a line that opens a page (src/styles/interaction.css). */
export const Go = () => (
  <span className="go" aria-hidden="true">
    <ChevronIcon />
  </span>
);
