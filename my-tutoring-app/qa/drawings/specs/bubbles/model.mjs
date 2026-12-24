/** Soap bubbles in the air: thin and clear, with a bright rim and shines. */
import { oval, linear, mix } from '../../kit/shapes.mjs';
import { Laid, facing, arc } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.4, side: 0.3 }), ground = false;

export function build() {
  const m = new Laid(), rim = linear('#1583d0'), mid = linear('#8ed0f0'), pink = linear('#d86cc4'), white = { color: '#ffffff', glow: 1, gloss: 0 };
  m.part('bubbles', () => { for (const [x, y, z, R] of [[-0.35, 0.3, 0, 1.0], [1.05, -0.55, 0.3, 0.68], [-0.95, -1.05, 0.4, 0.5], [1.0, 0.95, -0.2, 0.42], [0.2, -1.2, 0.5, 0.27], [-1.45, 1.05, 0, 0.27], [1.55, 0.35, 0.2, 0.17]]) {
    const skin = ([X, Y, Z]) => { const q = Math.min(1, Math.hypot(X - x, Y - y) / R); return mix(mid, mix(rim, pink, Math.max(0, Math.sin(Math.atan2(Y - y, X - x) * 1.5 + 1)) * 0.85), q ** 3); };
    oval(m, [x, y, z], [R, R, R], { color: '#8ed0f0', gloss: 0.05, glow: 0.3, skin }, { n: 44, rows: 24, noShadow: true });
    const c = [x, y, z + R], bow = (a0, a1, r0, r1) => m.flat([...arc(x, y, R * r1, a0, a1, 16), ...arc(x, y, R * r0, a1, a0, 16)], c[2], white); bow(115, 165, 0.72, 0.84); bow(100, 107, 0.72, 0.84); bow(-60, -25, 0.8, 0.86);
  } });
  return m;
}
