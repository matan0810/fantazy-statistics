import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { opensUp, shiftIntoView } from './menuPlacement';
import { menuStep } from './menuStep';
import styles from './Menu.module.css';

export interface MenuItem {
  key: string;
  label: string;
  hint?: string;
  icon?: ReactNode;
  onSelect: () => void;
}

interface Props {
  /** Renders the trigger; gets the props a menu button needs. */
  trigger: (props: {
    onClick: () => void;
    'aria-expanded': boolean;
    'aria-haspopup': 'menu';
    'aria-controls': string;
  }) => ReactNode;
  items: MenuItem[];
  label: string;
}

/**
 * A button that opens a short list of actions. The arrows, Home and End walk in it. A choice, Esc, Tab
 * or a press outside closes it, and the keyboard goes on from the button.
 */
export function Menu({ trigger, items, label }: Props) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const id = useId();
  const close = useCallback(() => {
    wrap.current?.querySelector<HTMLElement>('[aria-haspopup="menu"]')?.focus();
    setOpen(false);
  }, []);

  // Wherever the button sits, the open menu is on screen: moved sideways, or above the button.
  useLayoutEffect(() => {
    const el = menu.current;
    if (!open || !el) return;
    const { left, right, height } = el.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    el.style.translate = `${shiftIntoView(left, right, clientWidth)}px 0`;
    const button = el.parentElement?.getBoundingClientRect();
    // The style keeps the room the site's bars take, as the menu's scroll margins.
    const { scrollMarginTop, scrollMarginBottom } = getComputedStyle(el);
    const view = {
      top: parseFloat(scrollMarginTop),
      bottom: clientHeight - parseFloat(scrollMarginBottom),
    };
    if (button && opensUp(button, height, view)) el.dataset.up = '';
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const buttons = [...(menu.current?.querySelectorAll('button') ?? [])];
    const onPointer = (e: PointerEvent) => {
      if (e.target instanceof Node && !wrap.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') e.stopPropagation();
      // Tab goes on from the button to whatever is after it.
      if (e.key === 'Escape' || e.key === 'Tab') return close();
      const to = menuStep(
        e.key,
        buttons.findIndex((b) => b === document.activeElement),
        buttons.length,
      );
      if (to === null) return;
      e.preventDefault();
      buttons[to]?.focus();
    };
    buttons[0]?.focus();
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open, close]);

  return (
    <div className={styles.wrap} ref={wrap}>
      {trigger({
        onClick: () => setOpen((o) => !o),
        'aria-expanded': open,
        'aria-haspopup': 'menu',
        'aria-controls': id,
      })}
      {open && (
        <div className={styles.menu} ref={menu} role="menu" id={id} aria-label={label}>
          {items.map((item) => (
            <div key={item.key}>
              <button
                type="button"
                role="menuitem"
                className={styles.item}
                tabIndex={-1}
                onClick={() => {
                  close();
                  item.onSelect();
                }}
              >
                {item.icon}
                <span>
                  <span className={styles.label}>{item.label}</span>
                  {item.hint && <span className={styles.hint}>{item.hint}</span>}
                </span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
