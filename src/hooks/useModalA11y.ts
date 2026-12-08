import { useEffect, useRef } from 'react';

/**
 * Accessibility helper for dialog overlays:
 * - Closes the modal when the user presses Escape.
 * - Restores keyboard focus to the previously active element when closed.
 */
export function useModalA11y(open: boolean, onClose: () => void): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open || typeof document === 'undefined' || typeof window === 'undefined') {
      return;
    }

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocus && previousFocus.isConnected) {
        try {
          previousFocus.focus();
        } catch {
          // Ignore focus restoration errors
        }
      }
    };
  }, [open]);
}
