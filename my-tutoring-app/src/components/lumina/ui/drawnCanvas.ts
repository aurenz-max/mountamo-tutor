import type { DrawnThing } from '../things/things';

/** The drawings already loaded for <canvas> pictures, by file. */
const loaded = new Map<string, HTMLImageElement>();

/** Loads what a canvas is about to draw, then calls `ready` so it paints again. Returns the clean-up. */
export function loadDrawn(set: ReadonlyMap<string, DrawnThing> | null, ready: () => void): () => void {
  let live = true;
  set?.forEach(({ src }) => {
    if (loaded.has(src) || typeof Image === 'undefined') return;
    const img = new Image();
    img.onload = () => { loaded.set(src, img); if (live) ready(); };
    img.src = src;
  });
  return () => { live = false; };
}

/**
 * Lumina's drawing of a thing on a 2D canvas, as large as its emoji at `size` px, centred on (x, y); the emoji while
 * the drawing is still loading or when there is none. The <canvas> twin of `LuminaDrawnSvg`. Returns whether it was drawn.
 */
export function paintDrawn(ctx: CanvasRenderingContext2D, set: ReadonlyMap<string, DrawnThing> | null, emoji: string, x: number, y: number, size: number): boolean {
  const thing = set?.get(emoji), img = thing && loaded.get(thing.src);
  if (thing && img) {
    const w = thing.w * size, h = thing.h * size;
    ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
    return true;
  }
  ctx.save();
  ctx.font = `${Math.round(size)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
  ctx.fillText(emoji, x, y);
  ctx.restore();
  return false;
}

/** The same, standing on a line: the drawing's foot is at `foot`, however tall the thing is. */
export function standDrawn(ctx: CanvasRenderingContext2D, set: ReadonlyMap<string, DrawnThing> | null, emoji: string, x: number, foot: number, size: number): boolean {
  const thing = set?.get(emoji);
  return paintDrawn(ctx, set, emoji, x, foot - ((thing?.h ?? 1) * size) / 2, size);
}

/** A toy car from the side, driving right, `w` px long and centred on (x, y), in the paint colour the activity names it by. */
export function paintCar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, paint: string): void {
  const u = w / 40;
  ctx.save();
  ctx.translate(x, y); ctx.scale(u, u);
  const shape = (d: string, fill: string | CanvasGradient, line?: string) => {
    const p = new Path2D(d);
    ctx.fillStyle = fill; ctx.fill(p);
    if (line) { ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.stroke(p); }
  };
  shape('M -19 9 a 19 2.6 0 1 0 38 0 a 19 2.6 0 1 0 -38 0 Z', 'rgba(0,0,0,0.45)');
  const body = 'M -19 6 V 0 Q -19 -3 -15 -3.5 L -10 -10 Q -9 -11.5 -7 -11.5 H 3 Q 5 -11.5 6.5 -10 L 12 -4 L 17 -2.5 Q 19.5 -1.5 19.5 1 V 6 Z';
  shape(body, paint, '#0b1224');
  const light = ctx.createLinearGradient(0, -12, 0, 7);
  light.addColorStop(0, 'rgba(255,255,255,0.55)'); light.addColorStop(0.45, 'rgba(255,255,255,0)'); light.addColorStop(1, 'rgba(0,0,0,0.45)');
  shape(body, light);
  shape('M -9.5 -4 L -7 -9 Q -6.5 -9.8 -5.5 -9.8 H -2.5 V -4 Z M -0.8 -4 V -9.8 H 2.6 Q 3.8 -9.8 4.7 -9 L 9 -4 Z', '#16263f', 'rgba(226,240,255,0.7)');
  shape('M 17 -0.5 h 2.3 v 2.8 h -2.3 Z', '#fff3c4');
  for (const cx of [-11, 11]) {
    ctx.beginPath(); ctx.arc(cx, 6, 4.4, 0, Math.PI * 2); ctx.fillStyle = '#111827'; ctx.fill(); ctx.strokeStyle = '#64748b'; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, 6, 2, 0, Math.PI * 2); ctx.fillStyle = '#cbd5e1'; ctx.fill();
  }
  ctx.restore();
}
