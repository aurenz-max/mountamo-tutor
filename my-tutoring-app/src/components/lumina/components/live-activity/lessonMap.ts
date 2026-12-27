/**
 * The lesson map Pip leads from, and the move that takes the page to an activity.
 *
 * Pip used to hear about an activity only when the child scrolled to it, so the page led and Pip followed.
 * With the map Pip knows every activity and its parts from the start, and `go_to_activity` (a Live tool,
 * live_runtime_tools.py) moves the page to the one Pip teaches next. Both layouts obey it: the scrolling
 * page scrolls there, the one-at-a-time stage switches to it. The child can still move the page themselves.
 */
import { useEffect, useRef } from 'react';

const NAME_KEYS = ['heading', 'title', 'label', 'name', 'term'] as const;
const MAX_PARTS = 8;
const MAX_LENGTH = 48;

function nameOf(value: unknown): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  for (const key of NAME_KEYS) {
    const name = (value as Record<string, unknown>)[key];
    if (typeof name === 'string' && name.trim()) return name.trim().slice(0, MAX_LENGTH);
  }
  return null;
}

/**
 * The named parts of one activity, read from its data with no per-primitive code: the first list of two or
 * more named entries (a deep dive's sections, an explorer's concepts, a how-it-works' steps, a comparison's
 * two sides). Breadth first, so a top-level list wins over one nested inside it. Empty when nothing is named.
 */
export function lessonParts(data: unknown): string[] {
  let level: unknown[] = [data];
  for (let depth = 0; depth < 3 && level.length; depth++) {
    const next: unknown[] = [];
    for (const node of level) {
      if (!node || typeof node !== 'object') continue;
      for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
        if (key === 'agentDebug' || key === 'seeAlso') continue;
        if (Array.isArray(value)) {
          const names = Array.from(new Set(value.map(nameOf).filter((n): n is string => Boolean(n))));
          if (names.length >= 2) return names.slice(0, MAX_PARTS);
          next.push(...value.slice(0, 12));
        } else if (value && typeof value === 'object') next.push(value);
      }
    }
    level = next;
  }
  return [];
}

export const LESSON_GO_TO_EVENT = 'lumina:lesson-go-to';

/** Ask whichever lesson layout is mounted to show this activity. */
export function requestLessonGoTo(instanceId: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(LESSON_GO_TO_EVENT, { detail: { instanceId } }));
}

/** A lesson layout moves to the activity Pip asks for. */
export function useLessonGoTo(goTo: (instanceId: string) => void): void {
  const ref = useRef(goTo);
  ref.current = goTo;
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<{ instanceId?: unknown }>).detail?.instanceId;
      if (typeof id === 'string') ref.current(id);
    };
    window.addEventListener(LESSON_GO_TO_EVENT, on);
    return () => window.removeEventListener(LESSON_GO_TO_EVENT, on);
  }, []);
}
