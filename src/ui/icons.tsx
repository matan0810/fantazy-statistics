import type { SVGProps } from 'react';

/** Small line icons, drawn on a 24-unit grid with the current text colour. */
function Icon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    />
  );
}

export const DownloadIcon = () => (
  <Icon>
    <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14" />
  </Icon>
);
export const ImageIcon = () => (
  <Icon>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
    <path d="m4 17 5-5 4 4 2.5-2.5L20 18" />
    <circle cx="15.5" cy="9" r="1.5" />
  </Icon>
);
export const TableIcon = () => (
  <Icon>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
    <path d="M3.5 10h17M3.5 15h17M10 4.5v15" />
  </Icon>
);
export const ShareIcon = () => (
  <Icon>
    <path d="M12 15V4m0 0L8 8m4-4 4 4M6 12v6.5A1.5 1.5 0 0 0 7.5 20h9a1.5 1.5 0 0 0 1.5-1.5V12" />
  </Icon>
);
export const ProofIcon = () => (
  <Icon>
    <path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6L12 3Z" />
    <path d="m8.8 12 2.2 2.2 4.4-4.4" />
  </Icon>
);
export const PlayIcon = () => (
  <Icon>
    <path d="M7 4.5v15l12-7.5z" />
  </Icon>
);

export const PauseIcon = () => (
  <Icon>
    <path d="M8 5v14M16 5v14" />
  </Icon>
);

export const CloseIcon = () => (
  <Icon>
    <path d="M6 6l12 12M18 6 6 18" />
  </Icon>
);
export const DownIcon = () => (
  <Icon>
    <path d="m6 9 6 6 6-6" />
  </Icon>
);

/** Points toward the inline end: flips with the page direction. */
export const ChevronIcon = ({ back = false }: { back?: boolean }) => (
  <Icon className={back ? 'chevron back' : 'chevron'}>
    <path d="m9 6 6 6-6 6" />
  </Icon>
);

/** Whoever is here: their medal's place until they sign in. */
export const PersonIcon = () => (
  <Icon>
    <circle cx="12" cy="8.2" r="3.9" />
    <path d="M4.8 20.3c.6-4.4 3.2-6.6 7.2-6.6s6.6 2.2 7.2 6.6" />
  </Icon>
);

/** An arrow into a doorway, toward the inline end: the way in. */
export const SignInIcon = () => (
  <Icon className="chevron" strokeWidth={1.6}>
    <path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14M3.5 12H14M10 8l4 4-4 4" />
  </Icon>
);

/** An arrow out of a doorway, toward the inline end. */
export const SignOutIcon = () => (
  <Icon className="chevron" strokeWidth={1.6}>
    <path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10M9.5 12H20M16 8l4 4-4 4" />
  </Icon>
);

/** A cog wheel. */
export const SettingsIcon = () => (
  <Icon strokeWidth={1.6}>
    <circle cx="12" cy="12" r="6.4" />
    <circle cx="12" cy="12" r="2.4" />
    <path d="M12 2.8v2.8M12 18.4v2.8M2.8 12h2.8M18.4 12h2.8M5.5 5.5l2 2M16.5 16.5l2 2M18.5 5.5l-2 2M7.5 16.5l-2 2" />
  </Icon>
);

/** A shield: the pages of whoever looks after the site. */
export const AdminIcon = () => (
  <Icon strokeWidth={1.6}>
    <path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6L12 3Z" />
  </Icon>
);

/** Two sliders: what is counted can be set. */
export const SlidersIcon = () => (
  <Icon>
    <path d="M3 7h9M18 7h3M3 17h3M12 17h9" />
    <circle cx="15" cy="7" r="3" />
    <circle cx="9" cy="17" r="3" />
  </Icon>
);

export const MoreIcon = () => (
  <Icon>
    {[5, 12, 19].map((x) => (
      <circle key={x} cx={x} cy="12" r="1.7" fill="currentColor" stroke="none" />
    ))}
  </Icon>
);
