/** The excavator, to spin. The same model as the drawing, with wider track shoes and without the loose lumps on its load. */
import { built, skinsOfModel } from '../kit/spin.mjs';
import { vertsOf } from '../kit/solids.mjs';
import { build } from '../specs/excavator/model.mjs';

const wide = (s) => { const v = vertsOf(s); return Math.max(...[0, 1, 2].map(i => Math.max(...v.map(p => p[i])) - Math.min(...v.map(p => p[i])))); };
export const skins = () => skinsOfModel(built(() => build({ shoes: 26 })), { leave: (s) => wide(s) < (s.part === 'load' ? 0.6 : 0.06) });
