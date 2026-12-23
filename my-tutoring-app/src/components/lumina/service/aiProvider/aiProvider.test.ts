import { afterEach, describe, expect, it, vi } from 'vitest';
import { currentDataScope, manifestScope, requestScope, withDataScope } from './dataScope';
import { buildRequest, openaiClient, unsupported } from './openaiAdapter';
import { dropAbsent, toOpenAISchema } from './openaiSchema';
import { aiAllowed, createAiClient, LearnerDataNotAllowed } from './router';

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

const LIST = { type: 'ARRAY', items: { type: 'OBJECT', properties: { a: { type: 'STRING' }, b: { type: 'INTEGER' }, c: { type: 'STRING', nullable: true } }, required: ['a', 'c'] } };
const answer = (body: object) => new Response(JSON.stringify(body), { status: 200 });

describe('what may go to OpenAI', () => {
  it('a call nobody marked carries a child, and a child scope cannot be undone further in', async () => {
    expect(currentDataScope()).toBe('learner');
    await withDataScope('content', async () => { await Promise.resolve(); expect(currentDataScope()).toBe('content'); });
    withDataScope('learner', () => withDataScope('content', () => expect(currentDataScope()).toBe('learner')));
  });

  it('lessons may always be written, and a child\'s own calls only after zero retention is approved', () => {
    vi.stubEnv('LUMINA_HOME_SERVER', ''); vi.stubEnv('OPENAI_ZDR_APPROVED', '');
    expect([aiAllowed('content'), aiAllowed('learner')]).toEqual([true, false]);
    vi.stubEnv('OPENAI_ZDR_APPROVED', 'yes');
    expect(aiAllowed('learner')).toBe(true);
  });

  it('a refused call sends nothing', async () => {
    vi.stubEnv('LUMINA_HOME_SERVER', ''); vi.stubEnv('OPENAI_ZDR_APPROVED', ''); vi.stubEnv('OPENAI_API_KEY', 'k');
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch);
    await expect(createAiClient().models.generateContent({ model: 'smart', contents: 'Mia, 5, said three' })).rejects.toThrow(LearnerDataNotAllowed);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('a home server may use OpenAI for its own children, a hosted one may not', () => {
    vi.stubEnv('LUMINA_HOME_SERVER', 'yes'); vi.stubEnv('VERCEL', ''); vi.stubEnv('OPENAI_ZDR_APPROVED', '');
    expect(aiAllowed('learner')).toBe(true);
    vi.stubEnv('VERCEL', '1');
    expect(aiAllowed('learner')).toBe(false);
  });

  it.each([
    ['generateItemDetail', {}, null, 'content'], ['generateItemDetail', {}, 'child-1', 'learner'],
    ['generateComponentContent', { config: { remediationFocus: 'reverses b and d' } }, null, 'learner'],
    ['judgeHandwriting', {}, null, 'learner'], [undefined, {}, null, 'learner'],
    ['buildCompleteExhibitFromManifest', { manifest: { learnerFree: true } }, 'child-1', 'content'],
    ['buildCompleteExhibitFromManifest', { manifest: {} }, null, 'learner'],
  ])('%s with %j and child %s is %s', (action, params, child, want) => expect(requestScope(action, params, child)).toBe(want));

  it('a manifest must carry the stamp itself', () => expect(manifestScope({ learnerFree: 'yes' })).toBe('learner'));

  it('a kind of sound it cannot take is refused', () => {
    const clip = (mimeType: string) => ({ model: 'smart', contents: [{ inlineData: { mimeType, data: 'AA' } }] });
    expect(unsupported(clip('audio/wav'))).toBeNull();
    expect(unsupported(clip('audio/webm'))).toBe('audio/webm');
  });
});

describe('schemas', () => {
  it('asks for optional fields as null and takes them out again, keeping a null the generator asked for', () => {
    const { schema, strict, wrapped } = toOpenAISchema(LIST);
    expect({ strict, wrapped }).toEqual({ strict: true, wrapped: true });
    const item = (schema as any).properties.value.items;
    expect(item.required).toEqual(['a', 'b', 'c']);
    expect([item.properties.a.type, item.properties.b.type]).toEqual(['string', ['integer', 'null']]);
    expect(dropAbsent([{ a: 'x', b: null, c: null }], LIST)).toEqual([{ a: 'x', c: null }]);
  });
  it('an open object has no strict form', () => expect(toOpenAISchema({ type: 'OBJECT', properties: { m: { type: 'OBJECT' } } }).strict).toBe(false));
});

describe('requests', () => {
  it('stores nothing, and sends temperature only without reasoning', () => {
    const fast = buildRequest({ model: 'fast', contents: 'hi', config: { temperature: 1 } }).body;
    const smart = buildRequest({ model: 'smart', contents: 'hi', config: { temperature: 1 } }).body;
    expect([fast.store, fast.reasoning.effort, fast.temperature]).toEqual([false, 'none', 1]);
    expect([smart.store, smart.reasoning.effort, smart.temperature]).toEqual([false, 'medium', undefined]);
  });

  it('canvas programs go to the author model, and code execution becomes a reminder to check the sums', () => {
    expect(buildRequest({ model: 'author', contents: 'hi' }).body.model).toBe('gpt-6.1-terra');
    const solver = { model: 'smart', contents: 'hi', config: { tools: [{ codeExecution: {} }] } };
    expect(unsupported(solver)).toBeNull();
    const { body } = buildRequest(solver);
    expect([body.tools, body.instructions]).toEqual([undefined, expect.stringContaining('no code tool')]);
  });

  it('a search tool becomes OpenAI web search, with reasoning on even in the light tier', () => {
    const p = { model: 'fast', contents: 'hi', config: { tools: [{ googleSearch: {} }] } };
    expect(unsupported(p)).toBeNull();
    expect(buildRequest(p).body).toMatchObject({ tools: [{ type: 'web_search' }], reasoning: { effort: 'low' } });
    expect(unsupported({ ...p, config: { tools: [{ googleMaps: {} } as never] } })).toBe('the googleMaps tool');
  });

  it('a tool loop gets its calls back with their ids and returns the model\'s own output', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'k');
    const output = [{ type: 'reasoning', id: 'rs', encrypted_content: 'e' }, { type: 'function_call', call_id: 'c1', name: 'look', arguments: '{"n":2}' }];
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => answer({ status: 'completed', output, usage: { input_tokens: 10, output_tokens: 5 } }));
    vi.stubGlobal('fetch', fetch);
    const r = await openaiClient.generateContent({ model: 'smart', contents: 'go' });
    expect(r.functionCalls).toEqual([{ id: 'c1', name: 'look', args: { n: 2 } }]);
    const next = buildRequest({ model: 'smart', contents: [{ role: 'user', parts: [{ text: 'go' }] }, r.candidates![0].content!,
      { role: 'user', parts: [{ functionResponse: { id: 'c1', name: 'look', response: { output: 'seen' } } }] }] }).body.input;
    expect(next.slice(1)).toEqual([...output, { type: 'function_call_output', call_id: 'c1', output: '"seen"' }]);
  });

  it('a strict schema OpenAI refuses goes again as a guide', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'k');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const sent: boolean[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
      sent.push(JSON.parse(String(init.body)).text.format.strict);
      return sent.length === 1 ? new Response(JSON.stringify({ error: { message: 'Invalid schema' } }), { status: 400 })
        : answer({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: '{"value":[]}' }] }] });
    }));
    expect((await openaiClient.generateContent({ model: 'fast', contents: 'x', config: { responseSchema: LIST as never } })).text).toBe('[]');
    expect(sent).toEqual([true, false]);
  });
});

it('a clip is asked on Chat Completions, and an optional answer field is left optional instead of null', async () => {
  const bodies: any[] = [];
  vi.stubEnv('OPENAI_API_KEY', 'k');
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => { bodies.push(JSON.parse(String(init.body)));
    return new Response(JSON.stringify({ choices: [{ message: { tool_calls: [{ function: { name: 'answer', arguments: '{"heard":"cat"}' } }] } }],
      usage: { prompt_tokens: 110, completion_tokens: 10, prompt_tokens_details: { audio_tokens: 10 } } })); }));
  try {
    const r = await openaiClient.generateContent({ model: 'smart', contents: [{ parts: [{ inlineData: { mimeType: 'audio/wav', data: 'AA' } }, { text: 'What?' }] }],
      config: { responseMimeType: 'application/json', responseSchema: { type: 'OBJECT', properties: { heard: { type: 'STRING' }, note: { type: 'STRING' } }, required: ['heard'] } } } as any);
    expect(JSON.parse(r.text!)).toEqual({ heard: 'cat' });
    expect((r.usageMetadata as any).usd).toBeCloseTo((100 * 2.5 + 10 * 32 + 10 * 10) / 1e6, 8);
    expect(bodies[0]).toMatchObject({ model: 'gpt-audio-1.5', store: false });
    expect(bodies[0].tools[0].function).toMatchObject({ strict: false, parameters: { properties: { note: { type: 'string' } }, required: ['heard'] } });
  } finally { vi.unstubAllEnvs(); vi.unstubAllGlobals(); }
});
