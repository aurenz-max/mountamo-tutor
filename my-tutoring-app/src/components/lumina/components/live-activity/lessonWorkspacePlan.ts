import type { ExhibitData, OrderedComponent } from '../../types';
import { LIVE_ADAPTERS, isLivePrimitive, type LiveActivityAdapter, type LivePrimitiveId } from './activityContract';
import { pinBindsWorkspace } from './pinnedModes';
import type { LearnerProfile } from '../../service/learner/profile';

export interface LessonWorkspaceItem {
  instanceId: string;
  primitiveId: LivePrimitiveId;
  evalMode: string;
  objectiveId: string;
  planItemId: string;
  guidance: string;
}

/** One mounted primitive a host is deciding about. `pin` is the host's RESOLVED eval-mode pin:
 *  a lesson section's manifest `targetEvalMode`, a Pulse item's resolved `targetEvalMode`. None binds as `mixed`. */
export interface WorkspaceCandidate {
  instanceId: string;
  primitiveId: string;
  pin: unknown;
  objectiveIds: readonly string[];
  data: unknown;
}

/**
 * Whether one mounted primitive reaches the shared teaching workspace. This names no
 * primitive and withholds no mode: a family that binds the workspace (`bindsTeachingWorkspace`)
 * runs every one of its `modes` on it, and the primitive binds when its generated content is
 * what the pin asks for. Every host decides with this, so there is one eligibility rule.
 */
export function workspaceBinding({ instanceId, primitiveId, pin, objectiveIds, data }: WorkspaceCandidate): LessonWorkspaceItem | null {
  if (!isLivePrimitive(primitiveId)) return null;
  const adapter = LIVE_ADAPTERS[primitiveId] as LiveActivityAdapter;
  // No pin means the generator chose freely across the family's modes: that content is `mixed`.
  // A blend (`a|b`) or `mixed` pin binds when every mode it names is one the family binds.
  const mode = typeof pin === 'string' && pin ? pin : 'mixed';
  // A section that spans several objectives (the final knowledge check covers them all) binds under
  // its first, the same objective its unbound mount attributes evaluation to.
  if (!adapter.bindsTeachingWorkspace || !pinBindsWorkspace(primitiveId, adapter.modes, mode)
    || objectiveIds.length === 0) return null;
  try {
    // The family's own mount state counts its askable items, whatever its payload calls them
    // (`challenges`, phonics-blender's `words`); an empty or unaskable pool does not bind. An
    // ungraded teaching surface counts the things it can show (`totalSteps`) instead.
    const opening = adapter.initialState(adapter.validate(data));
    if (!(Number(opening.totalChallenges ?? opening.totalSteps) > 0)) return null;
  } catch { return null; }
  return { instanceId, primitiveId, evalMode: mode, objectiveId: objectiveIds[0], planItemId: instanceId, guidance: adapter.guidance };
}

/**
 * What this child cannot do in one built activity (`service/learner/printCheck.ts`): a sentence per item, empty when it fits them
 * or the activity has no boss to say. Content the activity's own check refuses says nothing here; `workspaceBinding` refuses it.
 */
export function printProblemsOf(primitiveId: string, data: unknown, learner: LearnerProfile): string[] {
  if (!isLivePrimitive(primitiveId)) return [];
  const adapter = LIVE_ADAPTERS[primitiveId] as LiveActivityAdapter;
  try { return adapter.printCheck?.(adapter.validate(data), learner) ?? []; } catch { return []; }
}

/** Each question of a built activity as the child hears it, or none when it has no boss or its content is refused. */
export function activityAsks(primitiveId: string, data: unknown): { id: string; ask: string }[] {
  if (!isLivePrimitive(primitiveId)) return [];
  const adapter = LIVE_ADAPTERS[primitiveId] as LiveActivityAdapter;
  try { return adapter.asks?.(adapter.validate(data)) ?? []; } catch { return []; }
}

/** An activity with this many questions left is still worth the child's time. */
const FEWEST_LEFT = 2;
/**
 * The activity's content without the questions named, or null when it cannot do without them: too few would be left, or its items are
 * not ones that can be taken out. What is left holds only questions that were there before.
 */
export function withoutAsks(primitiveId: string, data: unknown, ids: readonly string[]): unknown | null {
  const before = activityAsks(primitiveId, data);
  if (!ids.length) return data;
  if (!isLivePrimitive(primitiveId)) return null;
  const adapter = LIVE_ADAPTERS[primitiveId] as LiveActivityAdapter;
  const all = (data as { challenges?: { id?: string }[] } | null)?.challenges;
  const cut = adapter.without ? adapter.without(data as never, ids)
    : Array.isArray(all) && ids.every(id => all.some(c => c?.id === id)) ? { ...(data as object), challenges: all.filter(c => !ids.includes(String(c?.id))) } : null;
  if (!cut) return null;
  const left = activityAsks(primitiveId, cut), kept = new Set(before.filter(a => !ids.includes(a.id)).map(a => a.ask));
  return left.length >= FEWEST_LEFT && left.every(a => kept.has(a.ask)) ? cut : null;
}

/**
 * What to do with an activity whose questions `strays` leave the lesson's idea: ask only the others, or refuse it. When they cannot be
 * taken out one by one, it is refused only if they are at least half of what it asks. One rule for every activity.
 */
export function onIdea(primitiveId: string, data: unknown, strays: readonly string[]): { data: unknown } | 'refuse' {
  const asks = activityAsks(primitiveId, data), off = asks.filter(a => strays.includes(a.id)).map(a => a.id);
  if (!off.length) return { data };
  const cut = withoutAsks(primitiveId, data, off);
  if (cut) return { data: cut };
  return off.length * 2 >= asks.length ? 'refuse' : { data };
}

/** Which sections of an ordinary lesson reach the shared teaching workspace. */
export function lessonWorkspaceItems(exhibit: ExhibitData): Map<string, LessonWorkspaceItem> {
  const result = new Map<string, LessonWorkspaceItem>();
  for (const section of exhibit.orderedComponents ?? []) {
    if (section.audience === 'caregiver') continue;
    const manifest = exhibit.manifest?.layout?.find(m => m.instanceId === section.instanceId);
    const binding = workspaceBinding({ instanceId: section.instanceId, primitiveId: section.componentId,
      pin: manifest?.config?.targetEvalMode, objectiveIds: section.objectiveIds ?? manifest?.objectiveIds ?? [], data: section.data });
    if (binding) result.set(section.instanceId, binding);
  }
  return result;
}

/** Explicit null suppresses retired catalog scripts on a migrated surface. */
export function lessonPrimitiveContext(section: OrderedComponent, binding?: LessonWorkspaceItem) {
  return { primitive_type: section.componentId, instance_id: section.instanceId,
    primitive_data: binding ? { ...section.data, teachingGuidance: binding.guidance } : section.data || {},
    ...(binding ? { tutoring: null, owns_opening: true } : {}) };
}
