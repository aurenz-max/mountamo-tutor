import { afterEach, expect, it, vi } from 'vitest';
import { DialogueObserver } from './DialogueObserver';
import { LiveLessonRuntime } from './LiveLessonRuntime';
import { runtimePacket } from './runtimeTransport';
import type { RuntimeSnapshot } from './contract';
import type { DialogueDecision } from './dialogueContract';

const success: DialogueDecision = { verdict: 'correct', transition: 'advance', confidence: .99,
  grounded: 1, accepted: true, reason: 'supported', ms: 200 };
function setup(spoken = false, acceptsMissFromWords: (responseId: string) => boolean = () => false) {
  const runtime = new LiveLessonRuntime('test');
  runtime.register({ instanceId: 'board', primitiveId: 'test', planItemId: 'p', objectiveId: 'o', evalMode: 'count',
    adapter: { getTutorState: () => ({ itemId: 'one', task: 'Count the blocks.', phase: spoken ? 'working' : 'checked', completed: false,
      demand: { requested: 3, ...(spoken ? { response: 'speech' } : {}) } as Record<string, string | number>, support: { level: 2, answerExposure: 'full' },
      evidence: { attemptNumber: 1, correctness: 'correct', recentResponses: [{ response: '3', source: spoken ? 'speech' : 'gesture', recognition: 'clear' }] },
      workspace: { progression: 'observer', objects: [{ id: 'a', label: 'block', selected: true }],
        ...(spoken ? { pendingResponse: { id: 'turn-1', text: 'three' }, expectedAnswer: '3' } : {}),
        demonstration: ['b'], lastResponse: spoken ? null : { response: '3', correct: true, assisted: true }, attempts: [] } }),
    getAffordances: () => [{ action: { type: 'advance' }, controller: 'observer', description: 'next', execute: () => true },
      ...(spoken ? [{ action: { type: 'workspace' as const, operation: 'apply_tutor_verdict', input: {} }, controller: 'observer' as const,
        description: 'record', execute: () => true }] : [])] } });
  let state = structuredClone(runtime.getSnapshot());
  const classify = vi.fn(async () => success), execute = vi.fn(async () => 'visible'), report = vi.fn();
  const observer = new DialogueObserver(() => state, classify, execute, report, acceptsMissFromWords);
  const turn = () => { observer.learnerText('three', true); observer.output('Yes, three!'); observer.end(false); };
  return { observer, classify, execute, report, turn, state, replace: (next: RuntimeSnapshot) => { state = next; } };
}
afterEach(() => vi.useRealTimers());
const settle = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); };

it('waits for completed speech AND drained playback; passes assignment and separate student/tutor marks', async () => {
  const s = setup(); s.observer.learnerText('three', true); s.observer.output('Yes, three!');
  s.observer.audio(false); expect(s.classify).not.toHaveBeenCalled();
  s.observer.end(true); expect(s.classify).not.toHaveBeenCalled();
  s.observer.audio(false); await settle();
  expect(s.classify).toHaveBeenCalledWith(expect.objectContaining({ task: 'Count the blocks.',
    activity: expect.objectContaining({ responseSource: 'gesture', objects: [{ id: 'a', label: 'block', selected: true }],
      demonstration: ['b'], assistance: { level: 2, answerExposure: 'full' } }) }), expect.any(AbortSignal));
  expect(s.execute).toHaveBeenCalledOnce();
  s.observer.end(false); s.observer.audio(false); expect(s.execute).toHaveBeenCalledOnce();
  expect(runtimePacket(s.state).choices).toEqual([]);
});

// What the tutor said stays said (2026-10-17): later input or a moved revision does not discard the reading of it.
it.each(['new learner', 'interruption', 'new output', 'moved revision'])('still commits a finished reply after %s', async event => {
  const s = setup(); let resolve!: (decision: DialogueDecision) => void;
  s.classify.mockImplementation(() => new Promise(r => { resolve = r; })); s.turn();
  if (event === 'new learner') s.observer.learnerStart();
  if (event === 'interruption') s.observer.interrupt();
  if (event === 'new output') s.observer.output('Wait, let us talk.');
  if (event === 'moved revision') s.replace({ ...s.state, revision: s.state.revision + 1 });
  resolve(success); await settle(); expect(s.execute).toHaveBeenCalledOnce();
});
it.each(['close', 'stale item', 'stopped'])('discards pending decisions after %s', async event => {
  const s = setup(); let resolve!: (decision: DialogueDecision) => void;
  s.classify.mockImplementation(() => new Promise(r => { resolve = r; })); s.turn();
  if (event === 'close') s.observer.close();
  if (event === 'stale item') s.replace({ ...s.state, task: { ...s.state.task!, itemId: 'other' } });
  if (event === 'stopped') s.replace({ ...s.state, status: 'stopped' });
  resolve(success); await settle(); expect(s.execute).not.toHaveBeenCalled();
});

it.each([
  { ...success, accepted: false }, { ...success, confidence: .7 }, { ...success, confidence: NaN },
  { ...success, transition: 'none' as const }, { ...success, verdict: 'incorrect' as const },
])('does not mutate on abstention or contradictory speech %#', async decision => {
  const s = setup(); s.classify.mockResolvedValue(decision); s.turn(); await settle();
  expect(s.execute).not.toHaveBeenCalled();
});

it('never promotes an incorrect learner answer because of tutor praise', async () => {
  const s = setup(); s.state.task!.workspace!.lastResponse!.correct = false;
  s.turn(); await settle(); expect(s.execute).not.toHaveBeenCalled();
});
it('does not observe a tutor turn transcribed as non-speech markup', () => {
  const s = setup(true); s.observer.learnerText('three', true); s.observer.output('<no speech>{pause}'); s.observer.end(false);
  expect(s.classify).not.toHaveBeenCalled();
  s.observer.learnerText('three', true); s.observer.output('Yes, three!'); s.observer.end(false);
  expect(s.classify).toHaveBeenCalledWith(expect.not.objectContaining({ priorTutor: expect.anything() }), expect.any(AbortSignal));
});
it('does not observe help before an actual answer', () => {
  const s = setup(); s.state.task!.workspace!.lastResponse = null;
  s.turn(); expect(s.classify).not.toHaveBeenCalled();
});
it('fails closed on unavailable service and timeout', async () => {
  const s = setup(); s.classify.mockRejectedValue(new Error('unavailable')); s.turn(); await settle();
  expect(s.execute).not.toHaveBeenCalled(); expect(s.observer.pending).toBe(false);
  vi.useFakeTimers(); let resolve!: (decision: DialogueDecision) => void;
  s.classify.mockImplementation(() => new Promise(r => { resolve = r; })); s.turn();
  await vi.advanceTimersByTimeAsync(4001); resolve(success); await settle();
  expect(s.execute).not.toHaveBeenCalled();
});

const cues = (report: ReturnType<typeof vi.fn>) =>
  report.mock.calls.map(c => c[0]).filter((m: Record<string, unknown>) => m.source === 'dialogue_open_assignment');

it('says the assignment is still open once per turn when a settled tutor turn records nothing', async () => {
  const s = setup(true);
  // The reproduced stall: the tutor finished its feedback, JEV would not certify
  // a verdict, and nothing was committed. Nobody held the conversation.
  s.classify.mockResolvedValue({ verdict: 'none', transition: 'none', confidence: 0, feedbackComplete: true,
    grounded: 0, accepted: false, reason: 'unsupported', ms: 200 });
  s.turn(); await settle();
  expect(s.execute).not.toHaveBeenCalled();
  expect(cues(s.report)).toHaveLength(1);
  expect(String(cues(s.report)[0].content)).not.toMatch(/correct|right|well done/i);
  // The tutor speaks again on the same learner turn; the cue does not repeat.
  s.observer.output('So, how many blocks did you count?'); s.observer.end(false); await settle();
  expect(cues(s.report)).toHaveLength(1);
});

it("asks once for a plain verdict, then follows the tutor's confirmation of that same answer (09-24)", async () => {
  const s = setup(true);
  s.classify.mockResolvedValueOnce({ verdict: 'none', transition: 'none', confidence: 0, verdictConfidence: 0, feedbackComplete: false,
    replyFinished: true, grounded: 0, accepted: false, reason: 'confirm_credit', ms: 200 });
  s.turn(); await settle();
  expect(s.execute).not.toHaveBeenCalled();
  expect(cues(s.report)).toHaveLength(1);
  expect((s.classify.mock.calls[0] as unknown[])[0]).not.toHaveProperty('confirming');
  // The host's note opens the next exchange; the tutor answers it plainly.
  s.classify.mockResolvedValueOnce({ verdict: 'correct', transition: 'advance', confidence: .62, verdictConfidence: .62,
    feedbackComplete: false, replyFinished: true, grounded: 1, accepted: true, reason: 'confirmed_by_tutor', resolution: 'confirmed_by_tutor', ms: 200 });
  s.observer.hostTurn(); s.observer.output('Yes, you solved it: there are three.'); s.observer.end(false); await settle();
  expect((s.classify.mock.calls[1] as unknown[])[0]).toMatchObject({ confirming: true, pendingResponse: { id: 'turn-1' } });
  expect(s.execute).toHaveBeenCalledWith(expect.objectContaining({ action: expect.objectContaining({
    operation: 'apply_tutor_verdict', input: { dialogue: expect.objectContaining({ verdict: 'correct', transition: 'advance' }) } }) }));
  // A confirmation resolution is never accepted for a reply that was not a confirmation.
  const plain = setup(true);
  plain.classify.mockResolvedValue({ verdict: 'correct', transition: 'advance', confidence: .62, verdictConfidence: .62,
    feedbackComplete: false, replyFinished: true, grounded: 1, accepted: true, reason: 'confirmed_by_tutor', resolution: 'confirmed_by_tutor', ms: 200 });
  plain.turn(); await settle();
  expect(plain.execute).not.toHaveBeenCalled();
});

it('stays silent when the turn is unfinished, committed, or out of scope', async () => {
  const unfinished = setup(true);
  unfinished.classify.mockResolvedValue({ verdict: 'none', transition: 'none', confidence: 0, feedbackComplete: false,
    grounded: 0, accepted: false, reason: 'unsupported', ms: 200 });
  unfinished.turn(); await settle();
  expect(cues(unfinished.report)).toHaveLength(0);

  const committed = setup(true);
  committed.classify.mockResolvedValue({ ...success, feedbackComplete: true, verdictConfidence: .99 });
  committed.turn(); await settle();
  expect(committed.execute).toHaveBeenCalledOnce();
  expect(cues(committed.report)).toHaveLength(0);

  // A service outage is an unrun observation, not a settled turn to comment on.
  const down = setup(true);
  down.classify.mockResolvedValue({ verdict: 'none', transition: 'none', confidence: 0, grounded: 0,
    accepted: false, reason: 'unavailable', ms: 0 });
  down.turn(); await settle();
  expect(cues(down.report)).toHaveLength(0);
});

// RP-2 (user ruling 09-28): a reply that credits nothing and leans not credited is decided from the learner's words.
const coaching: DialogueDecision = { verdict: 'none', transition: 'none', confidence: 0, verdictConfidence: 0, grounded: 0,
  accepted: false, reason: 'unsupported', ms: 200, replyFinished: false, creditsNothing: true };
const wordsTurn = (s: ReturnType<typeof setup>) => {
  s.observer.learnerText('three', true); s.observer.output("Let's count them together slowly!"); s.observer.end(false);
};

it('records a coaching reply as not credited from the words when the workspace accepts it', async () => {
  const accepts = vi.fn(() => true);
  const s = setup(true, accepts); s.classify.mockResolvedValue(coaching); wordsTurn(s); await settle();
  expect(accepts).toHaveBeenCalledWith('turn-1');
  expect(s.execute).toHaveBeenCalledOnce();
  expect((s.execute.mock.calls as unknown[][])[0][0]).toMatchObject({ action: { type: 'workspace', operation: 'apply_tutor_verdict', input: { dialogue: {
    responseId: 'turn-1', verdict: 'incorrect', transition: 'retry', fromWords: true } } } });
  expect(s.report).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'dialogue_observation', status: 'visible' }));
});

it.each([
  ['the workspace does not accept it (no miss named, or a mode the pilot did not allow)', coaching, () => false],
  ['the reply does not lean not credited (sub-step praise)', { ...coaching, creditsNothing: undefined }, () => true],
])('offers nothing from the words when %s', async (_name, decision, accepts) => {
  const s = setup(true, accepts); s.classify.mockResolvedValue(decision); wordsTurn(s); await settle();
  expect(s.execute).not.toHaveBeenCalled();
});

it('lets a verdict the reply itself grounds commit once, with nothing from the words beside it', async () => {
  const s = setup(true, () => true);
  s.classify.mockResolvedValue({ verdict: 'incorrect', transition: 'retry', confidence: .95, verdictConfidence: .95, grounded: 1,
    accepted: true, reason: 'tutor_incorrect_reopen', ms: 200, creditsNothing: true });
  wordsTurn(s); await settle();
  expect(s.execute).toHaveBeenCalledOnce();
  expect(((s.execute.mock.calls as unknown[][])[0][0] as any).action.input.dialogue.fromWords).toBeUndefined();
});

// 2026-10-11 di-shapes: echo transcribed as "¿Qué?" barged in after "That's exactly right"; the affirmation was discarded.
it.each(['before turn end', 'during playback'])('judges a spoken reply cut by a barge-in %s, and the input that cut it does not discard it', async when => {
  const s = setup(true); let resolve!: (decision: DialogueDecision) => void;
  s.classify.mockImplementation(() => new Promise(r => { resolve = r; }));
  s.observer.learnerText('three', true); s.observer.output('Yes, three!');
  if (when === 'during playback') { s.observer.end(true); expect(s.classify).not.toHaveBeenCalled(); }
  s.observer.interrupt(); s.observer.end(false);
  expect(s.classify).toHaveBeenCalledOnce();
  expect((s.classify.mock.calls[0] as unknown[])[0]).toMatchObject({ learner: 'three', tutor: 'Yes, three!' });
  s.observer.learnerText('¿Qué?', true); s.observer.output('Hmm?');
  resolve({ ...success, verdictConfidence: 1 }); await settle();
  expect(s.execute).toHaveBeenCalledWith(expect.objectContaining({ action: expect.objectContaining({ operation: 'apply_tutor_verdict' }) }));
});
it('does not judge an interrupted turn with no spoken words, and close still discards a cut reply', async () => {
  const s = setup(true); s.observer.learnerText('three', true); s.observer.output('<no speech>'); s.observer.interrupt();
  expect(s.classify).not.toHaveBeenCalled();
  let resolve!: (decision: DialogueDecision) => void;
  s.classify.mockImplementation(() => new Promise(r => { resolve = r; }));
  s.observer.learnerText('three', true); s.observer.output('Yes, three!'); s.observer.interrupt(); s.observer.close();
  resolve(success); await settle(); expect(s.execute).not.toHaveBeenCalled();
});

/** A reading that never answers until its signal aborts it. */
const hang = (signal: AbortSignal) => new Promise<DialogueDecision>((_, reject) =>
  signal.addEventListener('abort', () => reject(new Error('aborted'))));

it('asks a timed-out reading once more, and only once', async () => {
  vi.useFakeTimers();
  const s = setup(true);
  s.classify.mockImplementation((...args: unknown[]) => hang(args[1] as AbortSignal));
  s.turn(); await settle();
  expect(s.classify).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(4000);
  expect(s.classify).toHaveBeenCalledTimes(2);
  expect(s.report).toHaveBeenCalledWith(expect.objectContaining({ type: 'dialogue_observation', reason: 'timeout' }));
  s.classify.mockImplementation(async () => success);
  await vi.advanceTimersByTimeAsync(4000);
  expect(s.classify).toHaveBeenCalledTimes(2);
});

it('the re-ask waits 15 s, so a route that answers late still credits (2026-12-13 "big wheel")', async () => {
  vi.useFakeTimers();
  const s = setup(true); let calls = 0;
  s.classify.mockImplementation((...args: unknown[]) => ++calls === 1 ? hang(args[1] as AbortSignal)
    : new Promise<DialogueDecision>(r => setTimeout(() => r({ ...success, verdictConfidence: .99 }), 10000)));
  s.turn(); await vi.advanceTimersByTimeAsync(4000);
  expect(s.classify).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(10000); await settle();
  expect(s.execute).toHaveBeenCalledOnce();
});

it('a timed-out reading that then succeeds commits the verdict', async () => {
  vi.useFakeTimers();
  const s = setup(true); let calls = 0;
  s.classify.mockImplementation((...args: unknown[]) => ++calls === 1 ? hang(args[1] as AbortSignal)
    : Promise.resolve({ ...success, verdictConfidence: .99 }));
  s.turn(); await vi.advanceTimersByTimeAsync(4000); await settle();
  expect(s.execute).toHaveBeenCalledOnce();
  expect(s.observer.pending).toBe(false);
});

it('asks once more when the server itself says the model was too slow (kindergarten phonics, 2026-12-29)', async () => {
  const slow = { ...success, verdict: 'none', transition: 'none', accepted: false, reason: 'timeout' } as unknown as DialogueDecision;
  const s = setup(true); let calls = 0;
  s.classify.mockImplementation(async () => (++calls === 1 ? slow : { ...success, verdictConfidence: .99 }));
  s.turn(); await settle(); await settle();
  expect(s.execute).toHaveBeenCalledOnce();
  const never = setup(true);
  never.classify.mockImplementation(async () => slow);
  never.turn(); await settle(); await settle();
  expect(never.classify).toHaveBeenCalledTimes(2);
});

// 2026-10-17 knowledge-check (library): the learner spoke twice, the tutor affirmed, and nothing recorded. The reading
// was keyed to one utterance, one revision and one exchange; the item was the thing to judge.
const withPending = (s: ReturnType<typeof setup>, id: string, revision = s.state.revision + 1) => s.replace({ ...s.state, revision,
  task: { ...s.state.task!, workspace: { ...s.state.task!.workspace!, pendingResponse: { id, text: 'library' } } } });

it('credits an affirmed answer although the learner spoke again and the revision moved while it was read', async () => {
  const s = setup(true); let resolve!: (decision: DialogueDecision) => void;
  s.classify.mockImplementation(() => new Promise(r => { resolve = r; })); s.turn();
  s.observer.learnerText('library', true); withPending(s, 'turn-2');
  resolve({ ...success, verdictConfidence: .99 }); await settle();
  expect(s.execute).toHaveBeenCalledOnce();
  expect((s.execute.mock.calls as unknown[][])[0][0]).toMatchObject({ expectedRevision: s.state.revision + 1,
    action: { input: { dialogue: { responseId: 'turn-1', responseText: 'three', verdict: 'correct' } } } });
});

it('holds the plain-verdict request for the item, so a confirmation after new learner speech still records', async () => {
  const s = setup(true);
  s.classify.mockResolvedValueOnce({ verdict: 'none', transition: 'none', confidence: 0, verdictConfidence: 0, feedbackComplete: false,
    replyFinished: true, grounded: 0, accepted: false, reason: 'confirm_credit', ms: 200 });
  s.turn(); await settle();
  expect(cues(s.report)).toHaveLength(1);
  // The learner talks over the cue; a new utterance is pending when the tutor confirms.
  s.observer.hostTurn(); s.observer.learnerText('yeah', true); withPending(s, 'turn-2');
  s.classify.mockResolvedValueOnce({ verdict: 'correct', transition: 'advance', confidence: .7, verdictConfidence: .7,
    feedbackComplete: false, replyFinished: true, grounded: 1, accepted: true, reason: 'confirmed_by_tutor', resolution: 'confirmed_by_tutor', ms: 200 });
  s.observer.output('You correctly identified that the library is where you borrow books.'); s.observer.end(false); await settle();
  expect((s.classify.mock.calls[1] as unknown[])[0]).toMatchObject({ confirming: true, pendingResponse: { id: 'turn-2' } });
  expect(s.execute).toHaveBeenCalledOnce();
});

it('does not read a reply begun before the activity checked a gesture right, so it cannot reopen the solved item (2026-12-23)', async () => {
  const s = setup();
  s.observer.output("Let's try a tiny step together now.");
  Object.assign(s.state.task!.workspace!.lastResponse!, { source: 'gesture' });
  s.observer.end(false);
  await settle();
  expect(s.classify).not.toHaveBeenCalled();
  expect(s.execute).not.toHaveBeenCalled();
});

it('moves on from "how did you know?" after any answer, and only there (Chris, 2026-12-29)', async () => {
  const explained: DialogueDecision = { verdict: 'incorrect', transition: 'advance', confidence: .7, verdictConfidence: .6, grounded: 1, accepted: true,
    resolution: 'explained', reason: 'explained', ms: 1 };
  for (const explaining of [true, false]) {
    const s = setup(true);
    if (explaining) s.replace({ ...s.state, task: { ...s.state.task!, explaining: 'one' } });
    s.classify.mockResolvedValue(explained); s.turn(); await settle();
    expect(s.classify).toHaveBeenCalledWith(explaining ? expect.objectContaining({ explaining: true }) : expect.not.objectContaining({ explaining: true }), expect.anything());
    expect(s.execute).toHaveBeenCalledTimes(explaining ? 1 : 0);
  }
});

it('pairs words written down after the reply (late) with that reply, and judges them (12-30 "frog do a handstand")', async () => {
  const s = setup(true);
  const withPending = s.state, bare = structuredClone(s.state);
  delete bare.task!.workspace!.pendingResponse;
  s.replace(bare);
  // The tutor answered the audio before its words were written down: nothing to judge yet.
  s.observer.output('Yes! The frog doing a handstand is a fun sentence.'); s.observer.end(false); await settle();
  expect(s.classify).not.toHaveBeenCalled();
  // The words arrive late; the workspace opens the answer they are.
  s.observer.learnerText('the frog does a handstand', true, true);
  s.replace(withPending); s.observer.stateChanged(); await settle();
  expect(s.classify).toHaveBeenCalledOnce();
  expect(s.classify).toHaveBeenCalledWith(expect.objectContaining({ tutor: 'Yes! The frog doing a handstand is a fun sentence.' }), expect.any(AbortSignal));
});

it('words that are not late open a new exchange, as before', async () => {
  const s = setup(true);
  const withPending = s.state, bare = structuredClone(s.state);
  delete bare.task!.workspace!.pendingResponse;
  s.replace(bare);
  s.observer.output('Make the frog do something.'); s.observer.end(false);
  s.observer.learnerText('the frog jumps', true);
  s.replace(withPending); s.observer.stateChanged(); await settle();
  expect(s.classify).not.toHaveBeenCalled();
});

it('judges nothing from the line Pip says when she could not make the answer out', async () => {
  const s = setup(true);
  s.observer.learnerText('', true); s.observer.output('Ooh, say that one more time!'); s.observer.end(false); await settle();
  expect(s.classify).not.toHaveBeenCalled();
  expect(s.execute).not.toHaveBeenCalled();
});
