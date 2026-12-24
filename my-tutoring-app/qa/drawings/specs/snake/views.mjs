/** The parts and the inside of the snake. */
import { bones, evenly, named, skull } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';
import { sub, unit } from '../../kit/solids.mjs';

export const views = {
  topics: ["snake"],
  whole: { says: "A snake has no legs. It slides." },
  parts: {
    says: "The tongue smells the air.",
    shows: [
      { name: 'Head', hue: 'amber', of: ['head', 'mouth'], tells: "Its mouth opens very wide." },
      { name: 'Tongue', hue: 'pink', of: ['tongue'], tells: "It smells the air." },
      { name: 'Body', hue: 'blue', of: [(n, p, u) => n === 'body' && u < 0.8], tells: "It is one long, strong muscle." },
      { name: 'Tail', hue: 'cyan', of: ['body'], tells: "It is thin at the end." },
    ],
  },
  inside: {
    says: "A snake has more than a hundred pairs of ribs. They help it bend and slide.",
    build: (body) => {
      const b = new Body(), P = evenly(named(body, 'body')[0].pts, 120), n = P.length;
      P.forEach((p, i) => {
        if (i < 5 || i > n - 3) return;
        const d = unit(sub(P[Math.min(n - 1, i + 1)], P[i - 1])), side = unit([-d[2], 0, d[0]]), r = p[3];
        b.tube('backbone', [[p[0], p[1] + r * 0.42, p[2], Math.max(0.0085, r * 0.17), Math.max(0.0085, r * 0.17)]], { k: 0.003 }); if (i % 2 && i < n * 0.88) for (const s of [1, -1]) b.tube('ribs', Array.from({ length: 6 }, (_, j) => { const a = 0.3 + (2.3 * j) / 5; return [p[0] + side[0] * s * r * 0.8 * Math.sin(a) + d[0] * 0.01 * j / 5, p[1] + r * (0.05 + 0.7 * Math.cos(a) * 0.8), p[2] + side[2] * s * r * 0.8 * Math.sin(a) + d[2] * 0.01 * j / 5, Math.max(0.0032, r * 0.052), Math.max(0.0032, r * 0.052)]; }), { k: 0.001, steps: 2 });
      });
      const run = (name, a, c, k) => b.tube(name, P.slice(Math.round(a * n), Math.round(c * n)).map((p, i, l) => { const g = 0.3 + 0.7 * Math.sin(Math.PI * i / (l.length - 1)); return [p[0], p[1] - p[3] * 0.1, p[2], p[3] * k * g, p[3] * k * g]; }), { k: 0.004, steps: 2 });
      run('heart', 0.17, 0.22, 0.42); run('lungs', 0.24, 0.42, 0.34); run('tummy', 0.45, 0.62, 0.44);
      skull(b, body, ['head'], { fit: 0.78 }); return b;
    },
    shows: bones({ skull: { tells: 'It opens very wide.' }, back: { of: ['backbone'], tells: 'It bends all the way along.' }, lungs: { name: 'Long lung', hue: 'blue', of: ['lungs'], tells: 'It is long and thin.' }, ribs: { of: ['ribs'], tells: 'They push to help it slide.' }, tummy: { tells: 'It stretches for a big meal.' }, heart: { tells: 'It is near the head.' }, tail: null, legs: null }),
  },
};
