import { createHmac, randomUUID } from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';
import { CHILD_HEADER } from '@/lib/activeChild';
import { openLearningObservations, type LearningObservationPacket } from './learningObservationPacket';

/** What a generation request carries besides its body: the learner's token and the backend-signed observation packet. */
export interface GenerationRequestInit { authorization?: string | null; learningObservations?: unknown; /** The child who is playing (`lib/activeChild.ts`); the backend checks it is this login's. */ child?: string | null }

// Request-local only. Never put learner credentials or the packet in config, globals or output.
const requests = new AsyncLocalStorage<{ authorization: string; child: string | null; lessonId: string; observations: LearningObservationPacket | null;
  memo: Map<string, Promise<unknown>> }>();

/**
 * Run one generation request. The observation packet is verified once here,
 * against the same key the backend signed it with; consumers read it through
 * `deliveredLearningObservations()` and make no backend call. A bare
 * authorization string is accepted for callers that carry no packet.
 */
export function withGenerationRequest<T>(init: GenerationRequestInit | string | null, run: () => T): T {
  const { authorization = null, learningObservations, child = null } = init !== null && typeof init === 'object' ? init : { authorization: init } as GenerationRequestInit;
  const observations = openLearningObservations(learningObservations, process.env.LUMINA_GENERATION_SIGNING_KEY);
  return requests.run({ authorization: authorization ?? '', child, lessonId: randomUUID(), observations, memo: new Map() }, run);
}

/** Run `make` once per key within this generation request; every later caller shares the result. Outside a request it just runs. */
export function requestMemo<T>(key: string, make: () => Promise<T>): Promise<T> {
  const memo = requests.getStore()?.memo;
  if (!memo) return make();
  if (!memo.has(key)) memo.set(key, make());
  return memo.get(key) as Promise<T>;
}

/** This request's lesson id, or null outside a wrapped request. */
export function currentLessonId(): string | null {
  return requests.getStore()?.lessonId ?? null;
}

/** The verified observation packet this request arrived with, or null (unadapted generation). */
export function deliveredLearningObservations(): LearningObservationPacket | null {
  return requests.getStore()?.observations ?? null;
}

/** Signed, request-scoped generation-server call: a write with authority (retest receipts), and the pictures a lesson needs. */
export async function backend(path: string, value: unknown, waitMs = 5000) {
  const ctx = requests.getStore();
  const key = process.env.LUMINA_GENERATION_SIGNING_KEY;
  if (!ctx?.authorization.startsWith('Bearer ') || !key || key.length < 32) return null;
  const body = JSON.stringify(value);
  const time = String(Math.floor(Date.now() / 1000));
  const signature = createHmac('sha256', key).update(`${path}\n${time}\n${ctx.authorization}\n${body}`).digest('hex');
  const response = await fetch(`${process.env.LUMINA_BACKEND_URL || 'http://localhost:8000'}${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: ctx.authorization,
      ...(ctx.child ? { [CHILD_HEADER]: ctx.child } : {}),
      'x-lumina-time': time, 'x-lumina-signature': signature }, body, signal: AbortSignal.timeout(waitMs),
  });
  return response.ok ? response.json() : null;
}
