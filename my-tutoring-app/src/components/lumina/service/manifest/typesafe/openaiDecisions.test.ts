import { afterEach, describe, expect, it, vi } from 'vitest';
import { OPENAI_REASONED_MODEL, openaiDecisions } from './openaiDecisions';
import type { Question } from './typesafeClient';
import { withDataScope } from '../../aiProvider/dataScope';
import { runObservation } from '../../typesafe/observationKinds';
import { decideDialogue, assignmentOutcomeKind } from '../../typesafe/observeDialogue';
import { evenWav, isSilentWav } from '../../typesafe/hearWordBlind';
import { observeSpokenHear } from '../../typesafe/observeSpokenHear';

vi.mock('../../spend/spendMeter', async load => ({ ...await load<object>(), assertBudget: () => {}, recordCall: () => {} }));

const ASK: Record<string, Question> = { pick: { type: 'choice', instructions: 'Which?', criteria: { a: 'first', b: 'second' } } };
const sent: Array<{ url: string; body: any }> = [];
function answerWith(json: unknown) {
  vi.stubEnv('OPENAI_API_KEY', 'k');
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
    sent.push({ url, body: JSON.parse(String(init.body)) });
    return new Response(JSON.stringify(json));
  }));
}
const written = (o: unknown) => ({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(o) }] }], usage: { input_tokens: 1, output_tokens: 1 } });
const heard = (o: unknown) => ({ choices: [{ message: { tool_calls: [{ function: { name: 'answer', arguments: JSON.stringify(o) } }] } }],
  usage: { prompt_tokens: 300, completion_tokens: 30, prompt_tokens_details: { audio_tokens: 10 } } });
afterEach(() => { sent.length = 0; vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('openaiDecisions', () => {
  it('text goes to the Decisions API with its state as data', async () => {
    answerWith({ answers: [{ name: 'pick', type: 'choice', choice: 'b', confidence: .6, probabilities: [{ value: 'a', probability: .2 }, { value: 'b', probability: .8 }] }], usage: {} });
    const r = await openaiDecisions({ task: 't' }, ASK, {});
    expect(sent[0].url).toMatch(/\/decisions$/);
    expect(sent[0].body.input[0].content[0]).toEqual({ type: 'input_json', data: { task: 't' } });
    expect(r.answers.pick).toMatchObject({ choice: 'b', probabilities: { a: .2, b: .8 } });
  });

  it('a reasoned question goes to the Responses API, stores nothing, and its probabilities add up to 1', async () => {
    answerWith(written({ pick: { o0: .9, o1: .9 } }));
    const r = await openaiDecisions('s', ASK, { model: OPENAI_REASONED_MODEL });
    expect(sent[0].url).toMatch(/\/responses$/);
    expect(sent[0].body).toMatchObject({ model: 'gpt-6-luna', store: false, reasoning: { effort: 'low' } });
    expect(r.answers.pick.probabilities).toEqual({ a: .5, b: .5 });
  });

  it('a clip goes to GPT-Audio on Chat Completions, stores nothing, and must fill the answer', async () => {
    answerWith(heard({ pick: { o0: .2, o1: .8 } }));
    const r = await openaiDecisions('s', ASK, { media: [{ type: 'audio', mime_type: 'audio/wav', data: 'AA' }] });
    expect(sent[0].url).toMatch(/\/chat\/completions$/);
    expect(sent[0].body).toMatchObject({ model: 'gpt-audio-1.5', store: false, tool_choice: { function: { name: 'answer' } } });
    expect(sent[0].body.messages[1].content[1]).toEqual({ type: 'input_audio', input_audio: { data: 'AA', format: 'wav' } });
    expect(r).toMatchObject({ model: 'gpt-audio-1.5', answers: { pick: { choice: 'b' } } });
  });
});

const spoken = (over = {}) => ({ scope: { sessionEpoch: 's', instanceId: 'i', itemId: 'x', revision: 1 }, task: 'What day is it?', expectedAnswer: 'Saturday',
  phase: 'working', learner: 'Friday', tutor: 'Great job!', lastResponse: null, pendingResponse: { id: 't', text: 'Friday' },
  activity: { responseSource: null, attemptNumber: 0, objects: [], demonstration: [], facts: { response: 'speech' }, assistance: { level: 0, answerExposure: 'none' } }, ...over }) as any;
const choice = (choice: string, probabilities: Record<string, number>) => ({ type: 'choice', choice, probabilities, confidence: .9 });
const credited = (doubtful?: number) => ({ verdict: choice('correct', { correct: 1, incorrect: 0, none: 0 }), feedback: choice('finished', { finished: 1, open: 0 }),
  transition: choice('advance', { advance: 1, retry: 0, none: 0 }), ...(doubtful === undefined ? {} : { support: choice('doubtful', { doubtful, supported: 1 - doubtful }) }) });

describe('the dialogue observer on OpenAI', () => {
  it('vague praise over a wrong answer asks the tutor to say plainly, and that plain word then stands', () => {
    expect(decideDialogue(spoken(), credited(.95), 1)).toMatchObject({ accepted: false, reason: 'confirm_credit' });
    expect(decideDialogue(spoken(), credited(.3), 1)).toMatchObject({ accepted: true, verdict: 'correct' });
    expect(decideDialogue(spoken(), credited(), 1)).toMatchObject({ accepted: true, verdict: 'correct' });
    expect(decideDialogue(spoken({ confirming: true }), credited(.95), 1)).toMatchObject({ accepted: true, verdict: 'correct' });
  });

  it('asks its own questions of the reasoning model at home', async () => {
    vi.stubEnv('LUMINA_HOME_SERVER', 'yes'); vi.stubEnv('VERCEL', '');
    answerWith(written({}));
    await withDataScope('learner', () => runObservation(assignmentOutcomeKind, spoken()));
    expect(sent[0].body.text.format.schema.required).toEqual(['verdict', 'feedback', 'transition', 'support']);
    expect(sent[0].body.input[0].content[0].text).toContain('"learnerWords":"Friday"');
  });
});

it('a silent clip is known before any call', () => {
  const wav = (v: number) => { const b = Buffer.alloc(64); b.write('RIFF'); b.write('WAVEfmt ', 8); b.write('data', 36); b.writeInt16LE(v, 50); return b.toString('base64'); };
  expect([isSilentWav(wav(0)), isSilentWav(wav(60)), isSilentWav(wav(900)), isSilentWav('AAAA')]).toEqual([true, true, false, false]);
});

/** `quiet` silence, then `loud` samples at `v`, then silence: 16 kHz mono 16-bit. */
const tone = (v: number, quiet = 16000, loud = 1600) => { const n = quiet * 2 + loud, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF'); b.writeUInt32LE(b.length - 8, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(16000, 24); b.writeUInt32LE(32000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = quiet; i < quiet + loud; i++) b.writeInt16LE(i % 2 ? v : -v, 44 + i * 2);
  return b.toString('base64'); };
const picks = (pick1: string, p1: number, pick2 = 'said_something_else', p2 = .05) => heard({ pick1, p1, pick2, p2 });
const item = (hear: object) => ({ scope: { sessionEpoch: 's', instanceId: 'i', itemId: 'x', revision: 1 }, hear, misses: [], audioBase64: tone(900) }) as any;
const observe = (hear: object) => { vi.stubEnv('LUMINA_HOME_SERVER', 'yes'); vi.stubEnv('VERCEL', ''); return withDataScope('learner', () => observeSpokenHear(item(hear))); };

describe('a spoken answer heard from its clip', () => {
  it('sends no clip for a single letter, sound or name', async () => {
    answerWith(picks('sound_n', .9));
    for (const hear of [{ answers: ['nnn'], letterSound: 'n' }, { answers: ['nnn'] }, { answers: ['en'], letterName: 'n' }])
      expect(await observe(hear)).toMatchObject({ accepted: false, miss: null });
    expect(sent).toEqual([]);
  });

  it.each([
    ['the right word, clearly', 'cat', .85, { accepted: true, reading: 'correct' }],
    ['the right word, unsure', 'cat', .65, { accepted: false, reading: 'correct' }],
    ['a neighbour word', 'hat', .55, { accepted: true, reading: 'first_sound_changed' }],
    ['a neighbour word, unsure', 'hat', .4, { accepted: false }],
    ['a pick that is not on the list', 'dog', .9, { accepted: false, heard: 'said_something_else' }],
  ])('%s', async (_n, pick, p, want) => {
    answerWith(picks(pick, p));
    expect(await observe({ answers: ['cat'] })).toMatchObject(want);
    expect(Object.keys(sent[0].body.tools[0].function.parameters.properties)).toEqual(['pick1', 'p1', 'pick2', 'p2']);
  });
});

it('a clip is raised to an even loudness and loses its silent edges; anything else is left alone', () => {
  const out = Buffer.from(evenWav(tone(900)), 'base64');
  expect(out.length).toBe(44 + (1600 + 8000) * 2);
  expect(out.readUInt32LE(40)).toBe(out.length - 44);
  expect(Math.abs(out.readInt16LE(44 + 4000 * 2))).toBeCloseTo(.7 * 32767, -1);
  expect([evenWav('AAAA'), evenWav(tone(0))]).toEqual(['AAAA', tone(0)]);
});
