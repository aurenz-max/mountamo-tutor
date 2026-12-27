/**
 * The lesson director moves the page: the one-at-a-time stage switches to an activity, the scrolling page scrolls to it.
 * Both layouts listen; the child can still move the page themselves.
 */
import { useEffect, useRef } from 'react';

export const DIRECTOR_GO_TO_EVENT = 'lumina:director-go-to';

/** Ask whichever lesson layout is mounted to show this activity. */
export function directorGoTo(instanceId: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(DIRECTOR_GO_TO_EVENT, { detail: { instanceId } }));
}

/** A lesson layout moves to the activity the director asks for. */
export function useDirectorGoTo(goTo: (instanceId: string) => void): void {
  const ref = useRef(goTo);
  ref.current = goTo;
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<{ instanceId?: unknown }>).detail?.instanceId;
      if (typeof id === 'string') ref.current(id);
    };
    window.addEventListener(DIRECTOR_GO_TO_EVENT, on);
    return () => window.removeEventListener(DIRECTOR_GO_TO_EVENT, on);
  }, []);
}
