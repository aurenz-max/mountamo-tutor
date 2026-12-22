/** The play day each letter skill's games start on, read from the sessions: why a skill may not have been asked yet. */
import { PLAY_DAYS } from '../manifest/preschool-play/playDays';
import { sessionsOf } from '../manifest/preschool-play/playSessions';
import type { Skill } from './tries';

const GAMES: Record<Skill, RegExp> = {
  capital: /^letter-names-/, small: /^(say-the-names|letter-hunt)/, sound: /^(letter-sounds|say-the-sounds)-/, word: /^(read-|slide-and-read|short-[aeiou]-words)/,
};
export function firstDay(skill: Skill): number | null {
  const i = PLAY_DAYS.findIndex(d => sessionsOf(d).some(s => s.canvases.some(c => GAMES[skill].test(c.id))));
  return i < 0 ? null : i + 1;
}
