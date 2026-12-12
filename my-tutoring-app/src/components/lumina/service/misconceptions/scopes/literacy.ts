/** Language arts scopes, one file per grade beside this one. */
import type { MisconceptionScope } from '../types';
import { LITERACY_G1 } from './literacyG1';
import { LITERACY_G2 } from './literacyG2';
import { LITERACY_G3 } from './literacyG3';
import { LITERACY_G4 } from './literacyG4';
import { LITERACY_G5 } from './literacyG5';

export const LITERACY_SCOPES: readonly MisconceptionScope[] = [LITERACY_G1, LITERACY_G2, LITERACY_G3, LITERACY_G4, LITERACY_G5];
