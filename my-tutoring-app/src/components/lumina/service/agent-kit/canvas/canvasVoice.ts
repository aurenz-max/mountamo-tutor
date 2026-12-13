/**
 * The child's voice for a canvas (USER 2026-12-12: abilities that open new kinds of preschool play). A canvas page
 * runs sandboxed with no microphone, so the host hands it the voice the lesson already hears: how loud the child is
 * (the live session's mic level) and the words the live session heard (its input transcription). The page asks for it
 * with `lumina.listen` (the kit's `useVoice` and `useHeard` call it) and gets nothing while it does not listen.
 *
 * Off a live lesson (the canvas tester's offline mode) the same canvas is played with the stand-in below: a button
 * held for a soft voice or a loud one, and a box to type what the child said.
 *
 * How the child used their voice (12-13): after each of the child's turns the host has the decisions model hear the
 * turn's clip (`spoken_voice`, `spokenVoiceContract.ts`) and passes its reading, soft, ordinary, loud or none, to the
 * page (the kit's `useVoiceHeard`). That reading, not the mic level, is what a canvas judges a voice on: the level is
 * flattened by the mic's automatic gain control, and serves only to draw the voice (rings that grow with it).
 */

/** Mic RMS at or under which nobody is talking (the noise floor is about 0.005; `CuratorCompanion` VOICE_FLOOR). */
export const VOICE_FLOOR_RMS = 0.012;
/** Mic RMS of a shout close to the mic: loudness 1. */
export const VOICE_FULL_RMS = 0.3;

/**
 * Mic RMS as the canvas's loudness, 0-1, on a log scale (a voice twice as loud moves it the same step anywhere on the
 * scale). With the defaults a quiet voice (RMS ~0.025) is about 0.23 and a loud one (~0.15) about 0.78. The kit's
 * bands are soft at 0.12 and loud at 0.6. These were set from the mic levels the lesson code already uses, not from a
 * child at a mic: the first real play should confirm them.
 */
export function voiceLoudness(rms: number): number {
  if (!Number.isFinite(rms) || rms <= VOICE_FLOOR_RMS) return 0;
  const v = Math.log(rms / VOICE_FLOOR_RMS) / Math.log(VOICE_FULL_RMS / VOICE_FLOOR_RMS);
  return Math.round(Math.min(1, Math.max(0, v)) * 100) / 100;
}

/** What the child said, as a canvas may receive it: letters, digits (counting often arrives as 1 2 3), spaces and apostrophes, lower case, 120 at most. */
export const heardText = (raw: string): string => raw.replace(/[^A-Za-z0-9' -]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 120);

/** A feed of the child's voice: `subscribe` returns its own unsubscribe. */
export interface CanvasVoiceSource {
  /** Loudness 0-1, as often as the mic reports. */
  subscribeLevel: (fn: (level: number) => void) => () => void;
  /** The words heard so far in this utterance; `done` when the child stopped. */
  subscribeHeard: (fn: (heard: { text: string; done: boolean }) => void) => () => void;
  /** How the child used their voice on a finished turn, as the decisions model heard it. */
  subscribeVoiceHeard: (fn: (heard: VoiceHeard) => void) => () => void;
}

/** One turn's voice, as `spoken_voice` read it (or the tester's stand-in said). `p` is the reading's probability. */
export interface VoiceHeard { voice: 'soft' | 'ordinary' | 'loud' | 'none'; p: number }
export const VOICE_HEARD = ['soft', 'ordinary', 'loud', 'none'] as const;
/** A reading a page may receive, or null. */
export const voiceHeard = (v: unknown): VoiceHeard | null => {
  const o = v as { voice?: unknown; p?: unknown } | null;
  if (!o || !VOICE_HEARD.includes(o.voice as VoiceHeard['voice'])) return null;
  const p = Number(o.p);
  return { voice: o.voice as VoiceHeard['voice'], p: Number.isFinite(p) ? Math.round(Math.max(0, Math.min(1, p)) * 100) / 100 : 1 };
};

type Learner = { role: string; content: string; isAudio?: boolean; streamId?: number; transcriptFinished?: boolean };

/**
 * The utterances in a conversation from message index `from` on: the learner's transcript deltas joined per stream.
 * Returns each stream touched, with its text so far and whether it is finished.
 */
export function learnerUtterances(messages: readonly Learner[], from: number): Array<{ stream: number; text: string; done: boolean }> {
  const touched = new Set<number>();
  for (let i = Math.max(0, from); i < messages.length; i++) {
    const m = messages[i];
    if (m.role === 'user' && m.isAudio && typeof m.streamId === 'number') touched.add(m.streamId);
  }
  return Array.from(touched).map(stream => {
    const parts = messages.filter(m => m.role === 'user' && m.isAudio && m.streamId === stream);
    return { stream, text: heardText(parts.map(p => p.content).join('')), done: parts.some(p => p.transcriptFinished) };
  });
}

/** A small feed anyone can push into: the live bridge and the tester's stand-in both use one. */
export function voiceFeed() {
  const levels = new Set<(level: number) => void>();
  const heards = new Set<(heard: { text: string; done: boolean }) => void>();
  const voices = new Set<(heard: VoiceHeard) => void>();
  return {
    source: {
      subscribeLevel: fn => { levels.add(fn); return () => { levels.delete(fn); }; },
      subscribeHeard: fn => { heards.add(fn); return () => { heards.delete(fn); }; },
      subscribeVoiceHeard: fn => { voices.add(fn); return () => { voices.delete(fn); }; },
    } as CanvasVoiceSource,
    level: (v: number) => levels.forEach(fn => fn(v)),
    heard: (h: { text: string; done: boolean }) => { if (h.text) heards.forEach(fn => fn(h)); },
    voiceHeard: (h: VoiceHeard) => voices.forEach(fn => fn(h)),
  };
}

/** The tester's stand-in for a child at a mic (offline play): one feed for the whole page. */
export const pretendVoice = voiceFeed();

/** Both feeds as one source: the live lesson's voice and the stand-in. */
export function mergeVoice(...sources: Array<CanvasVoiceSource | null | undefined>): CanvasVoiceSource {
  const live = sources.filter((s): s is CanvasVoiceSource => !!s);
  return {
    subscribeLevel: fn => { const offs = live.map(s => s.subscribeLevel(fn)); return () => offs.forEach(off => off()); },
    subscribeHeard: fn => { const offs = live.map(s => s.subscribeHeard(fn)); return () => offs.forEach(off => off()); },
    subscribeVoiceHeard: fn => { const offs = live.map(s => s.subscribeVoiceHeard(fn)); return () => offs.forEach(off => off()); },
  };
}
