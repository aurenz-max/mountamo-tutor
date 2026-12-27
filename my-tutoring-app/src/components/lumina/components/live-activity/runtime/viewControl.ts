/**
 * Lets the live tutor turn a shared picture's views (See it, Name the parts, Look inside) while it teaches, so a child who
 * cannot read is not left to find the tabs (Chris, 2026-12-27). A kit picture registers its views while it is mounted;
 * every teaching stretch offers `show_view` while one is registered. Written once here, so every activity that shows a
 * kit picture gets it without code of its own.
 */
import { flushSync } from 'react-dom';
import type { ExecutableAffordance } from './contract';

export interface ViewControl {
  /** The views this picture has, by id, with the label on its tab. */
  views: Array<{ id: string; label: string }>;
  current: () => string;
  show: (id: string) => void;
}

let control: ViewControl | null = null;

/** Called by the kit picture on mount; the returned function unregisters it. The last mounted picture wins. */
export function registerViews(next: ViewControl): () => void {
  control = next;
  return () => { if (control === next) control = null; };
}

/** `show_view`, when a picture with more than one view is on screen. */
export function viewAffordances(): ExecutableAffordance[] {
  const c = control;
  if (!c || c.views.length < 2) return [];
  const list = c.views.map(v => `${v.id} ("${v.label}")`).join(', ');
  return [{
    action: { type: 'workspace', operation: 'show_view' },
    description: `Turn the picture to another view as you teach, the way its tabs do: ${list}. It shows ${c.current()} now. `
      + 'Supply targets: [one view id]. Use it to show the part you are about to teach (the parts to name them, the inside to '
      + 'show how it works); the child does not need to find the tabs.',
    execute: input => {
      const id = Array.isArray(input?.targets) ? input!.targets[0] : undefined;
      if (!id || !c.views.some(v => v.id === id)) return `show_view needs targets: [one of ${c.views.map(v => v.id).join(', ')}].`;
      flushSync(() => c.show(id));
      return true;
    },
  }];
}
