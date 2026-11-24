import 'server-only';

/**
 * Canvas retrieval for the manifest (USER 2026-11-11). The library will hold far more canvases than the curator can read
 * in one catalog line, and a generic "agent-canvas: ESSENTIAL for [list]" entry lost to named specialists. So before the
 * manifest call, code filters the library by grade and one flash-lite call matches the rest against the lesson's
 * objectives. Each match is then shown to the curator as its own catalog entry (`canvas:<id>`, built in
 * `gemini-manifest.ts`), and the curator's pick of that entry IS the canvas: the generator loads it by id.
 *
 * Pilot canvases (passed `canvas-check`, not promoted) join the pool only for a pilot student (`pilotVotes.ts`).
 *
 * Studio plans (USER 2026-11-23) ride the same call: a practice-studio session written and checked offline is matched to
 * an objective the same way and shown to the curator as `plan:<id>`, so lessons have one matcher for prebuilt practice.
 *
 * Failsafe: an enhancement, never a gate. No key, an error or the time budget returns no offers, and the lesson is built
 * from the specialists alone.
 */
import { Type, type Schema } from '@google/genai';
import { ai } from '../../geminiClient';
import { CANVAS_LIBRARY, type CanvasLibraryEntry } from './library';
import { CANVAS_PILOT } from './library/pilot';
import { heldCanvasIds, isPilotStudent } from './pilotVotes';
import { STUDIO_PLANS } from '../practice-studio/plans';
import type { StudioPlan } from '../practice-studio/studioPlan';

export interface CanvasOffer {
  entry: CanvasLibraryEntry;
  /** A pilot canvas: not promoted; the lesson shows the vote when it finishes. */
  pilot: boolean;
  /** The lesson objectives it matched. */
  objectiveIds: string[];
}

/** A studio plan matched to objectives: the curator sees it as `plan:<id>`, practice-studio fills it with no author call. */
export interface PlanOffer { plan: StudioPlan; objectiveIds: string[] }
export interface PracticeOffers { canvases: CanvasOffer[]; plans: PlanOffer[] }
const NONE: PracticeOffers = { canvases: [], plans: [] };
/** The id a plan has in the matching call and in the catalog, apart from canvas ids. */
export const PLAN_PREFIX = 'plan:';

/** At most this many canvases offered per objective. */
const PER_OBJECTIVE = 2;
const TIMEOUT_MS = 6000;

const BANDS: Record<string, string[]> = {
  toddler: ['K'], preschool: ['K'], kindergarten: ['K'],
  elementary: ['1', '2', '3', '4', '5'], 'middle-school': ['6', '7', '8'], 'high-school': ['9', '10', '11', '12'],
};

/** The library grade labels an objective is at: its own grade when it has one, else the lesson's band. Null = any. */
export function gradesFor(grade?: string | null, gradeLevel?: string | null): string[] | null {
  const g = grade?.trim().toUpperCase();
  if (g) {
    if (g === 'K' || g.startsWith('KIND')) return ['K'];
    const n = g.match(/\d+/)?.[0];
    if (n) return [String(Number(n))];
  }
  return BANDS[(gradeLevel ?? '').trim().toLowerCase()] ?? null;
}

/** The pool a lesson may draw from: the library, plus unheld pilot canvases for a pilot student. */
export function canvasPool(studentId?: string | null): Array<{ entry: CanvasLibraryEntry; pilot: boolean }> {
  const promoted = new Set(CANVAS_LIBRARY.map(c => c.id));
  const pool = CANVAS_LIBRARY.map(entry => ({ entry, pilot: false }));
  if (isPilotStudent(studentId)) {
    const held = heldCanvasIds();
    for (const entry of CANVAS_PILOT) if (!promoted.has(entry.id) && !held.has(entry.id)) pool.push({ entry, pilot: true });
  }
  return pool;
}

/** One canvas as a line a selecting model reads: its grades and tags, then the summary. */
export const canvasLine = (c: CanvasLibraryEntry): string =>
  `- ${c.id} (grades ${c.grades.join(', ')}; ${c.subject.toLowerCase().replace('_', ' ')}; the learner will ${c.action.join(' and ')}; models ${c.mechanism}): ${c.summary}${c.knows ? ` Practice: the learner already knows ${c.knows} and applies it here.` : ''}`;

/** One studio plan as a line a selecting model reads. */
export const planLine = (p: StudioPlan): string =>
  `- ${PLAN_PREFIX}${p.id} (grades ${p.serves.grades.join(', ')}; a practice session): ${p.serves.objective}. The learner works one model through the session: ${p.idea}`;

/** Find a library or pilot canvas by id, for the generator. Pilot entries are found for any student: the gate is the offer. */
export function findCanvas(id: string): { entry: CanvasLibraryEntry; pilot: boolean } | null {
  const lib = CANVAS_LIBRARY.find(c => c.id === id);
  if (lib) return { entry: lib, pilot: false };
  const pilot = CANVAS_PILOT.find(c => c.id === id);
  return pilot ? { entry: pilot, pilot: true } : null;
}

export async function practiceCandidates(ask: {
  topic: string;
  gradeLevel?: string;
  objectives?: Array<{ id: string; text: string; grade?: string }>;
  studentId?: string | null;
}, plans: readonly StudioPlan[] = STUDIO_PLANS): Promise<PracticeOffers> {
  const pool = canvasPool(ask.studentId);
  const objectives = ask.objectives?.length ? ask.objectives : [{ id: 'topic', text: ask.topic }];
  // Code filters by grade; the model only reads skills.
  const fits = (grades: string[], o: { grade?: string }) => { const at = gradesFor(o.grade, ask.gradeLevel); return !at || grades.some(g => at.includes(g.toUpperCase())); };
  const eligible = objectives.map(o => pool.filter(p => fits(p.entry.grades, o)));
  const eligiblePlans = objectives.map(o => plans.filter(p => fits(p.serves.grades, o)));
  const union = Array.from(new Map(eligible.flat().map(p => [p.entry.id, p])).values());
  const planUnion = Array.from(new Map(eligiblePlans.flat().map(p => [p.id, p])).values());
  if (!union.length && !planUnion.length) return NONE;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      matches: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            objective: { type: Type.INTEGER, description: 'The objective number.' },
            canvases: { type: Type.ARRAY, items: { type: Type.STRING, enum: [...union.map(p => p.entry.id), ...planUnion.map(p => `${PLAN_PREFIX}${p.id}`)] }, description: 'Canvas and practice session ids that practise this objective, best first. Empty when none does.' },
          },
          required: ['objective', 'canvases'],
        },
      },
    },
    required: ['matches'],
  };
  const prompt = `A lesson is being planned. For each objective, list the hands-on canvases and practice sessions whose activity practises that objective's skill: working through it must be doing what the objective asks, at this level. One on the same topic that practises a different skill is not a match. Most objectives match none; answer an empty list for those.

Lesson topic: ${ask.topic}

Objectives:
${objectives.map((o, i) => `${i + 1}. ${o.text}${o.grade ? ` (grade ${o.grade})` : ''}`).join('\n')}

${union.length ? `Canvases:\n${union.map(p => canvasLine(p.entry)).join('\n')}\n` : ''}${planUnion.length ? `Practice sessions:\n${planUnion.map(planLine).join('\n')}` : ''}`;

  try {
    const call = ai.models.generateContent({ model: 'gemini-flash-lite-latest', contents: prompt, config: { responseMimeType: 'application/json', responseSchema: schema } });
    const timeout = new Promise<null>(r => setTimeout(() => r(null), TIMEOUT_MS));
    const response = await Promise.race([call, timeout]);
    if (!response) { console.warn('[canvasCandidates] timed out; no canvas offers'); return NONE; }
    const parsed = JSON.parse(response.text ?? '{}') as { matches?: Array<{ objective?: number; canvases?: string[] }> };
    const offers = new Map<string, CanvasOffer>(), planOffers = new Map<string, PlanOffer>();
    for (const m of parsed.matches ?? []) {
      const i = (m.objective ?? 0) - 1;
      const o = objectives[i];
      if (!o) continue;
      const allowed = new Map(eligible[i].map(p => [p.entry.id, p]));
      for (const id of (m.canvases ?? []).filter(id => allowed.has(id)).slice(0, PER_OBJECTIVE)) {
        const p = allowed.get(id)!;
        const offer = offers.get(id) ?? { entry: p.entry, pilot: p.pilot, objectiveIds: [] };
        offer.objectiveIds.push(o.id);
        offers.set(id, offer);
      }
      const allowedPlans = new Map(eligiblePlans[i].map(p => [`${PLAN_PREFIX}${p.id}`, p]));
      for (const id of (m.canvases ?? []).filter(id => allowedPlans.has(id)).slice(0, 1)) {
        const plan = allowedPlans.get(id)!;
        const offer = planOffers.get(plan.id) ?? { plan, objectiveIds: [] };
        offer.objectiveIds.push(o.id);
        planOffers.set(plan.id, offer);
      }
    }
    const list = Array.from(offers.values()), plansOffered = Array.from(planOffers.values());
    const said = [...list.map(c => `${c.entry.id}${c.pilot ? ' (pilot)' : ''} -> ${c.objectiveIds.join(',')}`), ...plansOffered.map(p => `${PLAN_PREFIX}${p.plan.id} -> ${p.objectiveIds.join(',')}`)];
    console.log(`[canvasCandidates] ${union.length} canvases and ${planUnion.length} plans eligible, offered: ${said.join('; ') || 'none'}`);
    return { canvases: list, plans: plansOffered };
  } catch (e) {
    console.warn('[canvasCandidates] failed; no canvas offers:', e instanceof Error ? e.message : e);
    return NONE;
  }
}
