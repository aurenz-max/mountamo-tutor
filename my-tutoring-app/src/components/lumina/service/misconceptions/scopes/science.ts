/** Science scopes, one file per grade beside this one. */
import type { MisconceptionScope } from '../types';
import { SCIENCE_G1 } from './scienceG1';
import { SCIENCE_G2 } from './scienceG2';
import { SCIENCE_G3 } from './scienceG3';
import { SCIENCE_G4 } from './scienceG4';

export const SCIENCE_SCOPES: readonly MisconceptionScope[] = [SCIENCE_G1, SCIENCE_G2, SCIENCE_G3, SCIENCE_G4];
