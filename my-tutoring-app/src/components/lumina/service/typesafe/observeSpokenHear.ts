import 'server-only';
import { hearBlind } from './hearWordBlind';
import { hearCandidates } from './blindWordCandidates';
import { abstainSpokenHear, DECISIONS_HEAR_MODEL, HEAR_GATE, missOfHearing, type SpokenHearDecision, type SpokenHearRequest }
  from '../../components/live-activity/runtime/spokenHearContract';

/** "She said the right word" needs more than a miss does: "pit" was heard as "pig" at 0.55 and "pot" as "cot" at 0.65 (2026-12-23). Below
 *  this the transcript reading stands, which still names a miss it saw. */
const RIGHT_GATE = 0.7;

/** `spoken_hear` (`spokenHearContract.ts`): the blind choice over the item's options, read back by code. */
export async function observeSpokenHear(input: SpokenHearRequest, signal?: AbortSignal): Promise<SpokenHearDecision> {
  const options = hearCandidates(input.hear, input.misses);
  if (!options) return abstainSpokenHear('too few options to hear blind');
  const { candidates, setting, letter } = options;
  // On 34 clips of a right letter sound this model would have called 12 a mistake, so a letter's clip is not sent.
  if (letter) return abstainSpokenHear('a single letter is not heard from its clip');
  const h = await hearBlind(candidates, input.audioBase64, setting, signal);
  if (h.error || !h.heard || h.p === null) return abstainSpokenHear(h.error ? `unavailable: ${h.error}` : 'no pick', h.ms);
  const gate = h.reading === 'correct' ? RIGHT_GATE : HEAR_GATE;
  const accepted = h.p >= gate;
  const miss = accepted ? missOfHearing(h.reading, h.heard, input.misses) : null;
  const said = candidates.find(c => c.key === h.heard)?.says ?? h.heard;
  return { miss, reading: h.reading, p: h.p, accepted, heard: h.heard, top: h.top, ms: h.ms, model: DECISIONS_HEAR_MODEL,
    reason: `Heard "${h.heard}" (${h.p.toFixed(2)}): ${said} Read as ${h.reading}${accepted ? '' : `, below the ${gate} gate`}.` };
}
