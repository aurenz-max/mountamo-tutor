/**
 * The wire contract of the `spoken_voice` observation (USER 2026-12-13: "trust the established pathway"): HOW the
 * learner said their last turn, soft or loud, from their own audio clip, read by `DECISIONS_HEAR_MODEL`. It is the
 * decisions read a canvas worked by voice is judged on (`canvasVoice.ts`): the page gets the reading and its program
 * decides whether that voice meets its goal, and Check credits the canvas as for any canvas.
 *
 * Why the model and not a meter: the lesson mic runs with automatic gain control, so a soft voice and a loud one reach
 * about the same recorded level; the mic-level bands never let the bunny out in the first real play (12-13 log). A
 * whisper still sounds breathy and a shout still sounds strained after gain control, and that is what the model hears.
 * The model is never told which voice the canvas wants. Client-safe.
 */
import { probability, validItemScope, type ItemScope, type ObservationAssessment } from './observationContract';

/** The readings, in the order the question lists them. */
export const VOICE_READINGS = ['soft', 'ordinary', 'loud', 'none'] as const;
export type VoiceReading = typeof VOICE_READINGS[number];

export interface SpokenVoiceRequest { scope: ItemScope; audioBase64: string }

export interface SpokenVoiceDecision {
  /** The reading that cleared the gate, or null (below it, or abstained). */
  voice: VoiceReading | null;
  /** The likeliest reading whether or not it cleared the gate, and its probability. */
  reading: VoiceReading | null;
  p: number | null;
  accepted: boolean;
  reason: string;
  ms: number;
  model?: string;
  assessment?: ObservationAssessment;
}

/** A reading names the voice at this probability; below it the canvas is told nothing was settled. */
export const VOICE_GATE = 0.5;
/** ~45 s of 16 kHz mono 16-bit WAV, base64 (as `spoken_hear`). */
export const MAX_VOICE_AUDIO = 2_000_000;

export const validSpokenVoiceRequest = (v: any): v is SpokenVoiceRequest =>
  !!v && validItemScope(v.scope) && typeof v.audioBase64 === 'string' && v.audioBase64.length >= 64
  && v.audioBase64.length <= MAX_VOICE_AUDIO && /^[A-Za-z0-9+/=]+$/.test(v.audioBase64);

export const abstainSpokenVoice = (reason: string, ms = 0): SpokenVoiceDecision =>
  ({ voice: null, reading: null, p: null, accepted: false, reason, ms });

/** The gate over the model's choice: pure, so the route and the tests read it the same way. */
export function decideSpokenVoice(answers: any, ms: number, model?: string): SpokenVoiceDecision {
  const a = answers?.how;
  if (!a || a.type !== 'choice' || !VOICE_READINGS.includes(a.choice) || !VOICE_READINGS.every(k => probability(a.probabilities?.[k])))
    return abstainSpokenVoice('invalid', ms);
  const reading = a.choice as VoiceReading, p = a.probabilities[reading] as number;
  return { voice: p >= VOICE_GATE ? reading : null, reading, p, accepted: true, ms, model, reason: p >= VOICE_GATE ? reading : 'below_gate' };
}
