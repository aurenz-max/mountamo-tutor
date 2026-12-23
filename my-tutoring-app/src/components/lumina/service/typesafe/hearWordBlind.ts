import 'server-only';
import { assertAiAllowed } from '../aiProvider/router';
import { hearPick } from '../manifest/typesafe/openaiDecisions';
import { blindWordCandidates, type BlindCandidate } from './blindWordCandidates';

/**
 * Which word a learner said, from the clip alone (`DECISIONS_HEAR_MODEL`). The model is given no task and no expected
 * answer: it picks among `blindWordCandidates(target)` and code reads the pick as correct, a known miss, or other.
 */
export interface BlindHearing {
  heard: string | null;
  p: number | null;
  reading: string | null;
  /** The two likeliest candidates, for the bench. */
  top: { key: string; p: number }[];
  ms: number;
  error?: string;
}

export const hearWordBlind = (target: string, audioBase64: string, signal?: AbortSignal) =>
  hearBlind(blindWordCandidates(target), audioBase64, 'A child read one printed word aloud.', signal);

/** No sample of a 16-bit WAV rises above the noise floor of an open microphone (about -50 dBFS). */
export function isSilentWav(audioBase64: string): boolean {
  const wav = Buffer.from(audioBase64, 'base64');
  const data = wav.indexOf('data', 12, 'latin1');
  if (wav.toString('latin1', 0, 4) !== 'RIFF' || data < 0) return false;
  for (let i = data + 8; i + 1 < wav.length; i += 2) if (Math.abs(wav.readInt16LE(i)) > 100) return false;
  return true;
}

/** Raises a held "fff" from a small microphone (peak about -33 dBFS) to full; more would only raise the room. */
const MAX_GAIN = 40;
/**
 * The clip at an even loudness, without the silence around it. On the 12 hardest letter clips
 * this took right hearings from 4 to 6 (one run each, 2026-12-22). Only near-silent edges go: a loud knock beside a quiet sound must not cut the sound. Any WAV that is
 * not 16-bit PCM comes back unchanged.
 */
export function evenWav(audioBase64: string): string {
  const wav = Buffer.from(audioBase64, 'base64'), data = wav.indexOf('data', 12, 'latin1');
  if (wav.toString('latin1', 0, 4) !== 'RIFF' || data < 0 || wav.length < 44 || wav.readUInt16LE(20) !== 1 || wav.readUInt16LE(34) !== 16) return audioBase64;
  const start = data + 8, size = Math.min(wav.readUInt32LE(data + 4), wav.length - start), channels = wav.readUInt16LE(22);
  const rate = wav.readUInt32LE(24), n = Math.floor(size / 2);
  if (channels !== 1 || !n) return audioBase64;
  const at = (i: number) => wav.readInt16LE(start + i * 2);
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(at(i)));
  if (!peak) return audioBase64;
  let first = 0, last = n - 1;
  while (Math.abs(at(first)) < peak * .01) first++;
  while (Math.abs(at(last)) < peak * .01) last--;
  const pad = Math.round(rate / 4), from = Math.max(0, first - pad), to = Math.min(n, last + 1 + pad), gain = Math.min(MAX_GAIN, .7 * 32767 / peak);
  const out = Buffer.alloc(44 + (to - from) * 2);
  out.write('RIFF'); out.writeUInt32LE(out.length - 8, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22);
  out.writeUInt32LE(rate, 24); out.writeUInt32LE(rate * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(out.length - 44, 40);
  for (let i = from; i < to; i++) out.writeInt16LE(Math.round(at(i) * gain), 44 + (i - from) * 2);
  return out.toString('base64');
}

/** The blind choice over any candidate list (`blindWordCandidates`, `blindLetterCandidates`). `setting` says what the
 *  child was doing, never what the answer is. */
export async function hearBlind(candidates: BlindCandidate[], audioBase64: string, setting: string, signal?: AbortSignal): Promise<BlindHearing> {
  const start = performance.now();
  const ms = () => Math.round(performance.now() - start);
  // A silent clip never reaches the model: one "heard" the target in it at 0.94 (2026-12-22 bench).
  if (isSilentWav(audioBase64)) return { heard: null, p: null, reading: null, top: [], ms: 0, error: 'silent clip' };
  try {
    assertAiAllowed();
    const listed = new Map(candidates.map(c => [c.key, c]));
    const { top } = await hearPick(setting, candidates.map(c => `${c.key}: ${c.says}`).join('\n'), k => listed.has(k),
      { type: 'audio', mime_type: 'audio/wav', data: evenWav(audioBase64) }, signal);
    const best = top[0];
    return { heard: best?.key ?? null, p: best?.p ?? null, reading: best ? listed.get(best.key)!.reading : null, top, ms: ms() };
  } catch (e) {
    return { heard: null, p: null, reading: null, top: [], ms: ms(), error: String((e as Error).message ?? e).slice(0, 200) };
  }
}
