/**
 * `counting` is a separate kind from `fact` even though both print a problem
 * and elicit a spoken number. The response CLASS differs — a fact answer is one
 * benched number word (#46), a counting answer past twenty is a MULTI-WORD
 * numeral ("one hundred seven") — and so does the judging bar: "reasonably
 * close for a kindergartener" is right for a lone number word and fatal for a
 * teen/decade pair, where "thirty" is exactly the plausible near-miss the
 * sitting exists to detect. Keeping the kinds apart leaves the #46-benched
 * `fact` branch byte-untouched.
 */
export type DIItemKind = 'sound' | 'word' | 'fact' | 'counting' | 'sentence' | 'shape';

export interface DIItem {
  id: string;
  kind: DIItemKind;
  display: string;
  spoken: string;
  keyword?: string;
  elicitation?: 'isolated' | 'keyword';
  /** 'fact' / 'counting' only: spoken form of the printed problem ("two plus
   *  one" for "2 + 1", "the number after twenty-nine" for "29 →"). The
   *  learner's target stays `spoken` (the answer, said as a number word). */
  problem?: string;
  reference: string;
  /** Common text tokens produced when Live ASR hears the intended response.
   *
   *  NOTE for kind 'sentence': the alias check is whole-token CONTAINMENT, so a
   *  multi-word `spoken` turns it into a strict full-sentence match. That is the
   *  point — for connected text, "did the transcript contain the sentence
   *  verbatim" is a genuinely useful accuracy cross-check, and a disagreement
   *  with the Live judge is exactly the signal the probe is looking for. */
  asrAliases?: string[];
  /** Names the judge must ALSO accept as correct for this item (stated in the
   *  judging contract, e.g. "diamond" for a rhombus). Shape probe only. */
  acceptAlso?: string[];
}

/**
 * Corrections the Live tutor may run on one item before the bench moves the
 * lesson forward anyway. Per-turn judging is deliberately permissive: a weak
 * sound resurfaces through distributed review, not through drilling a
 * frustrated five-year-old in place.
 */
export const MAX_CORRECTIONS_PER_ITEM = 2;

const normalized = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Sentinel classification lives in the judged-loop engine now
 * (`hooks/judgedLoopModel.ts` — sentence-scoped scanning, DI_SENTINELS).
 * This module keeps only the DI-specific pieces: items, the alias
 * cross-check, progression policy, and run telemetry.
 */
export type BenchJudgment = 'affirmed' | 'corrected' | 'off-script' | 'no-verdict';

/**
 * Passive cross-check only: whole-token alias match on the learner's lossy
 * input transcript. Never authoritative — it exists to measure how often the
 * Live judge and the transcript disagree.
 */
export function matchesAsrAliases(heard: string, item: DIItem): boolean {
  const expected = item.elicitation === 'keyword' ? item.keyword : item.spoken;
  const candidates = [expected ?? '', ...(item.asrAliases ?? [])]
    .map(normalized)
    .filter(Boolean);
  const heardText = normalized(heard);
  if (!heardText) return false;
  const padded = ` ${heardText} `;
  return candidates.some((candidate) => padded.includes(` ${candidate} `));
}

export type DIProgressDecision =
  | { kind: 'advance'; nextItemId: string }
  | { kind: 'complete' }
  | { kind: 'retry'; correctionsUsed: number }
  | { kind: 'move-on'; nextItemId: string | null }
  | { kind: 'stay'; reason: 'off-script' };

/**
 * Progression authority stays in the bench. The Live tutor only ever judges
 * the current attempt; which item comes next, when to stop correcting, and
 * when the run ends are decided here, deterministically.
 */
export function resolveLiveJudgment(
  judgment: 'affirmed' | 'corrected' | 'off-script',
  activeItemId: string,
  items: DIItem[],
  correctionsUsed: number,
): DIProgressDecision {
  const index = items.findIndex((item) => item.id === activeItemId);
  const nextItemId = index >= 0 && index < items.length - 1 ? items[index + 1].id : null;

  if (judgment === 'off-script') return { kind: 'stay', reason: 'off-script' };
  if (judgment === 'affirmed') {
    return nextItemId ? { kind: 'advance', nextItemId } : { kind: 'complete' };
  }
  if (correctionsUsed >= MAX_CORRECTIONS_PER_ITEM) return { kind: 'move-on', nextItemId };
  return { kind: 'retry', correctionsUsed };
}

export type BenchSpeaker = 'tutor' | 'learner' | 'judge' | 'mic';

export interface BenchEvent {
  n: number;
  speaker: BenchSpeaker;
  text: string;
  /** Browser-relative time from Start run to receipt of this event. */
  atMs: number;
  /** Tutor audio fall -> Live input transcription received in this browser. */
  responseMs?: number | null;
  /** Local amplitude-VAD utterance length ('mic' events). */
  durationMs?: number;
  /** Peak RMS of the local utterance ('mic' events). */
  peakLevel?: number;
  /** Turn opened while tutor audio was playing ('mic' events) — either a
   *  genuine barge-in or speaker echo that survived AEC. The speaker-run
   *  readout for whether open-mic (no echo gate) holds on this hardware. */
  duringTutorAudio?: boolean;
  /** Local voice start -> Live input transcription arrival ('learner' events).
   *  The direct measurement of "did the model hear me, and how late". */
  commitLagMs?: number | null;
  /** Transcript logged but excluded from judging (e.g. no local voice backed
   *  it — a phantom commit from noise, echo, or stale pre-run audio). */
  ignored?: 'no-local-voice';
  /** Item the event belongs to (learner attempts and judge verdicts). */
  itemId?: string;
  /** Item mentioned by Live output transcription. Diagnostic only. */
  detectedItemId?: string;
  judgment?: BenchJudgment;
  /** Sentinel verdict that arrived with NO transcript-backed attempt pending
   *  (judge events). The DI-1 failure shape: Live judged audio it heard, but
   *  the input transcription never arrived, so the bench had nothing to bind
   *  the verdict to. Logged, never drives progression. */
  unanchored?: boolean;
  /** Whole-token alias match on the learner transcript. Cross-check only. */
  aliasMatch?: boolean;
  /** What the bench did with the verdict. */
  action?: DIProgressDecision['kind'];
}

export interface BenchSummary {
  tutorEvents: number;
  learnerEvents: number;
  judgeEvents: number;
  /** Locally detected utterances. micEvents > learnerEvents ⇒ the model dropped attempts. */
  micEvents: number;
  /** Turns opened while tutor audio played. On a headset ≈ true barge-ins;
   *  on speakers, the excess over intentional interruptions ≈ echo leakage. */
  turnsOverTutorAudio: number;
  timedResponses: number;
  meanFrontendResponseMs: number | null;
  meanCommitLagMs: number | null;
  affirmed: number;
  corrected: number;
  offScript: number;
  /** Sentinel verdicts with no pending attempt to bind to (DI-1 detector).
   *  Nonzero ⇒ Live judged an attempt whose transcript was lost — the bench
   *  and the model may have diverged right there. */
  unanchoredVerdicts: number;
  /** Judge verdicts where the transcript alias check agreed / disagreed. */
  aliasAgree: number;
  aliasDisagree: number;
}

const mean = (values: number[]): number | null =>
  values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : null;

export function summarizeEvents(events: BenchEvent[]): BenchSummary {
  const responses = events
    .map((event) => event.responseMs)
    .filter((value): value is number => value != null);
  const commitLags = events
    .map((event) => event.commitLagMs)
    .filter((value): value is number => value != null);
  const verdicts = events.filter((event) => event.speaker === 'judge');
  const anchored = verdicts.filter((event) => !event.unanchored);
  const judged = anchored.filter(
    (event) => event.judgment !== 'off-script' && event.aliasMatch !== undefined,
  );
  const aliasAgree = judged.filter(
    (event) => (event.judgment === 'affirmed') === event.aliasMatch,
  ).length;
  return {
    tutorEvents: events.filter((event) => event.speaker === 'tutor').length,
    learnerEvents: events.filter((event) => event.speaker === 'learner').length,
    judgeEvents: verdicts.length,
    micEvents: events.filter((event) => event.speaker === 'mic').length,
    turnsOverTutorAudio: events.filter(
      (event) => event.speaker === 'mic' && event.duringTutorAudio === true,
    ).length,
    timedResponses: responses.length,
    meanFrontendResponseMs: mean(responses),
    meanCommitLagMs: mean(commitLags),
    affirmed: anchored.filter((event) => event.judgment === 'affirmed').length,
    corrected: anchored.filter((event) => event.judgment === 'corrected').length,
    offScript: anchored.filter((event) => event.judgment === 'off-script').length,
    unanchoredVerdicts: verdicts.filter((event) => event.unanchored === true).length,
    aliasAgree,
    aliasDisagree: judged.length - aliasAgree,
  };
}

/** Diagnostic display hint from Live output transcription; never authoritative. */
export function detectDIItemFromTutorText(text: string, items: DIItem[]): DIItem | null {
  const transcript = normalized(text);
  let best: { item: DIItem; position: number } | null = null;

  for (const item of items) {
    const spoken = normalized(item.spoken);
    const keyword = normalized(item.keyword ?? '');
    const problem = normalized(item.problem ?? item.display);
    const patterns = item.kind === 'fact' || item.kind === 'counting'
      ? [`what is ${problem}`, `${problem} is ${spoken}`]
      : item.kind === 'sentence'
        // The sentence text itself is the only reliable marker — every sentence
        // item shares the same generic test line ("Your turn. Read it."), so
        // unlike the other kinds the cue wording cannot identify the item.
        ? [`listen ${spoken}`, `together ${spoken}`, `that says ${spoken}`]
        : item.kind === 'word'
          ? [`this word is ${spoken}`, `that word is ${spoken}`]
          : item.elicitation === 'keyword'
            ? [`this sound is ${spoken}`, `that sound is ${spoken}`, `first sound in ${keyword}`, `say ${keyword}`]
            : [`this sound is ${spoken}`, `that sound is ${spoken}`];
    for (const pattern of patterns) {
      const position = transcript.lastIndexOf(pattern);
      if (position >= 0 && (!best || position > best.position)) best = { item, position };
    }
  }
  return best?.item ?? null;
}
