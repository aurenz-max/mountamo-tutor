/** Language arts scopes, one file per grade beside this one. */
import type { MisconceptionScope } from '../types';
import { LITERACY_G1 } from './literacyG1';
import { LITERACY_G2 } from './literacyG2';
import { LITERACY_G3 } from './literacyG3';

export const LITERACY_SCOPES: readonly MisconceptionScope[] = [LITERACY_G1, LITERACY_G2, LITERACY_G3];
