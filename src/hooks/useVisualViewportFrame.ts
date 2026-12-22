import { RefObject, useEffect } from 'react';

/**
 * Keep a fixed overlay aligned to the visible viewport on mobile,
 * including when the browser chrome or on-screen keyboard changes it.
 */
export function useVisualViewportFrame(
  ref: RefObject<HTMLElement | null>
): void {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const viewport = window.visualViewport;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const sync = () => {
      if (!viewport) {
        element.style.top = '';
        element.style.height = '';
        element.style.bottom = '';
        return;
      }

      element.style.top = `${viewport.offsetTop}px`;
      element.style.height = `${viewport.height}px`;
      element.style.bottom = 'auto';
    };

    sync();
    viewport?.addEventListener('resize', sync);
    viewport?.addEventListener('scroll', sync);
    window.addEventListener('resize', sync);

    return () => {
      document.body.style.overflow = previousOverflow;
      viewport?.removeEventListener('resize', sync);
      viewport?.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, [ref]);
}
