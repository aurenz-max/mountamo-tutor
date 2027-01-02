/**
 * A spoken answer under the lesson director. A question with an answer key is the boss mode's as in every lesson: Pip hears the child's
 * recording, says whether it is right, and the decisions model reads her reply and moves the item (DialogueObserver →
 * apply_tutor_verdict). Chris, 2027-01-02: "we need to go back to the boss mode where the tutor responds, decisions API hears her
 * response, then moves forward". Judged from the transcript, no sound could be right: "Mm." for mmm, "Er." for rrr, nothing for fff.
 *
 * The director (`/api/lumina/director` kind `spoken`) writes her line for what needs no ear: "how did you know?", a silence to close,
 * a child who asks to go on, and a recording Pip did not answer.
 *
 * No spoken question holds a child (Chris, 2026-12-29: "no matter what i say, it wont continue forward"). "How did you know?"
 * is over after any answer. Any other question is over after `SPOKEN_TRIES` answers. Either is over after silence. Pip's last
 * line on it asks nothing, and the lesson goes on once she has said it, whatever the judge made of it.
 */
import type { SpokenHearDecision } from './spokenHearContract';
import { askDirector } from '../../director/askDirector';

/** The spoken question on the board, as Pip is told it before the child answers (backend `for_a_spoken_answer`). */
export interface SpokenQuestion {
  id: string; task: string; answer: string;
  /** The answer is this speech sound ("fff"): she listens for the sound, not a word or a letter's name. */
  sound?: string;
  /** The next answer ends the question, so a wrong one is told the answer. */
  last?: boolean;
  /** Her whole line for an answer that is not right: it never holds the answer, because the app wrote it. */
  wrong?: string;
  /** Her whole line when she cannot tell what was said (`PIP_NOT_SURE`). */
  unheard?: string;
}

/** Said when Pip cannot tell what the child said. Exactly this line judges nothing: no miss is recorded and no help is pulled. */
export const PIP_NOT_SURE = 'Ooh, say that one more time!';
const plain = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, ' ').trim();
export const isNotSure = (reply: string) => plain(reply) === plain(PIP_NOT_SURE);
/** So many unsure replies to one question and the lesson goes on, with nothing recorded as wrong. */
export const NOT_SURE_TRIES = 2;
/** Her line for a wrong try: the child agent's hint when there is one (checked to give nothing away), or the task again. */
export const notRightLine = (task: string, hint?: unknown) =>
  `Hmm, not quite! ${typeof hint === 'string' && hint.trim() ? hint.trim() : task.trim().split(/\s+/).length <= 25 ? task.trim() : 'Have another try!'}`;

export interface DirectedSpokenAnswer {
  task: string; expectedAnswer?: string;
  /** What the child said; empty when they stayed silent. */
  heard: string;
  /** The question is over after this reply. */
  last?: boolean;
  /** It asked how they knew an answer they already had right. */
  how?: boolean;
}

/** A reply slower than this is not waited for: she asks to hear it again, and the question stays answerable. */
export const DIRECTED_REPLY_TIMEOUT_MS = 8_000;
/** How long her reply waits for the child's clip to be listened to (0.5 to 2 s), on an item whose answer is a sound or a word. */
export const HEARD_WAIT_MS = 2500;
/** What the child said, with what listening to the clip made of it: the director words her reply on it, and the judge reads that reply. */
export const withHearing = (text: string, heard?: Pick<SpokenHearDecision, 'reading' | 'heard' | 'accepted'>): string =>
  !heard?.accepted ? text : heard.reading === 'correct' ? `${text} (the recording was listened to: it is the right answer)`
    : heard.heard && heard.reading !== 'other' ? `${text} (the recording was listened to: it is not the answer, it was "${heard.heard.replace(/_/g, ' ')}")` : text;

/** Answers to one spoken question before Pip gives the answer and the lesson goes on. */
export const SPOKEN_TRIES = 3;
/** Quiet after a spoken question, with nobody talking: Pip asks it once more. */
export const SPOKEN_ASK_AGAIN_MS = 10_000;
/** Quiet after she has asked it again: she closes it. */
export const SPOKEN_SILENCE_MS = 20_000;
/** The decisions model reads Pip's reply and moves the item, as in every lesson. The app steps in only on a question that is over (or an
 *  answer already credited) when no decision has come this long after she finished: longer than one reading may take. */
export const JUDGE_WAIT_MS = 4500;
/** A line that never starts to play is over after this long, and any line after the second. */
export const NO_VOICE_MS = 6000;
export const LINE_MOST_MS = 25_000;

/** Said when the director has no reply: no verdict, so the item stays open and the child can answer again. */
export const DIRECTED_REPLY_FALLBACK = 'Can you say that one more time?';
/** The same when the question is over. */
export const DIRECTED_LAST_FALLBACK = 'Thank you for thinking about that one! Let\'s keep going.';

/** `moveOn`: the child asked to go on instead of answering, so the activity is left. */
export async function directedSpokenReply(answer: DirectedSpokenAnswer, signal: AbortSignal): Promise<{ line: string; moveOn?: boolean }> {
  const fallback = answer.last ? DIRECTED_LAST_FALLBACK : DIRECTED_REPLY_FALLBACK;
  try {
    const reply = await askDirector<{ result?: { line?: unknown; moveOn?: unknown } | null }>({ kind: 'spoken', task: answer.task.slice(0, 1500), heard: answer.heard.slice(-2000) || '(silence)',
      ...(answer.last ? { last: true } : {}), ...(answer.how ? { how: true } : {}),
      ...(answer.expectedAnswer !== undefined ? { expectedAnswer: answer.expectedAnswer.slice(0, 2000) } : {}) }, signal);
    const line = reply?.result?.line;
    return typeof line === 'string' && line.trim() ? { line: line.trim(), ...(reply?.result?.moveOn === true ? { moveOn: true } : {}) } : { line: fallback };
  } catch { return { line: fallback }; }
}
