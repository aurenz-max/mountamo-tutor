/**
 * world-globe's boss, on the spoken preset (`components/live-activity/boss.ts`): "What is its name?" is said,
 * "Which is really bigger?" is said or tapped, and every other ask is keyless: done on the globe, checked by the activity. Card: `worldGlobe.card.ts`.
 */
import type { WorldGlobeData } from './WorldGlobe';
import type { DriverInput } from '../../../components/live-activity/liveJourneySpec';
import { hasText, spokenBoss } from '../../../components/live-activity/boss';
import { worldGlobeCard, type GlobeMiss } from './worldGlobe.card';
import { GLOBE_LEVERS } from './worldGlobeLevers';
import { globeAsk, globeHarnessWords, globeKey, globeSpokenMisses } from './worldGlobeWorkspace';
import { placeOf, validScope } from './globe/atlas';
import { GLOBE_TASKS, choicesOf, stepTarget, type GlobeChallenge } from './globe/globeModel';

/** Reject a session the globe cannot run: every key must be a real place that this kind of ask can be about. */
export function validateWorldGlobeData(value: unknown): WorldGlobeData {
  const d = value as WorldGlobeData;
  if (!d || !hasText(d.title)) throw new Error('Generated globe has no title.');
  const asks = Array.isArray(d.challenges) ? d.challenges : [];
  if (!asks.length || asks.length > 12 || new Set(asks.map(c => c?.id)).size !== asks.length) throw new Error('Generated globe has no usable asks.');
  for (const c of asks) {
    const p = placeOf(c?.targetId);
    const bad = !c || !hasText(c.id) || !GLOBE_TASKS.includes(c.type) || !hasText(c.instruction) || !validScope(c.scope) || !p
      || (c.type === 'true_size' && (c.pair?.length !== 2 || !c.pair.includes(c.targetId) || c.pair.some(id => !placeOf(id) || placeOf(id)!.km2 > p.km2)))
      || (c.type === 'fly_in' && (!c.path || c.path.length < 2 || c.path[c.path.length - 1] !== c.targetId || c.path.some((id, i) => i > 0 && placeOf(id)?.parent !== c.path![i - 1])))
      || (c.type === 'mystery_place' && !((c.clues?.length ?? 0) >= 2 && c.clues!.every(hasText)))
      || (c.type === 'neighbors' && !p.near?.length)
      || !choicesOf(c, (c.path?.length ?? 1) - 1).some(x => x.id === c.targetId);
    if (bad) throw new Error(`Generated globe ask ${c?.id ?? '?'} cannot be played.`);
  }
  if (d.tour?.some(s => !placeOf(s?.id) || !hasText(s.fact))) throw new Error('Generated globe tour has an unknown place.');
  return d;
}

const place = (id: string): DriverInput => ({ type: 'touch', target: `place-${id}` });
/** A wrong place that is on the globe at this step. */
const wrongAt = (c: GlobeChallenge, step = 0): string => choicesOf(c, step).filter(p => p.ask).find(p => p.id !== stepTarget(c, step))!.id;

export const worldGlobeBoss = spokenBoss<WorldGlobeData, GlobeChallenge, GlobeMiss>({
  card: worldGlobeCard,
  validate: validateWorldGlobeData,
  items: d => d.challenges,
  levers: GLOBE_LEVERS,
  speech: {
    ask: globeAsk,
    key: globeKey,
    misses: globeSpokenMisses,
    say: globeHarnessWords,
    modeOf: c => c.type,
    // Every keyless ask through the real controls: a tap on a place (a piece may also be dropped by tapping its spot),
    // each stop of a flight, or the neighbors (a right set checks itself; a wrong one is then pressed to Check).
    show: (right, c) => {
      if (c.type === 'neighbors') {
        const near = placeOf(c.targetId)!.near!;
        const far = choicesOf(c).find(p => p.ask && p.id !== c.targetId && !near.includes(p.id))!.id;
        return right ? near.map(place) : [place(far), { type: 'choose', label: 'Check' }];
      }
      if (c.type === 'fly_in') return right ? c.path!.map(place) : [place(wrongAt(c))];
      return [place(right ? c.targetId : wrongAt(c))];
    },
  },
  drive: {
    component: 'primitives/visual-primitives/history/WorldGlobe.tsx',
    instanceId: 'globe',
    defaults: { grade: 'Grade 2', mode: 'find_place', topic: 'Countries of South America' },
    // Through the tour: one Next for each stop still to see.
    warmup: ctx => Array.from({ length: Number(ctx.demand?.stopsLeft ?? 0) }, () => ({ type: 'choose' as const, label: 'Next' })),
    mounted: '[data-world-globe]',
  },
});
