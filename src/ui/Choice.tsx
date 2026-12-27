import styles from './Lines.module.css';

interface Props<T extends string> {
  label: string;
  value: T;
  /** With a swatch an option is shown as its colour, and its label is only announced. */
  options: { value: T; label: string; swatch?: string; lang?: string }[];
  onChange: (value: T) => void;
}

/** A line that is a choice: its name, and the options with the current one lit. */
export function Choice<T extends string>({ label, value, options, onChange }: Props<T>) {
  return (
    <div className={styles.row} role="group" aria-label={label}>
      {label}
      <span className={styles.options}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            lang={o.lang}
            aria-pressed={o.value === value}
            aria-label={o.swatch && o.label}
            title={o.swatch && o.label}
            onClick={() => onChange(o.value)}
          >
            {o.swatch ? (
              <span className={styles.swatch} style={{ background: o.swatch }} />
            ) : (
              o.label
            )}
          </button>
        ))}
      </span>
    </div>
  );
}
