/** The parts and the inside of the elephant. */
import { backLine, bag, beads, bone, bones, chain, depthGain, evenly, heart, named, outside, ribs, skull, spots } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';
import { add, sub, unit } from '../../kit/solids.mjs';

const mid = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);

export const views = {
  topics: ["elephant"],
  whole: { says: "An elephant is the biggest animal on land." },
  parts: {
    says: "The trunk is a nose that can hold things. The big ears keep it cool.",
    shows: outside({ ear: { tells: 'It flaps to keep cool.' }, nose: { name: 'Trunk', of: ['nose'], tells: 'It breathes, drinks and holds things.' }, tusk: { name: 'Tusk', hue: 'orange', of: ['tusk'], tells: 'It is a very long tooth.' }, feet: null, legs: { of: [/^[LR][FH] (thigh|shoulder|leg|foot|nail)/], tells: 'They hold up a heavy elephant.' }, head: { of: ['head'] } }),
  },
  inside: {
    says: "A trunk has no bones at all. It is all muscle, so it can bend any way.",
    build: (body) => {
      const b = new Body(), T = named(body, 'trunk')[0], at = spots(T), N = named(body, 'nose')[0].pts;
      beads(b, 'backbone', backLine(T, 0.66, [0.02, 0.97]).map(p => [p[0], p[1], p[2]]), 16, { r: 0.03 });
      ribs(b, T, { r: 0.016, n: 12, span: [0.1, 0.72] });
      for (const n of ['LF', 'RF', 'LH', 'RH']) { const top = named(body, `${n} ${n[1] === 'F' ? 'shoulder' : 'thigh'}`)[0].pts, L = named(body, `${n} leg`)[0].pts, z = L[0][2], k = L[Math.round(L.length * (n[1] === 'F' ? 0.42 : 0.08))], f = L.at(-1); if (n[1] === 'F') b.tube('leg bones', [[...top[0].slice(0, 2), z, 0.09, 0.02], [...top[Math.round(top.length / 2)].slice(0, 2), z, 0.05, 0.025]], { k: 0.03 }); chain(b, 'leg bones', [[top[Math.round(top.length / 2)][0], top[Math.round(top.length / 2)][1], z], k.slice(0, 3), [f[0], f[1] + 0.03, f[2]]], 0.036); for (const t of named(body, `${n} nail`)) bone(b, 'leg bones', [f[0], f[1] + 0.02, f[2]], mid(f, t.pts[0], 0.85), 0.014); }
      skull(b, body, ['head'], { fit: 0.72 });
      beads(b, 'tail bones', named(body, 'tail')[0].pts.map(p => [p[0], p[1], p[2], p[3] * 0.4]), 12, { spine: 0 });
      // Rings and long strips of muscle fill the trunk.
      const E = evenly(N, 26); E.slice(1).forEach((p, i) => { const q = E[i], c = mid(p, q, 0.5), r = p[3] * 0.72, d = unit(sub(p, q)); b.tube('muscle', [[...c, r, r * 0.95], [...add(c, d, r * 0.18), r * 0.98, r * 0.93]], { k: 0.002 }); });
      for (const m of body.meshes.filter(q => q.name === 'tusk')) b.meshes.push({ ...m });
      heart(b, at(0.27, -0.35, 0.2).at, 0.15); const g = [0.45, 0.6, 0.74].map(t => at(t, -0.2)); bag(b, 'tummy', g.map((v, i) => [...v.at, v.r * [0.3, 0.5, 0.35][i], v.w * [0.4, 0.6, 0.4][i]]));
      b.gain = depthGain(); return b;
    },
    shows: bones({ heart: { tells: 'It is as heavy as a child.' }, trunk: { name: 'Trunk muscles', hue: 'cyan', of: ['muscle'], tells: 'They bend the trunk every way.' }, tusk: { name: 'Tusk', hue: 'blue', of: ['tusk'], tells: 'It is a very long tooth.' }, ribs: { hue: 'slate', name: 'Bones', of: ['ribs', 'breastbone', 'leg bones', 'tail bones'], tells: 'They are thick and heavy.' }, legs: null, tail: null }),
  },
};
