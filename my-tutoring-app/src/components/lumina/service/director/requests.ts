import type { MoveRequest, PrepareRequest } from './director';
import type { DirectorActivity } from './plan';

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
