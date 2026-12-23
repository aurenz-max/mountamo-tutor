/**
 * OpenAI behind the two calls the app makes on `ai.models`. Generators keep their the model-shaped request and read a
 * The model-shaped answer; this file translates both ways, so no generator names a company.
 *
 * Text and tool loops go to the Responses API, pictures to the Images API. Every text request sets `store: false`.
 * Docs: https://developers.openai.com/api/docs/guides/reasoning, .../guides/structured-outputs, .../guides/image-generation
 */
import type { Content, FunctionCall, GenerateContentParameters, GenerateContentResponse, Part } from './aiTypes';
import { dropAbsent, toOpenAISchema, toToolSchema, type AISchema } from './openaiSchema';

type Json = Record<string, any>;
const BASE = () => process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
const DEFAULT_TIMEOUT_MS = 300_000;
const RETRIES = 2;

/** The model that takes each AI tier's work, as `model` or `model:effort`. */
export const openaiModels = () => ({
  fast: process.env.LUMINA_OPENAI_FAST || 'gpt-6-luna',
  // On 18 lesson activities checked for mistakes this matched gpt-6.1-terra (17 defects against 16) at about a fifth of the price
  // (2026-12-22). At low effort it made 23.
  smart: process.env.LUMINA_OPENAI_SMART || 'gpt-6-luna:medium',
  /** Writes canvas programs. Luna's were cheaper but one of three failed and two gave the answer away or drew the scale wrong;
   *  Terra's three all passed for 2 to 5 cents each (2026-12-22). */
  author: process.env.LUMINA_OPENAI_AUTHOR || 'gpt-6.1-terra',
  /** Takes sound (`hearClip`). */
  hear: process.env.LUMINA_OPENAI_HEAR || 'gpt-audio-1.5',
  image: process.env.LUMINA_OPENAI_IMAGE || 'gpt-image-2.6-flare',
});

// [input, cached input, output] USD per 1M tokens, https://developers.openai.com/api/docs/pricing.md on 2026-12-22.
const PRICES: Array<[RegExp, number, number, number]> = [
  [/^gpt-image/, 5, 1.25, 30],
  [/luna/, 0.1, 0.01, 0.5],
  [/terra/, 1, 0.05, 5],
  [/sol/, 2, 0.1, 10],
  [/^gpt-audio/, 2.5, 2.5, 10],
  // Any other model is counted at the highest text price, so the meter never reads low.
  [/./, 8, 0.4, 40],
];
export function openaiUsd(model: string, input: number, cached: number, output: number): number {
  const [, i, c, o] = PRICES.find(([re]) => re.test(model)) ?? PRICES[PRICES.length - 1];
  return (Math.max(0, input - cached) * i + cached * c + output * o) / 1e6;
}

const wantsImage = (p: GenerateContentParameters) =>
  /image/.test(p.model) || (p.config?.responseModalities ?? []).some(m => String(m).toLowerCase() === 'image');

// ── The request ─────────────────────────────────────────────────────────────────

/** The model's own output items, kept on the content a tool loop pushes back, so its reasoning goes with the next turn. */
const OUTPUT = Symbol('openaiOutput');

function toContents(contents: unknown): Content[] {
  const list = Array.isArray(contents) ? contents : [contents];
  const out: Content[] = [];
  for (const x of list) {
    if (x && typeof x === 'object' && 'parts' in x) { out.push(x as Content); continue; }
    const part = (typeof x === 'string' ? { text: x } : x) as Part;
    const last = out[out.length - 1];
    if (last && last.role === undefined) last.parts!.push(part); else out.push({ parts: [part] });
  }
  return out;
}

const parts = (contents: unknown) => toContents(contents).flatMap(c => c.parts ?? []);

const SOUND = /^audio\/(x-)?(wav|wave|mpeg|mp3)\b/;
const hasSound = (p: GenerateContentParameters) => parts(p.contents).some(x => SOUND.test(x.inlineData?.mimeType ?? ''));

/** Why this call cannot run on OpenAI, or null: a tool with no counterpart, or a file that is not text, a picture or WAV/MP3 sound. */
export function unsupported(p: GenerateContentParameters): string | null {
  const tool = (p.config?.tools ?? []).find(t => !['functionDeclarations', 'codeExecution', 'googleSearch'].some(k => k in (t as Json)));
  if (tool) return `the ${Object.keys(tool)[0]} tool`;
  for (const part of parts(p.contents)) {
    if (part.fileData) return 'a file reference';
    const mime = part.inlineData?.mimeType;
    if (mime && !mime.startsWith('image/') && !SOUND.test(mime)) return mime;
  }
  if (/tts|embedding|decision|live/.test(p.model)) return p.model;
  return null;
}

function toInput(contents: unknown): Json[] {
  const items: Json[] = [];
  for (const c of toContents(contents)) {
    const raw = (c as Json)[OUTPUT as unknown as string] as Json[] | undefined;
    if (raw) { items.push(...raw); continue; }
    const model = c.role === 'model';
    let message: Json[] = [];
    const flush = () => { if (message.length) items.push({ role: model ? 'assistant' : 'user', content: message }); message = []; };
    for (const part of c.parts ?? []) {
      if (part.functionCall) {
        flush();
        items.push({ type: 'function_call', call_id: part.functionCall.id ?? part.functionCall.name, name: part.functionCall.name, arguments: JSON.stringify(part.functionCall.args ?? {}) });
      } else if (part.functionResponse) {
        flush();
        const r = part.functionResponse;
        items.push({ type: 'function_call_output', call_id: r.id ?? r.name, output: JSON.stringify(r.response?.output ?? r.response ?? {}) });
      } else if (part.inlineData) {
        message.push({ type: 'input_image', image_url: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`, detail: 'auto' });
      } else if (part.text && !part.thought) {
        message.push({ type: model ? 'output_text' : 'input_text', text: part.text });
      }
    }
    flush();
  }
  return items;
}

const systemText = (s: unknown): string => parts(s ?? []).map(p => p?.text ?? '').filter(Boolean).join('\n\n');

interface Built { body: Json; schema?: AISchema; wrapped: boolean; json: boolean }

export function buildRequest(p: GenerateContentParameters): Built {
  const config = p.config ?? {};
  const names = openaiModels();
  const fast = p.model === 'fast';
  const [model, own] = (fast ? names.fast : p.model === 'author' ? names.author : names.smart).split(':');
  const level = String(config.thinkingConfig?.thinkingLevel ?? '').toLowerCase();
  // The light tier runs without reasoning, the smart tier starts at low.
  // `high` took over 150 s to write one media-player lesson; `medium` took 38 s and passed the same checks (2026-12-22).
  const searches = (config.tools ?? []).some(t => 'googleSearch' in (t as Json));
  const effort = level === 'high' ? 'medium' : ['low', 'medium'].includes(level) ? level : own ?? (fast && !searches && /luna/.test(model) ? 'none' : 'low');
  const json = config.responseMimeType === 'application/json' || !!config.responseSchema;
  const body: Json = {
    model, store: false, input: toInput(p.contents),
    reasoning: { effort, ...(config.thinkingConfig?.includeThoughts && effort !== 'none' ? { summary: 'auto' } : {}) },
    include: ['reasoning.encrypted_content'],
  };
  let instructions = systemText(config.systemInstruction);
  let wrapped = false;
  const schema = config.responseSchema as AISchema | undefined;
  if (schema) {
    const converted = toOpenAISchema(schema);
    wrapped = converted.wrapped;
    body.text = { format: { type: 'json_schema', name: 'answer', strict: converted.strict, schema: converted.schema } };
  } else if (json) {
    // JSON mode cannot return a bare list, so a schema-less call is asked in words and its fence is removed.
    instructions = [instructions, 'Reply with valid JSON only: no code fence and no other words.'].filter(Boolean).join('\n\n');
  }
  if ((config.tools ?? []).some(t => 'codeExecution' in (t as Json))) {
    // OpenAI's code tool costs 3 cents a session, more than the whole worked example. Reasoning does this arithmetic.
    instructions = [instructions, 'There is no code tool here. Work out and check every calculation yourself before you write it.'].filter(Boolean).join('\n\n');
  }
  if (instructions) body.instructions = instructions;
  const declarations = (config.tools ?? []).flatMap(t => ((t as Json).functionDeclarations ?? []) as Json[]);
  if (declarations.length) {
    body.tools = declarations.map(d => ({ type: 'function', name: d.name, description: d.description, strict: false,
      parameters: toToolSchema(d.parametersJsonSchema ?? d.parameters ?? { type: 'object', properties: {} }) }));
  }
  if (searches) body.tools = [...(body.tools ?? []), { type: 'web_search' }];
  // Sampling is refused with reasoning on. The output limit counts reasoning, so a reasoning call gets room for it.
  if (effort === 'none' && config.temperature !== undefined) body.temperature = config.temperature;
  if (config.maxOutputTokens) body.max_output_tokens = Math.max(16, config.maxOutputTokens + (effort === 'none' ? 0 : 4000));
  return { body, schema, wrapped, json };
}

// ── The answer ──────────────────────────────────────────────────────────────────

function toAnswerText(text: string, b: Built): string {
  if (!b.json || !text) return text;
  const bare = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  if (!b.schema) return bare;
  try {
    const parsed = JSON.parse(bare);
    return JSON.stringify(dropAbsent(b.wrapped ? parsed.value : parsed, b.schema));
  } catch { return bare; } // cut off at the output limit: the caller's own parser reports it
}

function toResponse(r: Json, b: Built): GenerateContentResponse {
  const output = (r.output ?? []) as Json[];
  const messages = output.filter(o => o.type === 'message').flatMap(o => (o.content ?? []) as Json[]);
  const text = toAnswerText(messages.filter(c => c.type === 'output_text').map(c => c.text).join(''), b);
  const refused = messages.some(c => c.type === 'refusal');
  const calls: FunctionCall[] = output.filter(o => o.type === 'function_call').map(o => {
    let args: Json = {};
    try { args = JSON.parse(o.arguments || '{}'); } catch { /* the tool reports its missing fields */ }
    return { id: o.call_id, name: o.name, args };
  });
  const thoughts = output.filter(o => o.type === 'reasoning').flatMap(o => ((o.summary ?? []) as Json[]).map(s => s.text)).filter(Boolean);
  const content = { role: 'model', parts: [...thoughts.map(t => ({ text: t, thought: true })), ...(text ? [{ text }] : []), ...calls.map(functionCall => ({ functionCall }))] };
  Object.defineProperty(content, OUTPUT, { value: output, enumerable: true });
  const finishReason = refused ? 'SAFETY' : r.status === 'incomplete' ? 'MAX_TOKENS' : 'STOP';
  return { text: text || undefined, functionCalls: calls.length ? calls : undefined, candidates: [{ content, finishReason }],
    modelVersion: b.body.model, usageMetadata: usage(b.body.model, r.usage, output.filter(o => o.type === 'web_search_call').length) } as unknown as GenerateContentResponse;
}

/** Each web search is billed on its own. */
const SEARCH_USD = 0.01;

function usage(model: string, u: Json | undefined, searches = 0) {
  const input = u?.input_tokens ?? 0, output = u?.output_tokens ?? 0;
  const cached = u?.input_tokens_details?.cached_tokens ?? 0, thought = u?.output_tokens_details?.reasoning_tokens ?? 0;
  return { promptTokenCount: input, cachedContentTokenCount: cached, candidatesTokenCount: output - thought, thoughtsTokenCount: thought,
    billedModel: model, usd: openaiUsd(model, input, cached, output) + searches * SEARCH_USD };
}

// ── Transport ───────────────────────────────────────────────────────────────────

export class OpenAIError extends Error { constructor(readonly status: number, message: string) { super(`OpenAI ${status}: ${message}`); } }

const signalOf = (p: GenerateContentParameters) => {
  const limit = AbortSignal.timeout(p.config?.httpOptions?.timeout ?? DEFAULT_TIMEOUT_MS);
  return p.config?.abortSignal ? AbortSignal.any([p.config.abortSignal, limit]) : limit;
};

async function send(path: string, body: Json | FormData, signal: AbortSignal): Promise<Response> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('OPENAI_API_KEY is not set');
  const form = body instanceof FormData;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${BASE()}${path}`, { method: 'POST', signal,
      headers: { Authorization: `Bearer ${key}`, ...(form ? {} : { 'Content-Type': 'application/json' }) }, body: form ? body : JSON.stringify(body) });
    if (res.ok) return res;
    const text = await res.text();
    let detail: Json | undefined;
    try { detail = JSON.parse(text).error; } catch { /* not JSON */ }
    // An empty account answers 429 too; waiting does not help it.
    const wait = (res.status === 429 && detail?.code !== 'insufficient_quota') || res.status >= 500;
    if (!wait || attempt >= RETRIES) throw new OpenAIError(res.status, detail?.message ?? text.slice(0, 400));
    const after = Number(res.headers.get('retry-after'));
    await new Promise(r => setTimeout(r, after > 0 && after <= 20 ? after * 1000 : 500 * 2 ** attempt));
    signal.throwIfAborted();
  }
}

/** One text request. A schema OpenAI will not take strictly is sent again as a guide instead of failing the lesson. */
async function respond(p: GenerateContentParameters, b: Built, stream: boolean): Promise<Response> {
  const signal = signalOf(p);
  const post = () => send('/responses', stream ? { ...b.body, stream: true } : b.body, signal);
  try {
    return await post();
  } catch (e) {
    if (!(e instanceof OpenAIError) || e.status !== 400) throw e;
    if (b.body.text?.format?.strict && /schema/i.test(e.message)) {
      console.warn(`[openai] strict schema refused, sent as a guide: ${e.message}`);
      b.body.text.format.strict = false;
    } else if (b.body.reasoning?.summary && /summary/i.test(e.message)) {
      delete b.body.reasoning.summary;
    } else throw e;
    return post();
  }
}

// ── Sound ───────────────────────────────────────────────────────────────────────

/** Audio input, USD per 1M tokens. The model's text price is in PRICES. */
const SOUND_USD = 32;
const ANSWER = 'answer';
export interface SoundClip { mimeType: string; data: string }

/**
 * One question about a clip. GPT-Audio takes sound only on Chat Completions and has no answer format there, so a `schema` is
 * sent as the one tool it must call. (Luna, Terra and Sol refuse sound; the one Responses model that takes it costs about four times
 * as much, and Chris ruled it out on 2026-12-23.)
 */
export async function hearClip(ask: { system?: string; text: string; clips: SoundClip[]; schema?: Json; strict?: boolean }, signal: AbortSignal) {
  const model = openaiModels().hear;
  const r = await (await send('/chat/completions', {
    model, store: false, modalities: ['text'], temperature: 0,
    messages: [...(ask.system ? [{ role: 'system', content: ask.system }] : []), { role: 'user', content: [...(ask.text ? [{ type: 'text', text: ask.text }] : []),
      ...ask.clips.map(c => ({ type: 'input_audio', input_audio: { data: c.data, format: /mp/.test(c.mimeType) ? 'mp3' : 'wav' } }))] }],
    ...(ask.schema ? { tools: [{ type: 'function', function: { name: ANSWER, strict: ask.strict ?? true, parameters: ask.schema } }],
      tool_choice: { type: 'function', function: { name: ANSWER } } } : {}),
  }, signal)).json() as Json;
  const message = r.choices?.[0]?.message ?? {};
  const input = r.usage?.prompt_tokens ?? 0, output = r.usage?.completion_tokens ?? 0, sound = r.usage?.prompt_tokens_details?.audio_tokens ?? 0;
  return { model, text: String((ask.schema ? message.tool_calls?.[0]?.function?.arguments : message.content) ?? ''),
    usage: { input_tokens: input, output_tokens: output, usd: openaiUsd(model, input - sound, 0, output) + sound * SOUND_USD / 1e6 } };
}

async function soundAnswer(p: GenerateContentParameters): Promise<GenerateContentResponse> {
  const b = buildRequest(p), given = parts(p.contents), format = b.body.text?.format;
  // GPT-Audio refuses a tool field that may be null (400, 2026-12-23), so optional fields are left optional and the schema is a guide.
  const optional = !!format && !b.wrapped && JSON.stringify(format.schema).includes('"null"');
  const { model, text, usage: u } = await hearClip({ system: b.body.instructions, text: given.map(x => x.text ?? '').filter(Boolean).join('\n\n'),
    clips: given.flatMap(x => (SOUND.test(x.inlineData?.mimeType ?? '') ? [{ mimeType: x.inlineData!.mimeType!, data: x.inlineData!.data! }] : [])),
    schema: optional ? toToolSchema(b.schema) as Json : format?.schema, strict: optional ? false : format?.strict }, signalOf(p));
  return { ...toResponse({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text }] }] }, b), modelVersion: model,
    usageMetadata: { promptTokenCount: u.input_tokens, candidatesTokenCount: u.output_tokens, billedModel: model, usd: u.usd } } as unknown as GenerateContentResponse;
}

// ── Pictures ────────────────────────────────────────────────────────────────────

// Edges are multiples of 16; each is close to a million pixels.
const SIZES: Record<string, string> = { '1:1': '1024x1024', '16:9': '1360x768', '9:16': '768x1360', '4:3': '1152x864', '3:4': '864x1152', '3:2': '1248x832', '2:3': '832x1248' };

async function image(p: GenerateContentParameters): Promise<GenerateContentResponse> {
  const model = openaiModels().image;
  const given = parts(p.contents);
  const prompt = [systemText(p.config?.systemInstruction), ...given.map(x => x.text ?? '')].filter(Boolean).join('\n\n');
  const settings: Record<string, string> = { model, prompt, size: SIZES[p.config?.imageConfig?.aspectRatio ?? '1:1'] ?? '1024x1024',
    quality: process.env.LUMINA_OPENAI_IMAGE_QUALITY || 'medium', output_format: 'jpeg' };
  const pictures = given.flatMap(x => (x.inlineData?.data ? [x.inlineData] : []));
  let res: Response;
  if (pictures.length) {
    const form = new FormData();
    for (const [k, v] of Object.entries(settings)) form.append(k, v);
    pictures.forEach((d, i) => form.append('image[]', new Blob([Buffer.from(d.data!, 'base64')], { type: d.mimeType }), `reference-${i}.${(d.mimeType ?? 'image/png').split('/')[1]}`));
    res = await send('/images/edits', form, signalOf(p));
  } else res = await send('/images/generations', settings, signalOf(p));
  const r = await res.json() as Json;
  const made = ((r.data ?? []) as Json[]).filter(d => d.b64_json).map(d => ({ inlineData: { mimeType: 'image/jpeg', data: d.b64_json } }));
  return { candidates: [{ content: { role: 'model', parts: made }, finishReason: 'STOP' }], modelVersion: model,
    usageMetadata: usage(model, r.usage) } as unknown as GenerateContentResponse;
}

// ── The two calls ───────────────────────────────────────────────────────────────

async function* events(res: Response): AsyncGenerator<Json> {
  const decoder = new TextDecoder();
  let buffer = '';
  for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) if (line.startsWith('data:') && line.slice(5).trim() !== '[DONE]') yield JSON.parse(line.slice(5));
  }
}

const chunk = (part: Part) => ({ candidates: [{ content: { role: 'model', parts: [part] } }] }) as unknown as GenerateContentResponse;

export const openaiClient = {
  async generateContent(p: GenerateContentParameters): Promise<GenerateContentResponse> {
    if (wantsImage(p)) return image(p);
    if (hasSound(p)) return soundAnswer(p);
    const b = buildRequest(p);
    const r = await (await respond(p, b, false)).json() as Json;
    if (r.status === 'failed') throw new OpenAIError(500, r.error?.message ?? 'the response failed');
    return toResponse(r, b);
  },

  /** Thought summaries stream as they arrive. A JSON answer comes whole at the end, because its unused fields are removed first. */
  async generateContentStream(p: GenerateContentParameters): Promise<AsyncGenerator<GenerateContentResponse>> {
    if (hasSound(p)) { const whole = await soundAnswer(p); return (async function* () { yield whole; })(); }
    const b = buildRequest(p);
    const res = await respond(p, b, true);
    return (async function* () {
      let started = false;
      for await (const e of events(res)) {
        if (e.type === 'response.reasoning_summary_text.delta') yield chunk({ text: e.delta, thought: true });
        else if (e.type === 'response.output_text.delta') {
          if (!b.json) yield chunk({ text: e.delta });
          else if (!started) { started = true; yield chunk({ text: ' ' }); } // tells the caller the answer has begun
        } else if (e.type === 'response.completed' || e.type === 'response.incomplete') {
          const done = toResponse(e.response, b);
          yield (b.json && done.text ? { ...chunk({ text: done.text }), usageMetadata: done.usageMetadata } : { usageMetadata: done.usageMetadata }) as GenerateContentResponse;
          return;
        } else if (e.type === 'response.failed' || e.type === 'error') {
          throw new OpenAIError(500, e.response?.error?.message ?? e.message ?? 'the stream failed');
        }
      }
      throw new OpenAIError(500, 'the stream ended early');
    })();
  },
};
