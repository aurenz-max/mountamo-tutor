/** Where one named part sits in a picture, as fractions of its width and height (top-left corner, then size). */
export interface PartBox { name: string; x: number; y: number; w: number; h: number }

const fraction = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;

/**
 * Keeps the boxes a child can be asked to tap: a part that was asked for, found, inside the picture, not a speck and not the
 * whole picture (a box over most of it would take any tap as right).
 */
export function validBoxes(parts: unknown, names: readonly string[]): PartBox[] {
  if (!Array.isArray(parts)) return [];
  const wanted = new Map(names.map(n => [n.toLowerCase().trim(), n]));
  const out: PartBox[] = [];
  for (const p of parts) {
    if (!p || typeof p !== 'object') continue;
    const { name, found, x, y, w, h } = p as Record<string, unknown>;
    const asked = typeof name === 'string' ? wanted.get(name.toLowerCase().trim()) : undefined;
    if (!asked || found !== true || ![x, y, w, h].every(fraction)) continue;
    const [bx, by, bw, bh] = [x, y, w, h] as number[];
    if (bx + bw > 1.02 || by + bh > 1.02 || bw < 0.03 || bh < 0.03 || bw * bh > 0.6) continue;
    if (out.some(b => b.name === asked)) continue;
    out.push({ name: asked, x: bx, y: by, w: Math.min(bw, 1 - bx), h: Math.min(bh, 1 - by) });
  }
  return out;
}

/** Is a tap at (fx, fy), as fractions of the picture, on this part? A small margin forgives a small finger. */
export function tapHits(box: PartBox, fx: number, fy: number, margin = 0.02): boolean {
  return fx >= box.x - margin && fx <= box.x + box.w + margin && fy >= box.y - margin && fy <= box.y + box.h + margin;
}

/** The part a tap landed on, the smallest when boxes overlap (the bucket sits inside the arm's box). */
export function partAt(boxes: readonly PartBox[], fx: number, fy: number): PartBox | null {
  return boxes.filter(b => tapHits(b, fx, fy, 0)).sort((a, b) => a.w * a.h - b.w * b.h)[0] ?? null;
}
