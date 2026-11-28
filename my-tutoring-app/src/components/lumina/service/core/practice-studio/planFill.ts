/**
 * The fill half of a studio plan (`studioPlan.ts`): a problem's values put into the `{{name}}` tokens and the
 * `{"$use": world name}` displays. Pure, with no kit import, so the tester can draw a plan's screens in the browser
 * (`studioPlan.ts` imports the author loop and the model client, and cannot load there).
 */
import type { StudioPlan } from './studioPlan';

type Args = Record<string, unknown>;
type Param = number | string;

const WHOLE = /^\{\{(\w+)\}\}$/;
const TOKEN = /\{\{(\w+)\}\}/g;

function param(params: Record<string, Param>, name: string): Param {
  if (!(name in params)) throw new Error(`no value for {{${name}}}`);
  return params[name];
}

/** A world display with a step's overrides: parts by id (null drops a field, so `min: null, max: null` fixes a part), then any other field. */
function useDisplay(base: Args, over: Args): Args {
  const { parts, ...rest } = over;
  const out: Args = { ...base };
  if (parts && typeof parts === 'object') {
    const changes = parts as Record<string, Args>;
    for (const id of Object.keys(changes)) if (!(Array.isArray(base.parts) && base.parts.some(p => (p as Args).id === id))) throw new Error(`the world display has no part "${id}"`);
    out.parts = (Array.isArray(base.parts) ? base.parts : []).map(p => {
      const part = { ...(p as Args) }, change = changes[String(part.id)];
      for (const [k, v] of Object.entries(change ?? {})) { if (v === null) delete part[k]; else part[k] = v; }
      return part;
    });
  }
  for (const [k, v] of Object.entries(rest)) { if (v === null) delete out[k]; else out[k] = v; }
  return out;
}

export function fill(v: unknown, params: Record<string, Param>, world: Record<string, Args>): unknown {
  if (typeof v === 'string') {
    const whole = WHOLE.exec(v);
    return whole ? param(params, whole[1]) : v.replace(TOKEN, (_m, k: string) => String(param(params, k)));
  }
  if (Array.isArray(v)) return v.map(x => fill(x, params, world));
  if (v && typeof v === 'object') {
    const o = v as Args;
    if (typeof o.$use === 'string') {
      const base = world[o.$use];
      if (!base) throw new Error(`no world display "${o.$use}"`);
      const { $use: _name, ...over } = o;
      return useDisplay(fill(base, params, world) as Args, fill(over, params, world) as Args);
    }
    return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, fill(x, params, world)]));
  }
  return v;
}

/** One screen per step of one problem, for a preview: the prompt and what the child sees (what is shown, else the board, else the cards). */
export function planScreens(plan: StudioPlan, problem: number): Array<{ role: string; surface: string; prompt: string; displays: unknown[] }> {
  const params = plan.problems[problem];
  if (!params) return [];
  return plan.steps.map(step => {
    const draft = fill(step.draft, params, plan.world) as Args;
    const shown = Array.isArray(draft.stimulus) ? draft.stimulus : [];
    const options = (Array.isArray(draft.options) ? draft.options : []) as Args[];
    return { role: step.role, surface: String(draft.surface ?? ''), prompt: String(draft.prompt ?? ''), displays: shown.length ? shown : draft.board ? [draft.board] : options.map(o => o?.display).filter(Boolean) };
  });
}
