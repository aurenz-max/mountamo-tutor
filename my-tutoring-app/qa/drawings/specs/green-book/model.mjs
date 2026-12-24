/** A green book. */
import { smooth } from '../../kit/shapes.mjs';
import { shutBook } from '../../kit/everyday.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-2.6, 3.4, 9], to: [1, 1.4, 0], fov: 22, size: 900 };

export function build() { const m = new Laid(); shutBook(m, '#238a3e', '#155c28', smooth([[1.16, 2.35], [1.5, 1.95], [1.5, 1.5], [1.2, 1.2], [1.12, 1.2], [0.82, 1.5], [0.82, 1.95]], 40, true)); return m; }
