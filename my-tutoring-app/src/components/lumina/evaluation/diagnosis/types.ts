/**
 * Misconception Loop — Station S1/S2 contracts.
 *
 * Companion spec: my-tutoring-app/src/components/lumina/docs/PRD_MISCONCEPTION_LOOP.md
 *
 * These are DATA contracts only. Primitives supply evidence; they never
 * diagnose. The shared distiller (distillMisconception.ts) turns evidence into
 * a one-sentence student-model diagnosis, or honestly abstains.
 *
 * Nothing in this module imports the Gemini client, so it is safe to import
 * from client components (the Diagnosis Lab) and from evaluation/types.ts.
 */

// =============================================================================
// S1 — Evidence contract (per primitive, data only)
// =============================================================================

/**
 * What the diagnosis engine needs to reason about a single failure.
 *
 * Evidence quality is decided by PRESENCE, not by a primitive-type flag:
 *  - Tier A (judge):      `judgeFeedback` present — a judge already explained
 *                         why the work fell short. Highest fidelity.
 *  - Tier B (structured): `expected` + `observed` present — a mechanical
 *                         primitive can state both precisely.
 *  - Tier C (absent):     neither → the engine abstains. No diagnosis, no write.
 */
export interface DiagnosisEvidence {
  /**
   * Exact correction observations supplied by the shared runner, not LLM reconstruction. `phase` is the
   * eval mode; `miss` is the primitive's own named miss for that wrong answer (`TeachingAttempt.miss`),
   * when its check names one. Recorded with the hypothesis; the delivery packet does not carry it.
   */
  phases?: Array<{ itemId: string; phase: string; challenge: string; expected: string; observed: string; support: string; miss?: string }>;
  /** What the challenge asked, in one or two sentences. */
  challengeSummary: string;
  /** The pedagogically correct outcome, described. Never shown to the student. */
  expected: string;
  /**
   * What the student actually did — the concrete interaction, selection,
   * construction, or (for spoken) transcript.
   */
  observed: string;
  /** For judge-driven primitives: the judge's evaluation text/fields. */
  judgeFeedback?: string;
  /**
   * Wrong-answer history within this session for the same subskill, if the
   * primitive tracks challenges. The single most important signal for telling a
   * consistent mental model apart from a one-off slip.
   */
  priorAttempts?: Array<{ challenge: string; observed: string }>;
  /**
   * Opt-in for activities whose submitted `success`/`score` count later tries
   * (retry until correct, or a judged loop that moves on after corrections).
   * Percent (0-100) of items whose FIRST response was correct. The shared
   * failure gate applies its < 60 threshold to this measured value as well; it
   * never replaces or changes the submitted score.
   */
  firstResponseScore?: number;
}

/** Which evidence tier a packet qualifies for (or Tier C = not diagnosable). */
export type EvidenceTier = 'judge' | 'structured' | 'none';

/**
 * Classify an evidence packet by presence. Pure — used both by the distiller's
 * gate and by the Diagnosis Lab to preview which tier a packet lands in.
 *
 * Tier A wins over Tier B: when a judge already articulated the failure, we
 * reason from that rather than from expected/observed.
 */
export function classifyEvidenceTier(evidence: DiagnosisEvidence | null | undefined): EvidenceTier {
  if (!evidence) return 'none';
  if (evidence.judgeFeedback && evidence.judgeFeedback.trim()) return 'judge';
  if (
    evidence.expected &&
    evidence.expected.trim() &&
    evidence.observed &&
    evidence.observed.trim()
  ) {
    return 'structured';
  }
  return 'none';
}

/**
 * The shared failure gate (PRD S2). The client capture and the server distiller
 * both call this so they cannot drift. A first-response score counts only when
 * the activity reports one.
 */
export function isDiagnosableFailure(
  outcome: { success?: boolean; score?: number },
  evidence?: DiagnosisEvidence | null,
): boolean {
  const first = evidence?.firstResponseScore;
  return outcome.success === false
    || (typeof outcome.score === 'number' && outcome.score < 60)
    || (typeof first === 'number' && Number.isFinite(first) && first < 60);
}

// =============================================================================
// S2 — Distiller output contract
// =============================================================================

/**
 * Optional TypeSafe verification of the distiller's output (service/typesafe/
 * verify.ts). Present only when LUMINA_TYPESAFE_VERIFY is shadow or gate;
 * `ran: false` means the verifier was skipped and the result is as the LLM
 * wrote it. Observability for the bench and the Diagnosis Lab; never
 * student-visible.
 */
export type DiagnosisVerification = import('../../service/typesafe/verify').Verification;

/** A usable, generative diagnosis: one sentence in student-model form. */
export interface MisconceptionDiagnosis {
  teachingImplication?: string;
  checkNext?: string;
  abstain: false;
  verification?: DiagnosisVerification;
  /**
   * One sentence, student-model form ("The student reads X as Y, so she …").
   * This text is a design spec for the NEXT problem — never feedback for the
   * student, never student-visible copy.
   */
  misconceptionText: string;
  /**
   * Id of the named misconception this diagnosis matches, from
   * service/misconceptions/registry.ts. Absent when the subskill has no
   * registry entries or none of them fits the evidence.
   */
  misconceptionId?: string;
  /** Distiller's own confidence. `low` is downgraded to an abstain upstream. */
  confidence: 'high' | 'medium';
  /** Echo of the evidence tier the diagnosis was drawn from. Observability. */
  evidenceTier: 'judge' | 'structured';
}

/** An honest abstain — weak evidence writes NOTHING. Abstain is success. */
export interface MisconceptionAbstain {
  abstain: true;
  /** Why the distiller declined — for the bench and observability only. */
  reason: string;
  /** Echo of the evidence tier examined (or 'none' when Tier C gated it out). */
  evidenceTier: EvidenceTier;
  /** Set when a verifier in gate mode turned a written hypothesis into this abstain. */
  verification?: DiagnosisVerification;
  /** The hypothesis the gate rejected — kept for the bench, never delivered. */
  rejectedText?: string;
}

/** The distiller always resolves to exactly one of these — never throws. */
export type MisconceptionResult = MisconceptionDiagnosis | MisconceptionAbstain;
