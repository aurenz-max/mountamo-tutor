import 'server-only';
import { hearBlind } from './hearWordBlind';
import { heardAlike, hearCandidates } from './blindWordCandidates';
import { abstainSpokenHear, DECISIONS_HEAR_MODEL, HEAR_GATE, missOfHearing, type SpokenHearDecision, type SpokenHearRequest }
  from '../../components/live-activity/runtime/spokenHearContract';

/** A miss from `hearPick` needs more than `HEAR_GATE`: three clips of the right sound were read as something else at 0.52, where the
 *  full list of probabilities stayed under the gate (2026-12-22). */
const TWO_PICK_MISS_GATE = 0.6;

/** `spoken_hear` (`spokenHearContract.ts`): the blind choice over the item's options, read back by code. */
export async function observeSpokenHear(input: SpokenHearRequest, signal?: AbortSignal): Promise<SpokenHearDecision> {
  const options = hearCandidates(input.hear, input.misses);
  if (!options) return abstainSpokenHear('too few options to hear blind');
  const { candidates, setting } = options;
  const h = await hearBlind(candidates, input.audioBase64, setting, signal);
  if (h.error || !h.heard || h.p === null) return abstainSpokenHear(h.error ? `unavailable: ${h.error}` : 'no pick', h.ms);
  const alike = candidates.some(c => c.reading === 'correct' && heardAlike(c.key, h.heard!));
  const gate = h.twoPicks && h.reading !== 'correct' ? TWO_PICK_MISS_GATE : HEAR_GATE;
  const accepted = h.p >= gate && !alike;
  const miss = accepted ? missOfHearing(h.reading, h.heard, input.misses) : null;
  const said = candidates.find(c => c.key === h.heard)?.says ?? h.heard;
  return { miss, reading: h.reading, p: h.p, accepted, heard: h.heard, top: h.top, ms: h.ms, model: DECISIONS_HEAR_MODEL,
    reason: `Heard "${h.heard}" (${h.p.toFixed(2)}): ${said} Read as ${h.reading}${accepted ? '' : alike ? ', which a clip cannot tell from the right sound' : `, below the ${gate} gate`}.` };
}
