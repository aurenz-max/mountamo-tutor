/**
 * Lever Lab's boss (`components/live-activity/boss.ts`): each open build is one item, judged in code on "I'm done!".
 * The card is `leverLab.card.ts`; the build is `LeverBuild.tsx`, the judge `leverLabBuild.ts`.
 */
import type { LeverLabData } from './LeverLab';
import { bossAssignment, defineBoss } from '../../../components/live-activity/boss';
import type { DriverInput } from '../../../components/live-activity/liveJourneySpec';
import { leverLabCard, type LeverLabMiss } from './leverLab.card';
import { LEVER_BUILD_MODES, type LeverBuildChallenge } from './leverLabBuild';
import { fulcrumTarget, leverRightPlan, leverWrongPlan, seatTarget, spotTarget, trayTarget, type LeverPlan } from './leverLabWorkspace';

/** Reject a lab with no open builds (an older sandbox payload has nothing to judge). */
export function validateLeverLabData(value: unknown): LeverLabData & { challenges: LeverBuildChallenge[] } {
  const d = value as LeverLabData;
  const items = Array.isArray(d?.challenges) ? d.challenges : [];
  if (!d || typeof d.title !== 'string' || !d.title.trim() || !items.length
    || new Set(items.map(c => c?.id)).size !== items.length
    || !items.every(c => (LEVER_BUILD_MODES as readonly string[]).includes(c?.type) && typeof c.instruction === 'string' && c.instruction.trim()))
    throw new Error('Generated lever lab has invalid lesson content.');
  for (const c of items) leverRightPlan(c, items);
  return d as LeverLabData & { challenges: LeverBuildChallenge[] };
}

function taps(plan: LeverPlan): DriverInput[] {
  const seats = (plan.seats ?? []).flatMap(k => [{ type: 'touch' as const, target: trayTarget(k.weight) }, { type: 'touch' as const, target: seatTarget(k.seat) }]);
  const lift = plan.fulcrum !== undefined ? [{ type: 'touch' as const, target: fulcrumTarget(plan.fulcrum) }, { type: 'touch' as const, target: spotTarget(plan.pusherAt!) }] : [];
  return [...seats, ...lift, { type: 'choose', label: 'I\'m done!' }];
}

export const leverLabBoss = defineBoss<LeverLabData & { challenges: LeverBuildChallenge[] }, LeverBuildChallenge, LeverLabMiss>({
  card: leverLabCard,
  validate: validateLeverLabData,
  items: d => d.challenges,
  ask: c => c.instruction,
  // A build the activity checks: no key reaches the tutor.
  assignment: c => bossAssignment(c.id, c.instruction, null),
  drive: {
    component: 'primitives/visual-primitives/engineering/LeverBuild.tsx',
    instanceId: 'lever-lab',
    defaults: { grade: 'Kindergarten', mode: 'build_balance', topic: 'Seesaws and levers' },
    mounted: '[data-build-scene]',
    play: (right, c, ctx) => [
      // Try again keeps the build, so a right build after a miss starts from an empty bar.
      ...(Number(ctx.demand?.piecesPlaced ?? 0) > 0 ? [{ type: 'choose' as const, label: 'Start over' }] : []),
      ...taps(right ? leverRightPlan(c, (ctx.data as { challenges: LeverBuildChallenge[] }).challenges) : leverWrongPlan(c)),
    ],
  },
});
