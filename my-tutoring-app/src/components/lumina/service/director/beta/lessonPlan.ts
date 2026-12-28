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
import { CANVAS_PREFIX, ONLY_MODE, pieceModes, type PieceChoice } from './pieces';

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
        const asked = String(config.targetEvalMode ?? '').split('|').filter(m => allowed.some(a => a.evalMode === m));
        evalMode = asked.length ? asked.join('|') : allowed.slice().sort((a, b) => a.beta - b.beta)[0].evalMode;
      }
    }
    if (seen.has(componentId)) return;
    seen.add(componentId);
    out.push({ id: `plan-${out.length + 1}`, objectiveId: objective.id, componentId, evalMode, title: item.title, intent: item.intent, config, why: 'planned' });
  };
  (manifest.objectiveBlocks ?? []).forEach((b, i) => (b.components ?? []).forEach(c => add(c, objectiveOf(objectives, b.objectiveId, i))));
  if (manifest.finalAssessment) add(manifest.finalAssessment, objectives[objectives.length - 1]);
  return out;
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
 * else the choice or the first one planned, which is then waited for.
 */
export function bringNext(pool: readonly PlannedPiece[], state: (id: string) => PieceState, objectiveId: string, chosen?: string): PlannedPiece | undefined {
  const left = pool.filter(p => p.objectiveId === objectiveId && !['used', 'failed'].includes(state(p.id)));
  const pick = left.find(p => p.id === chosen);
  return (pick && state(pick.id) === 'ready' ? pick : undefined) ?? left.find(p => state(p.id) === 'ready') ?? pick
    ?? left.find(p => state(p.id) === 'building') ?? left[0];
}
