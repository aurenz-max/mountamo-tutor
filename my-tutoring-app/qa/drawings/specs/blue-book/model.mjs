/** A blue book. */
import { shutBook } from '../../kit/everyday.mjs';
import { Laid, starOf } from '../../kit/laid.mjs';

export const view = { from: [-2.6, 3.4, 9], to: [1, 1.4, 0], fov: 22, size: 900 };

export function build() { const m = new Laid(); shutBook(m, '#1d62c0', '#124386', starOf(1.16, 1.75, 0.5)); return m; }
