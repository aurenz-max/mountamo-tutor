/**
 * The agent kit's read-and-answer loop: for an agent that reads records through tools and ends with one checked answer,
 * and writes nothing a child sees (the child agent first, `childAgent/askChild.ts`). It is the kit's second loop beside
 * `authorLoop.ts`, which builds items; this one has no items, no look stage and no salvage.
 *
 * The agent supplies its tools and a finish tool whose arguments code checks. A finish that fails goes back once with
 * the reasons; the second finish stands as `take` leaves it. Calls inside a turn run in the order the model made them.
 * Every turn is in the trace with its cost.
 */
import type { Content, FunctionCall, FunctionDeclaration, Part } from '../aiProvider/aiTypes';
import { ai } from '../aiClient';
import { priceCall } from '../spend/spendMeter';
import type { Args, ToolTrace } from './authorLoop';

export interface AskTool { decl: FunctionDeclaration; run(args: Args): unknown }

/** What code makes of a finish: done, or sent back with what to fix (only once; the second finish is `last: true`). */
export type FinishOutcome<A> = { done: A } | { again: Args };

export interface AskSpec<A> {
  tag: string;
  model?: string;
  system: string;
  start: string;
  /** Said when a turn has no tool call. */
  nudge: string;
  tools: AskTool[];
  finish: { decl: FunctionDeclaration; take(args: Args, last: boolean): FinishOutcome<A> };
  maxTurns: number;
  deadlineMs: number;
  signal?: AbortSignal;
}

export interface AskRun<A> { result: A | null; turns: number; usd: number; calls: ToolTrace[]; seconds: number }

export async function runAsk<A>(spec: AskSpec<A>): Promise<AskRun<A>> {
  const started = Date.now(), elapsed = () => Date.now() - started;
  const contents: Content[] = [{ role: 'user', parts: [{ text: spec.start }] }];
  const decls = [...spec.tools.map(t => t.decl), spec.finish.decl];
  const calls: ToolTrace[] = [];
  let turns = 0, usd = 0, sentBack = false, result: A | null = null;

  while (result === null && turns < spec.maxTurns && elapsed() < spec.deadlineMs && !spec.signal?.aborted) {
    turns++;
    const remaining = spec.deadlineMs - elapsed();
    const abortSignal = spec.signal ? AbortSignal.any([spec.signal, AbortSignal.timeout(remaining)]) : AbortSignal.timeout(remaining);
    const response = await ai.models.generateContent({
      model: spec.model ?? 'smart',
      contents,
      config: { systemInstruction: spec.system, tools: [{ functionDeclarations: decls }], abortSignal },
    });
    usd += priceCall(response.usageMetadata);
    const modelContent = response.candidates?.[0]?.content;
    if (!modelContent) break;
    contents.push(modelContent);
    const asked: FunctionCall[] = response.functionCalls ?? [];
    if (!asked.length) {
      calls.push({ turn: turns, name: '(text, no tool call)', ok: false });
      contents.push({ role: 'user', parts: [{ text: spec.nudge }] });
      continue;
    }
    const outputs: unknown[] = [];
    for (const c of asked) {
      const tool = spec.tools.find(t => t.decl.name === c.name);
      let out: unknown;
      if (c.name === spec.finish.decl.name) {
        if (result !== null) out = { error: 'already answered' };
        else {
          const taken = spec.finish.take(c.args ?? {}, sentBack);
          if ('done' in taken) { result = taken.done; out = { ok: true }; } else { sentBack = true; out = taken.again; }
        }
      } else if (!tool) out = { error: `no tool called ${c.name}` };
      else {
        try { out = tool.run(c.args ?? {}); } catch (e) { out = { error: e instanceof Error ? e.message : String(e) }; }
      }
      const err = (out as { error?: string } | undefined)?.error;
      calls.push({ turn: turns, name: c.name ?? '?', ok: !err, ...(err ? { note: err.slice(0, 160) } : {}) });
      outputs.push(out);
    }
    const parts: Part[] = asked.map((c, i) => ({ functionResponse: { id: c.id, name: c.name, response: { output: outputs[i] } } }));
    if (result === null && spec.deadlineMs - elapsed() < 20_000) parts.push({ text: 'Time is nearly up. Call answer now with what you have read.' });
    contents.push({ role: 'user', parts });
  }
  return { result, turns, usd, calls, seconds: +(elapsed() / 1000).toFixed(1) };
}
