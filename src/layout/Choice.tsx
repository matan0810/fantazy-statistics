import styles from './SiteMenu.module.css';

interface Props<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** A line of the menu that is a choice: its name, and the options with the current one lit. */
export function Choice<T extends string>({ label, value, options, onChange }: Props<T>) {
  return (
    <div className={styles.row} role="group" aria-label={label}>
      {label}
      <span className={styles.options}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </span>
    </div>
  );
}
