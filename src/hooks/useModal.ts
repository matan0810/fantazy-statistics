import { useEffect, useLayoutEffect, useRef, type MouseEvent, type PointerEvent } from 'react';

/**
 * The browser's own modal <dialog>: focus is trapped, Esc closes it and focus returns to the
 * opener, with no code of ours. A press on the backdrop closes it too, and only one that began
 * there: choosing a text inside and letting go outside is not a wish to close it.
 */
export function useModal(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  const began = useRef(false);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  // Whoever stops showing the window, instead of closing it, would leave the focus nowhere.
  useLayoutEffect(() => {
    const dialog = ref.current;
    return () => dialog?.close();
  }, []);
  return {
    ref,
    // Not for a window that was opened again since.
    onClose: () => {
      if (ref.current && !ref.current.open) onClose();
    },
    onPointerDown: (e: PointerEvent) => {
      began.current = e.target === e.currentTarget;
    },
    onClick: (e: MouseEvent) => {
      if (began.current && e.target === e.currentTarget) onClose();
    },
  };
}
