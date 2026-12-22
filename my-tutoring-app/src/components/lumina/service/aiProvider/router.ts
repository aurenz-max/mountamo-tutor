/**
 * Picks the company for each AI call, by what the call carries (`dataScope.ts`).
 *
 *   LUMINA_CONTENT_AI=openai   lessons and pictures with nothing about a child
 *   LUMINA_LEARNER_AI=openai   everything else, and only with one of these beside it:
 *                                OPENAI_ZDR_APPROVED=yes   OpenAI has confirmed zero data retention for the account
 *                                LUMINA_HOME_SERVER=yes    this server serves only Chris's own household (his choice, 2026-12-22).
 *                                                          Ignored on Vercel, which other families can reach.
 *
 * Both default to Gemini. A call OpenAI cannot run stays on Gemini (none is known today).
 */
import type { GenerateContentParameters, GoogleGenAI } from '@google/genai';
import { currentDataScope, type DataScope } from './dataScope';
import { openaiClient, unsupported } from './openaiAdapter';

export function providerFor(scope: DataScope): 'openai' | 'gemini' {
  if (scope === 'content') return process.env.LUMINA_CONTENT_AI === 'openai' ? 'openai' : 'gemini';
  const env = process.env;
  const allowed = env.OPENAI_ZDR_APPROVED === 'yes' || (env.LUMINA_HOME_SERVER === 'yes' && !env.VERCEL);
  return env.LUMINA_LEARNER_AI === 'openai' && allowed ? 'openai' : 'gemini';
}

const said = new Set<string>();
function useOpenAI(p: GenerateContentParameters): boolean {
  if (providerFor(currentDataScope()) !== 'openai') return false;
  const why = unsupported(p);
  if (why && !said.has(why)) { said.add(why); console.warn(`[ai] ${why} is not on OpenAI: that call stays on Gemini`); }
  return !why;
}

/** Puts the choice in front of the client's two calls and returns the client. */
export function routeClient(client: GoogleGenAI): GoogleGenAI {
  const models = client.models;
  const generate = models.generateContent.bind(models);
  const stream = models.generateContentStream.bind(models);
  models.generateContent = async p => (useOpenAI(p) ? openaiClient.generateContent(p) : generate(p));
  models.generateContentStream = async p => (useOpenAI(p) ? openaiClient.generateContentStream(p) : stream(p));
  return client;
}
