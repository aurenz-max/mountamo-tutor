/**
 * Lever Lab's open builds on the live tutor's runtime: each challenge is one item, built on the scene and judged in code
 * on "I'm done!" (`judgeBalance`, `judgeLift`). This file names the scene's tap targets, says what the tutor is shown,
 * and works out the builds the journey harness plays. Pure.
 */
import type { WorkspaceScene } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import {
  balanceSeatings, balanceTarget, judgeBalance, judgeLift, seatingKey, sizeWord, LIFT_BAR, SEATS,
  type LeverBuildChallenge, type SeatedKid,
} from './leverLabBuild';

export const seatTarget = (seat: number) => `seat-${seat}`;
export const spotTarget = (spot: number) => `spot-${spot}`;
export const fulcrumTarget = (spot: number) => `fulcrum-${spot}`;
export const trayTarget = (weight: number) => `tray-${weight}`;

export interface LeverWork { placed: readonly SeatedKid[]; fulcrum: number | null; pusherAt: number | null }

/** The learner's build in words: where things are, never whether the bar will move. */
export function describeLeverBuild(c: LeverBuildChallenge, w: LeverWork): string {
  if (c.type === 'build_balance') {
    return w.placed.length
      ? `Seated on the right: ${[...w.placed].sort((a, b) => a.seat - b.seat).map(k => `${sizeWord(k.weight)} (weight ${k.weight}) at seat ${k.seat}`).join(', ')}`
      : 'Nobody seated on the right yet';
  }
  return `Fulcrum ${w.fulcrum === null ? 'not placed' : `at mark ${w.fulcrum}`}; helper ${w.pusherAt === null ? 'not placed' : `at mark ${w.pusherAt}`}`;
}

export function leverScene(c: LeverBuildChallenge, w: LeverWork, judged: boolean): WorkspaceScene {
  const balance = c.type === 'build_balance';
  return {
    objects: [],
    facts: {
      kind: balance ? 'seat kids so the seesaw stays level' : 'place the fulcrum and the helper so the rock comes up',
      onScreen: balance
        ? `a seesaw held still by blocks; on the left ${(c.given ?? []).map(k => `a kid of weight ${k.weight} at seat ${-k.seat}`).join(' and ')}; seats 1 to ${SEATS} on the right; kids of weight ${(c.palette ?? []).join(', ')} to pick from`
        : `a bar held still by blocks, marks 0 to ${LIFT_BAR}; a rock of weight ${c.rockWeight} on mark 0; a helper of weight ${c.pusherWeight}`,
      constraints: balance
        ? 'answered by picking a kid, tapping a seat on the right (tap a kid to take them off), then pressing I\'m done!'
        : 'answered by tapping under the bar for the fulcrum and on the bar for the helper, then pressing I\'m done!',
      learnerWork: describeLeverBuild(c, w),
      piecesPlaced: w.placed.length + (w.fulcrum === null ? 0 : 1) + (w.pusherAt === null ? 0 : 1),
      ...(c.differentFrom ? { rule: 'it must be a different build from the one that worked before' } : {}),
      ...(judged ? {} : { note: 'the blocks hold the bar still until I\'m done! is pressed' }),
    },
  };
}

export interface LeverPlan { seats?: SeatedKid[]; fulcrum?: number; pusherAt?: number }

/** Every build that passes this item, in a stable order (the harness plays the first one that is new). */
function passing(c: LeverBuildChallenge, previous?: LeverPlan): LeverPlan[] {
  if (c.type === 'build_balance') {
    const prev = previous?.seats ? seatingKey(previous.seats) : undefined;
    return balanceSeatings(balanceTarget(c), c.palette ?? [])
      .filter(s => judgeBalance(c.given ?? [], s, prev).pass).map(seats => ({ seats }));
  }
  const out: LeverPlan[] = [];
  for (let f = 1; f < LIFT_BAR; f++) for (let p = f + 1; p <= LIFT_BAR; p++)
    if (judgeLift(c.rockWeight ?? 1, c.pusherWeight ?? 1, { fulcrum: f, pusherAt: p }, previous?.fulcrum)?.pass) out.push({ fulcrum: f, pusherAt: p });
  return out;
}

/** A right build for the harness; one that is new when the item asks for a different way from an earlier one. */
export function leverRightPlan(c: LeverBuildChallenge, all: readonly LeverBuildChallenge[]): LeverPlan {
  const earlier = c.differentFrom ? all.find(o => o.id === c.differentFrom) : undefined;
  const previous = earlier ? leverRightPlan(earlier, all) : undefined;
  const plan = passing(c, previous)[0];
  if (!plan) throw new Error(`lever-lab: no build passes ${c.id}`);
  return plan;
}

/** A wrong build: one kid on the nearest seat that does not level it, or the helper on the rock's side of the fulcrum. */
export function leverWrongPlan(c: LeverBuildChallenge): LeverPlan {
  if (c.type === 'build_balance') {
    for (const w of c.palette ?? []) for (let s = 1; s <= SEATS; s++) {
      const seats = [{ seat: s, weight: w, icon: '' }];
      if (!judgeBalance(c.given ?? [], seats).pass) return { seats };
    }
    throw new Error(`lever-lab: no wrong seating for ${c.id}`);
  }
  return { fulcrum: 5, pusherAt: 2 };
}
