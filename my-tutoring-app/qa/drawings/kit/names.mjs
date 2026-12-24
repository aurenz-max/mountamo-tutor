/**
 * Puts the names of a view where they help, by looking at the drawn picture: each dot well inside its own colour, and each name
 * where it covers no other part, dot or name. `at` and `put` in a spec win over both.
 */
import { contour } from './living.mjs';

const LONG = 220, HUELESS = 0.16;
/** The room the app leaves round a picture for its names (LuminaThreeViews ROOM), and how big it writes a name (placeNames), in percent of the whole. */
const ROOM = { x: 0.13, y: 0.09 }, half = (name) => Math.min(24, name.length * 0.95 + 1.5);

const hueOf = (r, g, b) => { const hi = Math.max(r, g, b), d = hi - Math.min(r, g, b); return d < hi * HUELESS || !d ? null : (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; };
const apart = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

/** Which name's colour each cell of the picture has: its number, -1 for the night behind, -2 for a pale piece of no named part. */
function cells(image, labels) {
  const { width: W, height: H, pixels } = image, hues = labels.map(l => hueOf(...rgb(l.color))), slate = labels.findIndex(l => l.color === '#cbd5e1'), out = new Int8Array(W * H).fill(-1);
  for (let i = 0; i < out.length; i++) {
    const [r, g, b] = pixels.subarray(i * 4, i * 4 + 3), hi = Math.max(r, g, b), h = hueOf(r, g, b), s = hi ? (hi - Math.min(r, g, b)) / hi : 0;
    if (hi < 88) continue;
    if (h === null || (s < 0.36 && h > 190 && h < 240)) { out[i] = slate >= 0 ? slate : -2; continue; }
    let best = -2, far = 32;
    hues.forEach((q, k) => { if (labels[k].color !== '#cbd5e1' && q !== null && apart(h, q) < far) { far = apart(h, q); best = k; } });
    out[i] = best;
  }
  return { W, H, at: out };
}

/** How many cells each cell of part `k` is from the edge of that part. */
function depths({ W, H, at }, k) {
  const d = new Float32Array(W * H), look = (i, x, y, dx, dy, c) => (x + dx < 0 || y + dy < 0 || x + dx >= W || y + dy >= H ? c : d[i + dx + dy * W] + c);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (at[i] === k) d[i] = Math.min(look(i, x, y, -1, 0, 1), look(i, x, y, 0, -1, 1), look(i, x, y, -1, -1, 1.4), look(i, x, y, 1, -1, 1.4));
  for (let y = H - 1, i = W * H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--, i--) if (at[i] === k) d[i] = Math.min(d[i], look(i, x, y, 1, 0, 1), look(i, x, y, 0, 1, 1), look(i, x, y, 1, 1, 1.4), look(i, x, y, -1, 1, 1.4));
  return d;
}

/** The spot of part `k` with room round it, near where the kit pointed. */
function spot(map, k, l) {
  const d = depths(map, k), { W, H } = map, enough = Math.max(W, H) * 0.035;
  let best = null, most = -Infinity;
  for (let i = 0; i < d.length; i++) if (d[i] >= 1) { const x = i % W, y = (i / W) | 0, score = Math.min(d[i], enough) * 3 - Math.hypot(x - l.x / 100 * W, y - l.y / 100 * H) * 0.12; if (score > most) { most = score; best = { x: +((x + 0.5) / W * 100).toFixed(1), y: +((y + 0.5) / H * 100).toFixed(1) }; } }
  return best;
}

/** How far point `p` is from the line a to b. */
const off = (p, a, b) => { const x = b.x - a.x, y = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1))); return Math.hypot(p.x - a.x - x * t, p.y - a.y - y * t); };
const crosses = (a, b, c, d) => { const side = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0; };

/**
 * The labels of one drawn view, with better dots and places. `image` is the view on the night colour, `LONG` cells long.
 * `fixed(name)` says what the spec chose itself: { at, put }.
 */
export function nameView(image, labels, fixed) {
  const map = cells(image, labels), { W, H } = map;
  const out = labels.map((l, k) => { const { put, ...rest } = l; return { ...rest, ...(fixed(l.name).at ? {} : spot(map, k, l)), ...(fixed(l.name).put ? { put } : {}) }; });
  // Everything below is in percent of the picture with its room round it, as the app shows it.
  const wide = 1 - 2 * ROOM.x, tall = 1 - 2 * ROOM.y, dots = out.map(l => ({ x: ROOM.x * 100 + l.x * wide, y: ROOM.y * 100 + l.y * tall })), shape = (W / wide) / (H / tall);
  // Half the height of a name. A long flat picture is only a few names high on a phone.
  const HIGH = Math.max(4.2, 3.2 * shape);
  const covered = (k, x, y) => {
    const w = half(out[k].name); let n = 0, all = 0;
    for (let i = -4; i <= 4; i++) for (let j = -1; j <= 1; j++) {
      const u = Math.floor(((x + i / 4 * w) / 100 - ROOM.x) / wide * W), v = Math.floor(((y + j * HIGH * 0.8) / 100 - ROOM.y) / tall * H), c = u < 0 || v < 0 || u >= W || v >= H ? -1 : map.at[u + v * W];
      all++; n += c === -1 ? 0 : c === k ? 0.45 : c === -2 ? 0.55 : 1;
    }
    return n / all;
  };
  const spots = out.map((l, k) => {
    if (l.put) return [{ x: ROOM.x * 100 + l.put.x * wide, y: ROOM.y * 100 + l.put.y * tall, cost: 0 }];
    const w = half(l.name), list = [];
    for (let y = Math.max(5, HIGH); y <= 100 - Math.max(5, HIGH); y += 2.5) for (let x = w + 0.5; x <= 99.5 - w; x += 2) {
      const dx = Math.max(0, Math.abs(dots[k].x - x) - w) * Math.max(1, shape), dy = Math.max(0, Math.abs(dots[k].y - y) - HIGH) * Math.max(1, 1 / shape), far = Math.hypot(dx, dy);
      if (far < 3.5) continue;
      const hides = dots.filter(d => Math.abs(d.x - x) < w + 1.5 && Math.abs(d.y - y) < HIGH + 1.5).length;
      const past = dots.filter((d, i) => i !== k && off(d, { x, y }, dots[k]) < 2).length;
      list.push({ x, y, cost: covered(k, x, y) * 60 + hides * 200 + past * 50 + far * 1.1 });
    }
    return list.sort((a, b) => a.cost - b.cost).slice(0, 420);
  });
  const now = spots.map(s => s[0]);
  const clash = (k, p) => now.reduce((sum, q, i) => {
    if (i === k || !q) return sum;
    const a = half(out[k].name), b = half(out[i].name), over = Math.abs(p.x - q.x) < a + b + 1 && Math.abs(p.y - q.y) < 2 * HIGH;
    const under = (from, to, box, w) => [0.2, 0.4, 0.6, 0.8, 1].some(t => Math.abs(from.x + (to.x - from.x) * t - box.x) < w + 0.5 && Math.abs(from.y + (to.y - from.y) * t - box.y) < HIGH);
    return sum + (over ? 400 : 0) + (crosses(p, dots[k], q, dots[i]) ? 45 : 0) + (under(q, dots[i], p, a) ? 60 : 0) + (under(p, dots[k], q, b) ? 60 : 0);
  }, 0);
  for (let round = 0, moved = true; round < 8 && moved; round++) {
    moved = false;
    spots.forEach((list, k) => {
      let best = now[k], cost = best.cost + clash(k, best);
      for (const p of list) { if (p.cost >= cost) break; const c = p.cost + clash(k, p); if (c < cost - 0.01) { cost = c; best = p; } }
      if (best !== now[k]) { now[k] = best; moved = true; }
    });
  }
  return out.map((l, k) => ({ ...l, put: l.put ?? { x: +((now[k].x / 100 - ROOM.x) / wide * 100).toFixed(1), y: +((now[k].y / 100 - ROOM.y) / tall * 100).toFixed(1) } }));
}

/** The size to draw a view at for `nameView`. */
export const nameSize = ({ width, height }, k = 1) => ({ mode: width > height ? 'width' : 'height', value: LONG * k });

/**
 * What the child sees of each part, traced from the colours of the drawn view. For a view with a part that is a mark painted on a
 * piece, whose shape the model does not know. `box` is the drawing's own frame.
 */
export function tracedAreas(image, labels, box) {
  const { W, H, at } = cells(image, labels), k = box[2] / W, spot = ([x, y]) => `${(box[0] + x * k).toFixed(1)} ${(box[1] + y * k).toFixed(1)}`;
  return labels.map((l, i) => ({ ...l, area: contour(o => (at[o] === i ? 0.5 : -0.5), W, H, 0.6, 8).map(r => `M${r.map(spot).join('L')}Z`).join('') }));
}
