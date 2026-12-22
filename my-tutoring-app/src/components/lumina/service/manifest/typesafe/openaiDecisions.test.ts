import { afterEach, describe, expect, it, vi } from 'vitest';
import { OPENAI_REASONED_MODEL, openaiDecisions } from './openaiDecisions';
import type { Question } from './typesafeClient';
import { withDataScope } from '../../aiProvider/dataScope';
import { runObservation } from '../../typesafe/observationKinds';
import { decideDialogue, assignmentOutcomeKind } from '../../typesafe/observeDialogue';
import { isSilentWav } from '../../typesafe/hearWordBlind';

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
afterEach(() => { sent.length = 0; vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('openaiDecisions', () => {
  it('text goes to the Decisions API with its state as data', async () => {
    answerWith({ answers: [{ name: 'pick', type: 'choice', choice: 'b', confidence: .6, probabilities: [{ value: 'a', probability: .2 }, { value: 'b', probability: .8 }] }], usage: {} });
    const r = await openaiDecisions({ task: 't' }, ASK, {});
    expect(sent[0].url).toMatch(/\/decisions$/);
    expect(sent[0].body.input[0].content[0]).toEqual({ type: 'input_json', data: { task: 't' } });
    expect(r.answers.pick).toMatchObject({ choice: 'b', probabilities: { a: .2, b: .8 } });
  });

  it.each([['sound', { media: [{ type: 'audio' as const, mime_type: 'audio/wav', data: 'AA' }] }, 'gpt-6.3-astra'], ['a reasoned question', { model: OPENAI_REASONED_MODEL }, 'gpt-6-luna']])(
    '%s goes to the Responses API, stores nothing, and its probabilities add up to 1', async (_n, opts, model) => {
      answerWith(written({ pick: { o0: .9, o1: .9 } }));
      const r = await openaiDecisions('s', ASK, opts);
      expect(sent[0].url).toMatch(/\/responses$/);
      expect(sent[0].body).toMatchObject({ model, store: false, reasoning: { effort: 'low' } });
      expect(r.answers.pick.probabilities).toEqual({ a: .5, b: .5 });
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

  it('asks its own questions of the reasoning model only when learner calls run on OpenAI at home', async () => {
    vi.stubEnv('LUMINA_LEARNER_AI', 'openai'); vi.stubEnv('LUMINA_HOME_SERVER', 'yes'); vi.stubEnv('VERCEL', '');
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
