import { useI18n } from '../../i18n/context';
import styles from '../Admin.module.css';

interface Props {
  label: string;
  /** Empty until something is chosen. */
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}

/** One of a few, in the device's own list. */
export function Choice({ label, value, options, onChange }: Props) {
  const { t } = useI18n();
  return (
    <label className={styles.field}>
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {!value && (
          <option value="" disabled>
            {t.admin.choose}
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
