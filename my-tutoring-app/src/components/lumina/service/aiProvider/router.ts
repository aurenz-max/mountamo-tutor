/**
 * Every AI call goes to OpenAI. This file decides whether a call may be made at all, by what it carries (`dataScope.ts`).
 *
 * `content` always may. `learner` may only with one of these set, because OpenAI may not receive a young child's data before it
 * has confirmed that it stores none of it:
 *   OPENAI_ZDR_APPROVED=yes   OpenAI has confirmed zero data retention for the account
 *   LUMINA_HOME_SERVER=yes    this server serves only Chris's own household (his choice, 2026-12-22). Ignored on Vercel, which
 *                             other families can reach.
 */
import type { GenerateContentParameters, GoogleGenAI } from '@google/genai';
import { currentDataScope, type DataScope } from './dataScope';
import { openaiClient, unsupported } from './openaiAdapter';

export function aiAllowed(scope: DataScope): boolean {
  if (scope === 'content') return true;
  const env = process.env;
  return env.OPENAI_ZDR_APPROVED === 'yes' || (env.LUMINA_HOME_SERVER === 'yes' && !env.VERCEL);
}

/** A call about a child on a server that may not send one. Nothing was sent. */
export class LearnerDataNotAllowed extends Error {
  constructor() {
    super('This server may not send a child\'s data to OpenAI: set LUMINA_HOME_SERVER=yes at home, or OPENAI_ZDR_APPROVED=yes once OpenAI has approved it.');
    this.name = 'LearnerDataNotAllowed';
  }
}

export function assertAiAllowed(scope: DataScope = currentDataScope()): void {
  if (!aiAllowed(scope)) throw new LearnerDataNotAllowed();
}

function check(p: GenerateContentParameters): void {
  assertAiAllowed();
  const why = unsupported(p);
  if (why) throw new Error(`OpenAI cannot take ${why}`);
}

/** The app's two model calls, typed as the SDK's `models` so every generator keeps its types. */
export type AiClient = { models: Pick<GoogleGenAI['models'], 'generateContent' | 'generateContentStream'> };

export const createAiClient = (): AiClient => ({
  models: {
    generateContent: async p => { check(p); return openaiClient.generateContent(p); },
    generateContentStream: async p => { check(p); return openaiClient.generateContentStream(p); },
  },
});
