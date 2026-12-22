import 'server-only';
import { systemOne, typesafeConfigured, type Question } from '../manifest/typesafe/typesafeClient';
import { isGeminiDecisionModel, type MediaBlock } from '../manifest/typesafe/geminiDecisions';
import { OPENAI_REASONED_MODEL } from '../manifest/typesafe/openaiDecisions';
import { providerFor } from '../aiProvider/router';
import type { ObservationAssessment } from '../../components/live-activity/runtime/observationContract';

/**
 * One kind of JEV observation: a fixed question set over a bounded state, and a pure
 * decision over the answers. A kind classifies; it never plans teaching and never
 * speaks. Who may act on a decision is the CLIENT observer's contract, not this one:
 * only `assignment_outcome` has a runtime consumer, every other kind is advisory.
 *
 * Adding a kind means adding its questions, its state builder and its decision here,
 * plus a real-model case set. It does not mean a primitive-specific branch (TW-10).
 */
export interface ObservationKind<Request, Decision> {
  id: string;
  timeoutMs: number;
  /** Fixed, or built per request when the options are the item's own (`spoken_miss`: one option per known miss). */
  questions: Record<string, Question> | ((request: Request) => Record<string, Question>);
  /** The exact model input. Kept inspectable on every decision. */
  state: (request: Request) => unknown;
  decide: (request: Request, answers: any, ms: number, model?: string) => Decision;
  abstain: (reason: string, ms?: number) => Decision;
  /** A kind that runs on another System One model (a `gemini-decision-*`) instead of Jev. */
  model?: string;
  /** What differs when the learner's calls run on OpenAI: its model reads differently, so a kind can need its own. */
  openai?: { questions?: Record<string, Question>; state?: (request: Request) => unknown };
  /** Media the model reads beside the state (the learner's own audio). Only a Gemini Decisions model reads it. */
  media?: (request: Request) => MediaBlock[];
}

/** The reasoning model answers in about 1.6 s (2.6 s at the 90th percentile), so a 3 s budget would drop answers. */
const OPENAI_TIMEOUT_MS = 6000;

export type Assessed = { assessment?: ObservationAssessment };
/** `cancelled` is the caller's own abort (a superseded turn), so the upstream call stops with it. */
export async function runObservation<Request, Decision extends Assessed>(kind: ObservationKind<Request, Decision>, request: Request,
    cancelled?: AbortSignal): Promise<Decision> {
  const onOpenAI = isGeminiDecisionModel(kind.model) && providerFor('learner') === 'openai';
  const own = onOpenAI ? kind.openai : undefined;
  if (!(isGeminiDecisionModel(kind.model) ? !!(onOpenAI ? process.env.OPENAI_API_KEY : process.env.GEMINI_API_KEY) : typesafeConfigured())) return kind.abstain('not_configured');
  const start = performance.now(), controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), onOpenAI ? Math.max(kind.timeoutMs, OPENAI_TIMEOUT_MS) : kind.timeoutMs);
  try {
    const state = (own?.state ?? kind.state)(request);
    const questions = own?.questions ?? (typeof kind.questions === 'function' ? kind.questions(request) : kind.questions);
    const result = await systemOne(state, questions,
      { signal: cancelled ? AbortSignal.any([cancelled, controller.signal]) : controller.signal,
        ...(kind.model ? { model: onOpenAI ? OPENAI_REASONED_MODEL : kind.model } : {}), ...(kind.media ? { media: kind.media(request) } : {}) });
    return { ...kind.decide(request, result.answers, result.ms, result.model),
      assessment: { state, questions, answers: result.answers } };
  } catch { return kind.abstain(controller.signal.aborted ? 'timeout' : 'unavailable', Math.round(performance.now() - start)); }
  finally { clearTimeout(timer); }
}
