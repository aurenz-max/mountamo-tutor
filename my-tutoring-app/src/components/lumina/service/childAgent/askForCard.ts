/**
 * Asks the child agent for a play session's card while the child is already playing, and puts it in the play note, where
 * the canvas finds each line. The lesson never waits for it: with no card, late or refused, everything is as before.
 */
import { analyticsApi } from '@/lib/studentAnalyticsAPI';
import { attachCard, currentPlayNote, loadPlayNotes } from '../manifest/preschool-play/playNotes';
import { cardPacket, type BuiltGame } from './cardPacket';
import { withoutAnswers } from '../../primitives/visual-primitives/core/agent-canvas/agentCanvasWorkspace';
import { keepSafeLines, validCardRequest, type PlayCard } from './playCard';

const TRIES = 200;

export async function askForCard(studentId: string, games: readonly BuiltGame[]): Promise<void> {
  const note = currentPlayNote();
  if (!note || !games.length || !Number.isFinite(Number(studentId))) return;
  try {
    const [saved, notes] = await Promise.all([
      analyticsApi.getPartTries(Number(studentId), { limit: TRIES, responses: true }).then(r => r.attempts),
      loadPlayNotes(studentId),
    ]);
    const packet = cardPacket(games, saved, notes.filter(n => n.id !== note.id), note.play);
    if (!validCardRequest(packet)) { console.warn('[play card] this session does not fit a card'); return; }
    const response = await fetch('/api/lumina/play-card', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(packet) });
    if (!response.ok) return;
    const reply = await response.json() as { card: PlayCard | null; why?: string; dropped?: string[] };
    if (!reply.card) { console.log(`[play card] none today: ${reply.why}`); return; }
    if (reply.dropped?.length) console.log('[play card] left out:', reply.dropped);
    const card = keepSafeLines(reply.card, (game, id) => {
      const c = games.find(g => g.id === game)?.challenges.find(x => x.id === id);
      return c && { ask: c.ask, secret: [c.goal, c.params, c.proofScene, c.spoken?.answer], seen: [c.title, withoutAnswers(c, c.scene)] };
    });
    attachCard(note.id, card);
  } catch (e) {
    console.warn('[play card] not ready, so the games run without one', e);
  }
}
