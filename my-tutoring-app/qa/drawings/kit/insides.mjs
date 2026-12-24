/** Working parts that many everyday things hide: springs, and layers seen where a round thing is cut through its middle. */
import { circle, cross, unit, add, sub, mean } from './solids.mjs';
import { tube } from './shapes.mjs';

/** A coiled spring from a to b. `r` is how wide it is, `wire` how thick. `plain`: a line of one colour, for a bed full of small springs. */
export function coil(m, a, b, r, turns, wire, mat, { plain = false, ...more } = {}) {
  const d = sub(b, a), u = unit(d), v = unit(cross(u, Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), w = cross(u, v), n = Math.round(turns * (plain ? 10 : 16));
  const pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, q = t * turns * 2 * Math.PI; return add(add(add(a, d, t), v, r * Math.cos(q)), w, r * Math.sin(q)); });
  return plain ? m.hose({ pts, r: wire, mat, ...more }) : tube(m, pts, wire, mat, { n: 8, up: u, ...more });
}

/** Round layers cut through the middle, facing the child: [[radius, material, part name], ...], widest first. */
export function layers(m, [x, y, z], rings) {
  rings.forEach(([r, mat, name], i) => m.part(name, () => m.keep({ faces: [{ kind: 'cap', p: circle(r, 96, x, y).map(p => m.point([...p, z + i * 0.004])), holes: [], n: m.dir([0, 0, 1]) }], mat, tag: `layer${i}`, over: rings.slice(0, i).map((_, k) => `layer${k}`), noShadow: true })));
}

/** Cuts solids into parts of their own: `into(place, solid)` names the part each small piece of a picked solid belongs to. */
export function split(m, picked, into) {
  m.solids = m.solids.flatMap((s) => {
    if (!picked(s)) return [s];
    const parts = new Map();
    s.faces.forEach((f, i) => { for (const q of f.quads ?? []) { const part = into(mean(q.p), s); if (!parts.has(part)) parts.set(part, new Map()); const of = parts.get(part); of.set(i, [...(of.get(i) ?? []), q]); } });
    return [...parts].map(([part, faces]) => ({ ...s, part, faces: [...faces].map(([i, quads]) => ({ ...s.faces[i], quads, p: quads[0].p, n: quads[0].n })) }));
  });
  m.solids.forEach((s, i) => { s.id = i; });
  return m;
}
