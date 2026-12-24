/** A wall clock at one. */
import { paint } from '../../kit/materials.mjs';
import { wallClock } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 0.9 }), ground = false;

export function build() { const m = new Laid(); wallClock(m, 1, paint('#c8541e', 0.6)); return m; }
