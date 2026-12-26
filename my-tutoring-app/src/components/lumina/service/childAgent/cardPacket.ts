/**
 * What the child agent reads before a play session: today's games as they were built, this child's own tries on the same
 * things, the last sessions and the next ones. Pure code picks and counts; the agent only reads. No name goes with it.
 */
import type { PartTriesAttempt } from '@/lib/studentAnalyticsAPI';
import { sceneWords, withoutAnswers, type CanvasChallenge } from '../../primitives/visual-primitives/core/agent-canvas/agentCanvasWorkspace';
import { PLAY_CANVASES } from '../manifest/preschool-play/playCanvases';
import { PLAY_DAYS } from '../manifest/preschool-play/playDays';
import { gameLine, noteHeadline, type PlayNote } from '../manifest/preschool-play/playNotes';
import { PLAY_TRACKS, sessionsOf } from '../manifest/preschool-play/playSessions';
import { ABOUT_GROUPS, aboutProblem, type AboutGroup } from '../tries/about';
import { savedTries, type SavedTry } from '../tries/savedTries';
import { MAX_GAMES, type CardGame, type CardTry, type PlayCardRequest } from './playCard';

/** A game of the session as the child will see it. */
export interface BuiltGame { id: string; challenges: readonly CanvasChallenge[] }

/** The canvases of a built play session, in order. */
export const builtGames = (blocks: ReadonlyArray<{ componentId: string; data?: { canvasId?: string; challenges?: CanvasChallenge[] } }>): BuiltGame[] =>
  blocks.flatMap(b => (b.componentId === 'agent-canvas' && b.data?.canvasId && b.data.challenges?.length ? [{ id: b.data.canvasId, challenges: b.data.challenges }] : []));

const TRIES_PER_GAME = 12;
const groupOf = (label: string) => label.split(':').slice(0, 2).join(':');
const isPart = (label: string) => groupOf(label) in ABOUT_GROUPS;
const day = (iso: string) => iso.slice(0, 10);
const cut = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);

/** What code can say about these tries: right first time by kind of thing, then each exact thing missed. Helped tries are left out. */
export function record(tries: readonly SavedTry[], groups: ReadonlySet<string>, game: string): string[] {
  const alone = tries.filter(t => !t.helped), out: string[] = [];
  const count = (of: readonly SavedTry[]) => {
    const known = of.filter(t => t.right !== 'in the end'), right = known.filter(t => t.right === 'yes').length, unseen = of.length - known.length;
    const says = [known.length ? `${right} of ${known.length} right first time` : '', unseen ? `${unseen} finished with the first try not seen` : ''].filter(Boolean).join(', ');
    return `${says}, on ${new Set(of.map(t => day(t.at))).size} day(s), last ${of.map(t => day(t.at)).sort().at(-1)}`;
  };
  for (const g of Array.from(groups)) {
    const of = alone.filter(t => t.about.some(l => groupOf(l) === g));
    if (of.length) out.push(`${ABOUT_GROUPS[g as AboutGroup]} (${g}): ${count(of)}`);
  }
  const here = alone.filter(t => t.about.includes(`game:${game}`));
  if (here.length) out.push(`This game: ${count(here)}`);
  const exact = new Map<string, SavedTry[]>();
  for (const t of alone) for (const l of t.about) if (isPart(l) && groups.has(groupOf(l)) && l.split(':')[2] && t.right !== 'in the end') exact.set(l, [...(exact.get(l) ?? []), t]);
  const missed = Array.from(exact).map(([label, of]) => ({ label, of, no: of.filter(t => t.right === 'no') })).filter(x => x.no.length).sort((a, b) => b.no.length - a.no.length);
  for (const m of missed.slice(0, 6)) {
    const gave = Array.from(new Set(m.no.map(t => t.gave).filter(Boolean))).slice(0, 3).join('; ');
    out.push(cut(`${m.label}: missed ${m.no.length} of ${m.of.length}${gave ? `, gave ${gave}` : ''}`, 200));
  }
  return out.slice(0, 12).map(l => cut(l, 200));
}

export function cardPacket(games: readonly BuiltGame[], attempts: readonly PartTriesAttempt[], notes: readonly PlayNote[], play: string): PlayCardRequest {
  const all = savedTries(attempts), ids = new Map<SavedTry, string>();
  const packed = games.slice(0, MAX_GAMES).map((g): CardGame => {
    const problems = g.challenges.slice(0, 10).map(c => ({
      id: c.id, ask: cut(c.ask, 300), shown: cut(sceneWords(withoutAnswers(c, c.scene)), 380), about: aboutProblem(g.id, c.params).slice(0, 12),
    }));
    const labels = new Set(problems.flatMap(p => p.about)), groups = new Set(Array.from(labels).filter(isPart).map(groupOf));
    const tries = all.filter(t => t.about.some(l => l === `game:${g.id}` || groups.has(groupOf(l))));
    // The misses and the very same things first, then the newest; told in the order they happened.
    const weight = (t: SavedTry) => (t.right === 'no' ? 2 : 0) + (t.about.some(l => labels.has(l)) ? 1 : 0);
    const picked = [...tries].sort((a, b) => weight(b) - weight(a) || b.at.localeCompare(a.at)).slice(0, TRIES_PER_GAME)
      .sort((a, b) => a.at.localeCompare(b.at) || tries.indexOf(a) - tries.indexOf(b));
    return {
      id: g.id, title: PLAY_CANVASES[g.id]?.title ?? g.id, skill: cut(PLAY_CANVASES[g.id]?.skill ?? '', 400),
      before: all.some(t => t.about.includes(`game:${g.id}`)) || notes.some(n => n.games.some(x => x.id === g.id && x.solved > 0)),
      record: record(tries, groups, g.id),
      tries: picked.map((t): CardTry => {
        if (!ids.has(t)) ids.set(t, `t${ids.size + 1}`);
        return { ref: ids.get(t)!, on: day(t.at), game: cut(t.game, 80), about: t.about.filter(l => !l.startsWith('skill:')).slice(0, 12), right: t.right,
          ...(t.asked ? { asked: cut(t.asked, 200) } : {}), ...(t.gave ? { gave: cut(t.gave, 160) } : {}), ...(t.helped ? { helped: true as const } : {}) };
      }),
      problems,
    };
  });
  const lately = notes.slice(0, 3).map(n => cut(`${n.on} ${n.title}: ${noteHeadline(n)}. ${n.games.map(g => `${PLAY_CANVASES[g.id]?.title ?? g.id}: ${gameLine(g)}`).join('. ')}${
    n.reaction ? `. The grown-up said: ${{ loved: 'loved it', 'too-easy': 'too easy', 'too-hard': 'too hard' }[n.reaction]}` : ''}`, 400));
  const sessions = PLAY_DAYS.flatMap(d => sessionsOf(d)), at = sessions.findIndex(s => s.id === play);
  const next = (at < 0 ? [] : sessions.slice(at + 1, at + 4))
    .map(s => cut(`${PLAY_TRACKS[s.track].label}: ${s.canvases.map(c => PLAY_CANVASES[c.id]?.title ?? c.id).join(', ')}`, 300));
  return { games: packed, lately, next };
}
