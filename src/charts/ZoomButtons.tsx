import { useI18n } from '../i18n/context';
import { fullView, isZoomed, MIN_SPAN, zoomView, type View } from './zoom';
import styles from './ZoomButtons.module.css';

interface Props {
  view: View;
  columns: number;
  onView: (view: View) => void;
  /** How else the chart is zoomed, where there is a mouse. */
  hint: boolean;
}

/** The zoom factor of one press. */
const STEP = 0.6;

/** The quiet row above the chart: farther, nearer, and all the seasons again. */
export function ZoomButtons({ view, columns, onView, hint }: Props) {
  const { t } = useI18n();
  const zoomed = isZoomed(view, columns);
  const zoomBy = (factor: number) =>
    onView(zoomView(view, factor, (view.from + view.to) / 2, columns));
  return (
    <div className={styles.toolbar}>
      {hint && <span className={styles.hint}>{t.zoomHint}</span>}
      <div className={styles.zoom} role="group" aria-label={t.zoom}>
        <button
          type="button"
          aria-label={t.zoomOut}
          title={t.zoomOut}
          disabled={!zoomed}
          onClick={() => zoomBy(1 / STEP)}
        >
          −
        </button>
        <button
          type="button"
          aria-label={t.zoomIn}
          title={t.zoomIn}
          disabled={view.to - view.from <= MIN_SPAN + 0.01}
          onClick={() => zoomBy(STEP)}
        >
          +
        </button>
        <button
          type="button"
          className={styles.reset}
          disabled={!zoomed}
          onClick={() => onView(fullView(columns))}
        >
          {t.zoomReset}
        </button>
      </div>
    </div>
  );
}
