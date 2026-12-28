import type { MoveRequest, PrepareRequest, SpokenAnswerRequest } from './director';
import type { DirectorActivity } from './plan';
import type { LinesRequest, PieceRequest } from './beta/tutorAgent';

const str = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;

function validActivities(v: unknown): v is DirectorActivity[] {
  return Array.isArray(v) && v.length >= 1 && v.length <= 20 && v.every(a => a && typeof a === 'object'
    && str(a.id, 200) && a.id && str(a.kind, 80) && str(a.title, 300) && str(a.content, 6000) && typeof a.task === 'boolean');
}

export function validPrepareRequest(v: unknown): v is PrepareRequest {
  const r = v as Partial<PrepareRequest>;
  return !!r && str(r.topic, 500) && str(r.gradeLevel, 40) && validActivities(r.activities)
    && (r.stage === undefined || (!!r.stage && str(r.stage.thing, 80) && Array.isArray(r.stage.parts) && r.stage.parts.length <= 12
      && r.stage.parts.every(x => x && str(x.name, 60) && str(x.tells, 200))));
}

export function validMoveRequest(v: unknown): v is MoveRequest {
  const r = v as Partial<MoveRequest>;
  return !!r && str(r.topic, 500) && validActivities(r.activities) && str(r.activityId, 200) && str(r.said, 1000)
    && Array.isArray(r.recent) && r.recent.length <= 20 && r.recent.every(x => str(x, 600))
    && (r.pickedWonder === undefined || str(r.pickedWonder, 400))
    && (r.choices === undefined || (Array.isArray(r.choices) && r.choices.length <= 6 && r.choices.every(c => c && str(c.activityId, 200) && str(c.label, 200))))
    && (r.waiting === undefined || (!!r.waiting && str(r.waiting.ask, 400) && str(r.waiting.teach, 400) && str(r.waiting.part, 80)));
}

/** The beta tutor's piece request (`beta/tutorAgent.ts`). */
export function validPieceRequest(v: unknown): v is PieceRequest {
  const r = v as Partial<PieceRequest>;
  return !!r && str(r.topic, 500) && str(r.gradeLevel, 40) && !!r.objective && str(r.objective.id, 200) && str(r.objective.text, 600)
    && Array.isArray(r.others) && r.others.length <= 10 && r.others.every(o => str(o, 600))
    && Array.isArray(r.tried) && r.tried.length <= 10 && r.tried.every(t => t && str(t.componentId, 80) && str(t.evalMode, 80) && str(t.title, 200)
      && (t.result === null || t.result === 'right' || t.result === 'miss'))
    && Array.isArray(r.recent) && r.recent.length <= 20 && r.recent.every(x => str(x, 600))
    && (r.quick === undefined || typeof r.quick === 'boolean')
    && (r.avoid === undefined || (Array.isArray(r.avoid) && r.avoid.length <= 10 && r.avoid.every(x => str(x, 80))));
}

/** The beta tutor's lines request: Pip's lines for a built piece. */
export function validLinesRequest(v: unknown): v is LinesRequest {
  const r = v as Partial<LinesRequest>;
  return !!r && str(r.topic, 500) && str(r.gradeLevel, 40) && !!r.objective && str(r.objective.id, 200) && str(r.objective.text, 600)
    && !!r.piece && str(r.piece.componentId, 80) && str(r.piece.evalMode, 80) && str(r.piece.title, 200) && str(r.piece.intent, 600)
    && str(r.content, 6000) && (r.afterMiss === undefined || typeof r.afterMiss === 'boolean');
}

/** A spoken answer under the lesson director (`replyToSpokenAnswer`). */
export function validSpokenAnswerRequest(v: unknown): v is SpokenAnswerRequest {
  const r = v as Partial<SpokenAnswerRequest>;
  return !!r && (r.gradeLevel === undefined || str(r.gradeLevel, 80)) && str(r.task, 1500) && str(r.heard, 2000) && (r.expectedAnswer === undefined || str(r.expectedAnswer, 2000));
}
