import { useId, useState } from 'react';
import { DownIcon } from '../ui/icons';
import styles from './FilterLine.module.css';

interface Props<T extends string> {
  label: string;
  /** What is chosen now, in words. */
  text: string;
  options: readonly { value: T; label: string; on: boolean }[];
  onPress: (value: T) => void;
  /** One choice at a time: the line closes once it is made. */
  single?: boolean;
}

/** One line that says what a page counts. Pressed, it opens to change it. */
export function FilterLine<T extends string>({ label, text, options, onPress, single }: Props<T>) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={styles.filter}>
      <button
        type="button"
        className={styles.line}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <span>{label}</span>
        <span className={styles.value}>
          {text}
          <DownIcon />
        </span>
      </button>
      <div
        className={styles.choices}
        id={id}
        role="group"
        aria-label={label}
        data-single={single ? '' : undefined}
        hidden={!open}
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={styles.choice}
            aria-pressed={option.on}
            onClick={() => {
              onPress(option.value);
              if (single) setOpen(false);
            }}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
