/**
 * The beta tutor teaches from a plan of the whole lesson (Chris, 2026-12-28: "merge together the manifest, which goes learning
 * objective to primitive selection, to then go over to the agent driver, so we actually get a wider array of content"). The
 * lesson planner that writes today's lesson mode (`generate-manifest.ts`) picks a varied set of activities for every objective.
 * That set is a pool, never a playlist: the tutor chooses from it after each piece (`next.ts`), and the app builds it ahead in
 * the background. This file is pure and client-safe: it reads the manifest into the pool and picks what to build and bring next.
 */
import type { ComponentDefinition, ExhibitManifest } from '../../../types';
import { UNIVERSAL_CATALOG } from '../../manifest/catalog';
import type { LessonObjective } from '../../manifest/flattenManifest';
import { answersAloud, CANVAS_PREFIX, heardFirst, ONLY_MODE, pieceModes, type PieceChoice } from './pieces';

/** One activity the planner chose, waiting for the tutor. */
export interface PlannedPiece extends PieceChoice {
  id: string;
  objectiveId: string;
  config: Record<string, unknown>;
}

/** The planner's block for an objective: by id, else by place (the planner sometimes renames ids). */
const objectiveOf = (objectives: readonly LessonObjective[], id: string, i: number) => objectives.find(o => o.id === id) ?? objectives[i];

/**
 * The manifest as the tutor's pool, in its teaching order. Only what the session can judge and this child can work is kept, and no
 * activity comes twice: the first planned lesson showed one excavator drawing, then the same one again (12-28).
 */
export function poolFrom(manifest: ExhibitManifest, objectives: readonly LessonObjective[], grade: string, catalog: readonly ComponentDefinition[] = UNIVERSAL_CATALOG): PlannedPiece[] {
  const seen = new Set<string>(), out: PlannedPiece[] = [];
  const add = (item: { componentId: string; title: string; intent: string; config?: object }, objective: LessonObjective | undefined) => {
    if (!objective) return;
    const config = { ...(item.config ?? {}) } as Record<string, unknown>;
    const canvasId = item.componentId === 'agent-canvas' && typeof config.canvasId === 'string' ? config.canvasId : null;
    let componentId = item.componentId, evalMode = ONLY_MODE;
    if (canvasId) componentId = `${CANVAS_PREFIX}${canvasId}`;
    else {
      const allowed = pieceModes(catalog.find(c => c.id === componentId), grade);
      if (!allowed.length) return;
      if (allowed[0].evalMode !== ONLY_MODE) {
        // The planner may blend modes ("a|b"); the ones this child cannot do are taken out.
        // "mixed" is all of them: read as no mode at all it became the easiest one, a tap, and the spoken one was lost (12-28).
        const asked = config.targetEvalMode === 'mixed' ? allowed.map(a => a.evalMode)
          : String(config.targetEvalMode ?? '').split('|').filter(m => allowed.some(a => a.evalMode === m));
        evalMode = asked.length ? asked.join('|') : allowed.slice().sort((a, b) => a.beta - b.beta)[0].evalMode;
      }
    }
    // Finding the parts by hand and then saying their names are two acts, so one activity may come once for each.
    const act = answersAloud(componentId, evalMode, catalog) ? `${componentId} aloud` : componentId;
    if (seen.has(act)) return;
    seen.add(act);
    out.push({ id: `plan-${out.length + 1}`, objectiveId: objective.id, componentId, evalMode, title: item.title, intent: item.intent, config, why: 'planned' });
  };
  (manifest.objectiveBlocks ?? []).forEach((b, i) => (b.components ?? []).forEach(c => add(c, objectiveOf(objectives, b.objectiveId, i))));
  if (manifest.finalAssessment) add(manifest.finalAssessment, objectives[objectives.length - 1]);
  return out;
}

/** The generic spoken activity: any idea a child can answer in a few words, judged by its boss mode. */
export const SPOKEN_PIECE = 'di-spoken-practice';

/**
 * Every lesson holds an activity the child answers aloud (Chris, 12-28: "why would you remove the foundation of my spoken boss
 * modes?"). The planner is asked for one; when it leaves it out, this adds the generic one to the last idea, and returns that
 * block alone so its mode can be resolved. Null when the plan already has one.
 */
export function addSpokenPiece(manifest: ExhibitManifest, objectives: readonly Pick<LessonObjective, 'id' | 'text'>[] = [], catalog: readonly ComponentDefinition[] = UNIVERSAL_CATALOG): ExhibitManifest | null {
  const blocks = manifest.objectiveBlocks ?? [];
  if (!blocks.length || blocks.some(b => (b.components ?? []).some(c => answersAloud(c.componentId, c.config?.targetEvalMode as string | undefined, catalog)))) return null;
  const block = blocks[blocks.length - 1];
  const text = (objectives.find(o => o.id === block.objectiveId) ?? objectives[blocks.length - 1])?.text ?? block.objectiveText;
  const spoken = { componentId: SPOKEN_PIECE, instanceId: `${block.objectiveId}-say-it`, title: 'Say It Out Loud',
    intent: `The child looks at a picture from the lesson and answers aloud in a word or a few words, about: ${text}`, config: {} } as unknown as (typeof block.components)[number];
  block.components = [...(block.components ?? []), spoken];
  return { ...manifest, objectiveBlocks: [{ ...block, components: [spoken] }], finalAssessment: undefined };
}

/** Saying the names of a library drawing's lit parts: made by code at once, on a picture that is right. */
const nameParts = (drawing: string) => {
  const name = drawing.replace(/-/g, ' ');
  return { componentId: 'picture-card', title: `Name the ${name.replace(/\b\w/g, c => c.toUpperCase())} Parts`, intent: `One part of the ${name} lights up and the child says its name.`, config: { targetEvalMode: 'name_part' } };
};

/** When the added activity is naming what a picture shows and the library has the lesson's thing, it is done on that drawing:
 *  stock pictures have no digger's bucket, and the generic activity failed to build (12-28). */
export function nameOnDrawing(added: ExhibitManifest, drawing: string | undefined): void {
  const piece = added.objectiveBlocks?.[0]?.components[0];
  if (drawing && piece?.config?.targetEvalMode === 'say_answer') Object.assign(piece, nameParts(drawing));
}

/** An activity to stand in when the lesson's last spoken one could not be made. Undefined when there is another, or no drawing. */
export function spokenSpare(pool: readonly PlannedPiece[], state: (id: string) => PieceState, failed: PlannedPiece, drawing: string | undefined): PlannedPiece | undefined {
  const aloud = pool.filter(p => answersAloud(p.componentId, p.evalMode));
  if (!drawing || failed.componentId === 'picture-card' || !aloud.includes(failed) || aloud.some(p => p !== failed && state(p.id) !== 'failed')) return undefined;
  return { ...nameParts(drawing), id: `plan-${pool.length + 1}`, objectiveId: failed.objectiveId, evalMode: 'name_part', why: 'the spoken activity could not be made' };
}

export type PieceState = 'waiting' | 'building' | 'ready' | 'failed' | 'used';

/** What to build next: the idea being taught first, then the ideas after it, two ahead before the rest. */
export function buildNext(pool: readonly PlannedPiece[], state: (id: string) => PieceState, openObjectives: readonly string[]): PlannedPiece | undefined {
  const waiting = pool.filter(p => state(p.id) === 'waiting' && openObjectives.includes(p.objectiveId));
  const place = (p: PlannedPiece) => {
    const idea = openObjectives.indexOf(p.objectiveId);
    const nth = pool.filter(x => x.objectiveId === p.objectiveId && state(x.id) !== 'used' && state(x.id) !== 'failed').indexOf(p);
    // The next idea's first piece comes before the third one of this idea.
    return nth + idea * 2;
  };
  return waiting.sort((a, b) => place(a) - place(b))[0];
}

/**
 * The piece to bring for an idea: the tutor's own choice when it is ready, else one that is (the child does not wait for a build),
 * else the choice or the first one planned, which is then waited for. The first activity on an idea is one worked by hand when the
 * plan has one: being asked to say S's sound came before meeting S, because that activity was made first (12-29).
 */
export function bringNext(pool: readonly PlannedPiece[], state: (id: string) => PieceState, objectiveId: string, chosen?: string, first = false, grade = ''): PlannedPiece | undefined {
  const all = heardFirst(pool.filter(p => p.objectiveId === objectiveId && !['used', 'failed'].includes(state(p.id))), grade, !first);
  const byHand = first ? all.filter(p => !answersAloud(p.componentId, p.evalMode)) : [];
  const left = byHand.length ? byHand : all;
  const pick = left.find(p => p.id === chosen);
  return (pick && state(pick.id) === 'ready' ? pick : undefined) ?? left.find(p => state(p.id) === 'ready') ?? pick
    ?? left.find(p => state(p.id) === 'building') ?? left[0];
}
