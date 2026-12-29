import type { MoveRequest, NoteRequest, PrepareRequest, ReadyRequest, SpokenAnswerRequest } from './director';
import type { DirectorActivity } from './plan';
import type { LeaveRequest } from './beta/leave';
import type { NextRequest } from './beta/next';
import type { FitRequest } from './beta/fits';
import type { LinesRequest, PieceRequest } from './beta/tutorAgent';

import { validChild } from '../learner/printCheck';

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
    && (r.pickedWonder === undefined || str(r.pickedWonder, 400)) && (r.handTask === undefined || str(r.handTask, 600))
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
    && (r.want === undefined || str(r.want, 300))
    && (r.quick === undefined || typeof r.quick === 'boolean')
    && (r.avoid === undefined || (Array.isArray(r.avoid) && r.avoid.length <= 30 && r.avoid.every(x => str(x, 80)))) && validChild(r.child);
}

/** The beta tutor's check that a built piece works on its objective (`beta/fits.ts`). */
export function validFitRequest(v: unknown): v is FitRequest {
  const r = v as Partial<FitRequest>;
  return !!r && str(r.topic, 500) && str(r.objective, 600) && str(r.activity, 400) && str(r.tasks, 4000)
    && (r.asks === undefined || Array.isArray(r.asks) && r.asks.length <= 20 && r.asks.every(a => !!a && str(a.id, 200) && str(a.ask, 700)));
}

/** The beta tutor's lines request: Pip's lines for a built piece. */
export function validLinesRequest(v: unknown): v is LinesRequest {
  const r = v as Partial<LinesRequest>;
  return !!r && str(r.topic, 500) && str(r.gradeLevel, 40) && !!r.objective && str(r.objective.id, 200) && str(r.objective.text, 600)
    && !!r.piece && str(r.piece.componentId, 80) && str(r.piece.evalMode, 80) && str(r.piece.title, 200) && str(r.piece.intent, 600) && (r.piece.how === undefined || str(r.piece.how, 600))
    && str(r.content, 6000) && (r.finds === undefined || Array.isArray(r.finds) && r.finds.length <= 30 && r.finds.every(f => str(f, 40))) && (r.afterMiss === undefined || typeof r.afterMiss === 'boolean') && validChild(r.child);
}

/** A spoken answer under the lesson director (`replyToSpokenAnswer`). */
export function validSpokenAnswerRequest(v: unknown): v is SpokenAnswerRequest {
  const r = v as Partial<SpokenAnswerRequest>;
  return !!r && (r.gradeLevel === undefined || str(r.gradeLevel, 80)) && str(r.task, 1500) && str(r.heard, 2000) && (r.last === undefined || typeof r.last === 'boolean') && (r.how === undefined || typeof r.how === 'boolean') && (r.expectedAnswer === undefined || str(r.expectedAnswer, 2000));
}

/** What an activity just told the tutor, to be turned into Pip's line (`sayForNotes`). */
export function validNoteRequest(v: unknown): v is NoteRequest {
  const r = v as Partial<NoteRequest>;
  return !!r && (r.gradeLevel === undefined || str(r.gradeLevel, 80)) && !!r.activity && str(r.activity.kind, 80) && str(r.activity.title, 300)
    && Array.isArray(r.notes) && r.notes.length >= 1 && r.notes.length <= 6 && r.notes.every(n => str(n, 2000))
    && (r.task === undefined || str(r.task, 600))
    && (r.missesInARow === undefined || (typeof r.missesInARow === 'number' && Number.isFinite(r.missesInARow)))
    && (r.answer === undefined || r.answer === 'right' || r.answer === 'wrong')
    && Array.isArray(r.recent) && r.recent.length <= 20 && r.recent.every(x => str(x, 600));
}

/** Pip's lines for the child's next answer (`readyLines`). */
export function validReadyRequest(v: unknown): v is ReadyRequest {
  const r = v as Partial<ReadyRequest>;
  return !!r && (r.gradeLevel === undefined || str(r.gradeLevel, 80)) && !!r.activity && str(r.activity.kind, 80) && str(r.activity.title, 300)
    && str(r.task, 2000) && !!r.task!.trim() && (r.answer === undefined || str(r.answer, 600)) && (r.missed === undefined || str(r.missed, 2000)) && (r.shown === undefined || str(r.shown, 1500))
    && (r.choices === undefined || (Array.isArray(r.choices) && r.choices.length <= 8 && r.choices.every(c => str(c, 80))))
    && Array.isArray(r.recent) && r.recent.length <= 20 && r.recent.every(x => str(x, 600)) && validChild(r.child);
}

/** Whether to stay on the board or move on (`beta/tutorAgent.ts`, `decideLeave`). */
export function validLeaveRequest(v: unknown): v is LeaveRequest {
  const r = v as Partial<LeaveRequest>;
  const list = (x: unknown, n: number) => Array.isArray(x) && x.length <= n && x.every(i => str(i, 600));
  return !!r && str(r.topic, 500) && str(r.gradeLevel, 80) && str(r.objective, 600) && str(r.board, 1000) && list(r.did, 30) && list(r.left, 30)
    && (r.asked === undefined || str(r.asked, 400)) && [r.quietSeconds, r.boardSeconds].every(n => typeof n === 'number' && Number.isFinite(n))
    && (r.next === undefined || str(r.next, 300)) && list(r.recent, 20);
}

/** What comes after a piece (`beta/tutorAgent.ts`, `decideNext`). */
export function validNextRequest(v: unknown): v is NextRequest {
  const r = v as Partial<NextRequest>;
  const list = (x: unknown, n: number) => Array.isArray(x) && x.length <= n && x.every(i => str(i, 600));
  return !!r && str(r.topic, 500) && str(r.gradeLevel, 80) && str(r.objective, 600) && list(r.did, 30) && list(r.recent, 20)
    && Array.isArray(r.tries) && r.tries.length >= 1 && r.tries.length <= 10 && r.tries.every(t => t && str(t.title, 300) && str(t.componentId, 80) && str(t.evalMode, 80)
      && ['right', 'miss', 'left'].includes(t.end))
    && Array.isArray(r.moves) && r.moves.length >= 1 && r.moves.length <= 3 && r.moves.every(m => ['again', 'next', 'back'].includes(m))
    && (r.planned === undefined || [r.planned?.again, r.planned?.next].every(l => Array.isArray(l) && l.length <= 12
      && l.every(p => p && str(p.id, 80) && str(p.objective, 600) && str(p.title, 300) && str(p.what, 300) && typeof p.ready === 'boolean')))
    && (r.upNext === undefined || str(r.upNext, 600))
    && Array.isArray(r.earlier) && r.earlier.length <= 10 && r.earlier.every(e => e && str(e.id, 200) && str(e.text, 600));
}
