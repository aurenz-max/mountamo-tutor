/**
 * Pure scoring for the scale spectrum act (PRINCIPLES.md principle 1): the child places each item on the bar
 * before its true position shows, and each placement is judged by distance.
 */

export interface SpectrumPlaceable {
  id: number;
  title: string;
  correctPosition: number;
  tolerance?: number;
}

export interface SpectrumPlacement {
  itemId: number;
  title: string;
  /** Where the child put it, 0-100. */
  placed: number;
  /** Where the generator says it sits, 0-100. */
  truePosition: number;
  /** |placed - truePosition|, rounded to a whole point. */
  distance: number;
  /** The tolerance this item was judged with. */
  tolerance: number;
  within: boolean;
}

/** Tolerance when the generator gave none. */
export const DEFAULT_TOLERANCE = 15;
/**
 * Never tighter than 10: on a tablet a child's fingertip (about 44 px) covers 6-8 points of a 550-700 px bar, so a
 * 5-point tolerance would judge the finger, not the idea. Never looser than 20: the generator's own cap (wider
 * "teaches nothing"), and still under one gap between the 25-point anchors.
 */
export const MIN_TOLERANCE = 10;
export const MAX_TOLERANCE = 20;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** The item's own tolerance (5-18 from the generator, wider where reasonable people disagree), held to 10-20. */
export function toleranceFor(item: SpectrumPlaceable): number {
  const t = typeof item.tolerance === 'number' && Number.isFinite(item.tolerance) ? item.tolerance : DEFAULT_TOLERANCE;
  return clamp(t, MIN_TOLERANCE, MAX_TOLERANCE);
}

/** A pointer's x over the bar, as a whole position 0-100 (clamped to the ends). */
export function positionFromX(clientX: number, rect: { left: number; width: number }): number {
  if (!(rect.width > 0)) return 50;
  return Math.round(clamp(((clientX - rect.left) / rect.width) * 100, 0, 100));
}

export function judgePlacement(item: SpectrumPlaceable, placed: number): SpectrumPlacement {
  const p = Math.round(clamp(placed, 0, 100));
  const truePosition = clamp(item.correctPosition, 0, 100);
  const distance = Math.round(Math.abs(p - truePosition));
  const tolerance = toleranceFor(item);
  return { itemId: item.id, title: item.title, placed: p, truePosition, distance, tolerance, within: distance <= tolerance };
}

export interface SpectrumSummary {
  totalItems: number;
  withinTolerance: number;
  meanDistance: number;
  /** Share of items placed within tolerance, 0-100. */
  score: number;
  /**
   * A spectrum is a judgment with real ambiguity, so 3 of 5 (or 4 of 6) close counts as success; the record keeps
   * every distance for anyone who wants a finer read.
   */
  success: boolean;
}

export const SUCCESS_SCORE = 60;

export function summarize(placements: SpectrumPlacement[], totalItems: number): SpectrumSummary {
  const withinTolerance = placements.filter(p => p.within).length;
  const meanDistance = placements.length
    ? Math.round(placements.reduce((s, p) => s + p.distance, 0) / placements.length)
    : 0;
  const score = totalItems > 0 ? Math.round((withinTolerance / totalItems) * 100) : 0;
  return { totalItems, withinTolerance, meanDistance, score, success: score >= SUCCESS_SCORE };
}

/** A small stable string hash (FNV-1a), so the tray order is the same on every render and in tests. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/**
 * The order items wait in the tray. It must not give the answer away: generators often write items in spectrum
 * order, so the tray is ordered by a hash of each title, and if that still comes out sorted either way by true
 * position, the first item swaps with the middle one.
 */
export function trayOrder<T extends SpectrumPlaceable>(items: T[]): T[] {
  const out = items.slice().sort((a, b) => hash(`${a.id}:${a.title}`) - hash(`${b.id}:${b.title}`));
  if (out.length < 3) return out;
  const pos = out.map(i => i.correctPosition);
  const asc = pos.every((p, i) => i === 0 || pos[i - 1] <= p);
  const desc = pos.every((p, i) => i === 0 || pos[i - 1] >= p);
  if (asc || desc) {
    const mid = Math.floor(out.length / 2);
    [out[0], out[mid]] = [out[mid], out[0]];
  }
  return out;
}
