/** Mathematics scopes, one file per grade beside this one. */
import type { MisconceptionScope } from '../types';
import { MATH_G1 } from './mathG1';
import { MATH_G2 } from './mathG2';
import { MATH_G3 } from './mathG3';
import { MATH_G4 } from './mathG4';
import { MATH_G5 } from './mathG5';

export const MATH_SCOPES: readonly MisconceptionScope[] = [MATH_G1, MATH_G2, MATH_G3, MATH_G4, MATH_G5];
