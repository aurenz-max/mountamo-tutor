import 'server-only';

/**
 * The canvases packed into the app, for the Canvas page. The page used to list only the check files in `qa/canvas/`, which git
 * ignores: a canvas checked on another machine never showed ("you said weather tools? where is that?", 2026-12-30), and an older
 * check file opened an older program than the one lessons serve. What the app packs is what lessons serve, so it comes first.
 */
import { canvasPool, findCanvas } from './canvasCandidates';
import { CANVAS_LIBRARY } from './library';
import { CANVAS_PILOT } from './library/pilot';
import type { CanvasProblem } from './canvasLesson';

export interface PackedCanvas {
  id: string; title: string; source: string; problems: CanvasProblem[];
  request?: { topic?: string; grade?: string; objective?: string };
}

const loaded = new Map<string, Promise<PackedCanvas | null>>();
/** One packed canvas, or null when the app has none by that name. Read once; `next dev` reloads this file with the library. */
export function packedCanvas(id: string): Promise<PackedCanvas | null> {
  const known = loaded.get(id);
  if (known) return known;
  const entry = findCanvas(id)?.entry;
  const read = entry ? entry.load().then(c => c as PackedCanvas) : Promise.resolve(null);
  loaded.set(id, read);
  return read;
}

export const packedIds = (): string[] => Array.from(new Set([...CANVAS_LIBRARY, ...CANVAS_PILOT].map(c => c.id)));
/** Every canvas a lesson may be served today: the voted library and the unvoted ones, less those held back. */
export const servedIds = (): Set<string> => new Set(canvasPool().map(c => c.entry.id));

/** A packed canvas as the gallery lists it when this machine has no check file, so no screenshot either. */
export const packedListing = (c: PackedCanvas) => ({
  name: c.id, title: c.title, topic: c.request?.topic ?? '', grade: c.request?.grade ?? '', objective: c.request?.objective ?? '',
  kind: 'spec' as const, modified: null, problems: c.problems.map(p => ({ ask: p.ask ?? '', goal: p.goal ?? '', shots: [] as never[] })),
});

/** What opening a canvas plays: the packed program. The check file adds its run record only when it checked that same program. */
export function openedCanvas(packed: PackedCanvas | null, saved: Record<string, unknown> | null): Record<string, unknown> | null {
  if (!packed) return saved;
  if (saved?.source === packed.source && JSON.stringify(saved.problems) === JSON.stringify(packed.problems)) return saved;
  const first = packed.problems[0];
  return { request: packed.request ?? {}, title: packed.title, source: packed.source, problems: packed.problems, ask: first.ask ?? '', goal: first.goal ?? '',
    params: first.params, proof: first.proof, miss: first.miss };
}
