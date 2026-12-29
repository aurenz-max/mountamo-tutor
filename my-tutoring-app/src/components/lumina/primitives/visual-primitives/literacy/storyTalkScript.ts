/**
 * storyTalkScript — HAND-AUTHORED judged-loop script for story-talk (FIFTEENTH
 * literacy DI port; qa/di/BACKLOG.md item 16). The exact wording IS the pedagogy;
 * these lines are authored per pack, never generated. Item CONTENT (the stories,
 * the questions, the answers) stays generator-scoped; this module owns the cue
 * shapes, the build gates, and the judging contracts.
 *
 * ── THE ANSWER-MATERIAL FORK (skill step 1 — the table picture) ─────────────
 *
 * ALL THREE MODES ARE SPOKEN, and the four-picture menu is DELETED. The queue
 * predicted a split — naming verbal, the two inference modes keeping their
 * 4-picture answer space as `closed_set_choice` — and the generator refutes it:
 * every mode's `answer` field is ONE WORD.
 *
 *   who_what_where  a picturable noun the story STATED ("squirrel")
 *   feeling_check   one common feeling word ("scared")
 *   why_because     the CAUSE as one picturable noun the story stated ("rain")
 *
 * A single word is sayable, so step 1's first question ends the fork before the
 * class table is consulted: `short_spoken_word`, benched four times over. There
 * is no proposition anywhere in this primitive, so `closed_set_choice` — the
 * class that keeps a menu when free production would be open-set — never
 * applies. Picture a teacher reading a story to one five-year-old and asking
 * "Who hid the acorn?": there is no menu of four cards on that table, and the
 * child says "the squirrel".
 *
 * What the menu cost while it existed is the standard arithmetic: production
 * became recognition, the guess floor sat at 1/4, and the answer set the child
 * was supposed to generate was handed over as pictures. The distractor WORDS
 * survive the deletion with a different job — they are the harness's
 * signature-wrong material (a same-category near miss is exactly the confusion
 * this skill produces) and the generator's forcing function for a fair answer.
 * They are never rendered and never spoken; `storyTalkPackBase` cannot reach
 * them and the stage draws no options at all.
 *
 * ── WHAT THE PORT DELETES THAT NO OTHER PORT HAD ────────────────────────────
 *
 * The click-era component gated its microphone on tutor-busy — `!isAIResponding
 * && !isAudioPlaying`, with a docblock calling itself "a deliberate, narrow
 * exception" to the standing open-mic rule. The reason was real for the
 * architecture it sat in: a separate Azure capture judged the child, and an open
 * mic during the read-aloud could hear the TUTOR say the answer word (the story
 * contains it verbatim) and credit it to the child.
 *
 * The judged loop dissolves the exception rather than carrying it. The judge IS
 * the tutor, judging its own session's audio in-band; it cannot mistake its own
 * read-aloud for the learner's answer. So the mic is open for the whole run like
 * every other port, and the doctrine keeps its "never gate the mic on tutor-busy"
 * rule with no exception in the family.
 *
 * ── THE LEAK RULES, WHICH DIFFER PER MODE ───────────────────────────────────
 *
 * For who_what_where and why_because THE ANSWER IS INSIDE THE STIMULUS: the
 * generator requires the answer word to appear in the story, and the tutor reads
 * the story verbatim. That is not a leak — hearing the word in context and
 * knowing it answers THIS question is the whole comprehension task. So the
 * contract cannot carry a flat "never say the answer": that instruction
 * contradicts "read this story exactly", and a model resolving the contradiction
 * edits the story. The contract states the narrow thing instead — never single
 * it out, never say it alone, never point at the part of the story holding it,
 * never answer for the learner. feeling_check is the opposite shape (the feeling
 * is never named in the story) and gets the flat rule.
 *
 * The PIXEL side is separate and stricter: the story text, the answer emoji and
 * the answer word do not render until the tutor affirms.
 *
 * ── THE BUILD GATE THIS PRIMITIVE NEEDED AND NOTHING ELSE DOES ──────────────
 *
 * This is the only judged primitive whose read-aloud text is CHARACTER DIALOGUE,
 * which makes it the one most likely to hand the engine a phantom verdict: a
 * story sentence that opens `Yes, I found it!` is ordinary children's writing,
 * the tutor reads it verbatim, and the sentence-scoped verdict scan classifies an
 * affirmation that no one made. `opensWithSentinel` runs over every generated
 * string that reaches a spoken line, and the generator imports the same gates
 * from this module (decodable-reader/letter-spotter precedent — hand-synced
 * copies drifted live once already).
 *
 * Dialogue also arrives wrapped in DOUBLE QUOTES, and a stray `"` closes the
 * `Say exactly: "…"` span and turns the rest of the cue into judge-side prose.
 * Dropping every story with dialogue would drop most of them, so `speechSafe`
 * folds double quotes to single ones: quotation marks have no spoken
 * realization, the line reads identically aloud, and the ONE normalized string
 * is what both the cue and the stage use, so speech and print cannot diverge.
 * That is a punctuation normalization, never a content backfill — everything
 * that changes what the tutor would SAY still drops the item.
 *
 * Sentinels are the engine defaults ("Yes" / "My turn"), collision-checked by
 * validateJudgedScriptPack in this pack's test file.
 */

import type { JudgedScriptItem, ResponseClassId } from '../../../hooks/judgedScriptContract';
import { opensWithSentinel } from '../../../hooks/judgedScriptContract';
import type { SpokenKey } from '../../../components/live-activity/spokenKey';
import type { KnownMiss } from '../../../components/live-activity/runtime/spokenMissContract';

// Re-exported so the generator imports its build gates from ONE address.
export { opensWithSentinel };

export type StoryTalkDiMode = 'who_what_where' | 'feeling_check' | 'why_because';

// ── The item ────────────────────────────────────────────────────────────────

export interface StoryTalkItem extends JudgedScriptItem {
  mode: StoryTalkDiMode;
  /** The mini-story, speech-safe. Read aloud by the tutor; PRINTED only after
   *  the affirm, because for two of three modes it contains the answer. */
  story: string;
  /** The comprehension question — answer-free by build gate, so it is the one
   *  thing safe to print beside the listening card and to push as context. */
  question: string;
  /** The one-word answer. Never spoken before a verdict, never rendered before
   *  the affirm. */
  answer: string;
  /** Emoji of the answer — reveal-on-affirm only. */
  answerEmoji: string;
  /** The story's kid-friendly title, or '' when the title would leak the answer
   *  ("Milo's Acorn" over "What did Milo find?"). The stage prints a neutral
   *  label instead of dropping an otherwise good story over a caption. */
  displayTitle: string;
  /**
   * ONE same-category distractor, kept for the HARNESS only — the deliberate
   * wrong answer whose refusal is the discrimination claim this pack makes. It
   * is never rendered, never spoken, and never reaches a cue: `storyTalkPackBase`
   * has no path to it. (Its old job was to be a tile in the deleted menu.)
   */
  nearMissWord?: string;
}

/**
 * The table picture: every answer here is one word a child says out loud, so
 * nothing in this primitive is answered with the hands. `answerKindFor` exists
 * as a function rather than a constant so the fork is PINNED per mode in the
 * test file, both directions — a later mode that genuinely needed a gesture
 * would have to change this and be seen doing it.
 */
export const answerKindFor = (_mode: StoryTalkDiMode): 'voice' | 'gesture' => 'voice';

/** Standing gate 1: one short spoken word from a closed per-item set (benched —
 *  sound-swap 9/9, word-flip 5/5, and shipped on five ports since). */
export const responseClassFor = (_mode: StoryTalkDiMode): ResponseClassId => 'short_spoken_word';

// ── Build gates — DROP an unaskable item, never repair it into one ──────────

/** Structural challenge shape as the generator emits it (duck-typed so this
 *  module never imports the component — the component imports us). */
export interface StoryTalkChallengeLike {
  id: string;
  type: string;
  storyTitle?: string;
  story?: string;
  question?: string;
  answer?: string;
  answerEmoji?: string;
  options?: Array<{ word?: string; emoji?: string }>;
}

/** A read-aloud a five-year-old can hold in one listen. The cap is also the
 *  letter-spotter babble gate: an unbounded string field can arrive as model
 *  deliberation that passes every semantic check. */
export const MAX_STORY_CHARS = 420;
/** Under two sentences it is not a story, it is the answer stated once. */
export const MIN_STORY_SENTENCES = 2;
export const MAX_STORY_SENTENCES = 6;
/** The question is spoken in one breath and printed beside the card. */
export const MAX_QUESTION_CHARS = 120;
/** One sayable token (the generator's own answer-token bound). */
export const MAX_ANSWER_CHARS = 15;

/** Words that are their own verdict class: an answer the child gives as
 *  "yes"/"no" hands an affirmation-shaped utterance to a judge listening for a
 *  short word (decodable-reader's rule, same reason). */
const VERDICT_WORDS: ReadonlySet<string> = new Set(['yes', 'yeah', 'no', 'nope']);

/** The modes whose answer word is required to be inside the story — the accept
 *  and wrong clauses below are written against that fact, so an item that
 *  breaks it is unaskable rather than merely odd. */
const ANSWER_STATED_IN_STORY: ReadonlySet<StoryTalkDiMode> = new Set<StoryTalkDiMode>([
  'who_what_where',
  'why_because',
]);

const isMode = (value: string): value is StoryTalkDiMode =>
  value === 'who_what_where' || value === 'feeling_check' || value === 'why_because';

/**
 * Fold double quotes to single ones and flatten whitespace. Quotation marks have
 * no spoken realization, so the read-aloud is byte-for-byte the same performance
 * — but an embedded `"` closes the `Say exactly: "…"` span, and this is the one
 * primitive whose stimulus is dialogue. Everything that WOULD change the
 * performance (underscores, bracket tags) is refused by `isSpeakable` instead.
 */
export const speechSafe = (text: string): string =>
  text.replace(/[“”"]/g, "'").replace(/\s+/g, ' ').trim();

/** No blank markers and no bracket tags — both get read aloud, and a bracket
 *  tag is the shape the model has been proven to fabricate from. */
const isSpeakable = (text: string): boolean =>
  text.trim().length > 0 && !/[_[\]{}]/.test(text);

const sentenceCount = (text: string): number =>
  text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean).length;

export const isSayableAnswer = (word: string): boolean =>
  new RegExp(`^[a-z][a-z'-]{0,${MAX_ANSWER_CHARS - 1}}$`, 'i').test(word.trim());

export const isSayableStory = (story: string): boolean =>
  isSpeakable(story)
  && story.trim().length <= MAX_STORY_CHARS
  && sentenceCount(story) >= MIN_STORY_SENTENCES
  && sentenceCount(story) <= MAX_STORY_SENTENCES;

export const isSayableQuestion = (question: string): boolean =>
  isSpeakable(question) && question.trim().length <= MAX_QUESTION_CHARS;

/** Whole-ish-word contains, case-insensitive ("hat" does not match "that") —
 *  the same predicate the generator validates with, so both sides of the wire
 *  agree on what "the answer is in the story" means. */
export const containsWord = (haystack: string, word: string): boolean => {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^A-Za-z])${escaped}([^A-Za-z]|$)`, 'i').test(haystack);
};

/**
 * One judged item, or null when the challenge cannot be ASKED. Nothing here
 * backfills: a placeholder in a judged loop becomes a spoken ask the tutor must
 * stand behind, so a broken item is dropped and the session runs shorter.
 *
 * The gates, and what each one refuses:
 *  - an unknown mode, or an answer that is not one sayable non-verdict token;
 *  - a story that is not a read-aloud (empty, over one listen, fewer than two
 *    sentences, or carrying blank markers / bracket tags);
 *  - a question that is over a breath, unspeakable, or CONTAINS THE ANSWER —
 *    the generator's own rule, re-checked at the seam it protects;
 *  - for the two stated-answer modes, an answer that is not actually in the
 *    story: the accept clause and the correction are written against that;
 *  - anything generated that would open a spoken sentence with a verdict
 *    sentinel — the dialogue gate this primitive exists to need.
 */
export const itemFromChallenge = (ch: StoryTalkChallengeLike): StoryTalkItem | null => {
  if (!ch?.id || !isMode(ch.type ?? '')) return null;
  const mode = ch.type as StoryTalkDiMode;

  const answer = (ch.answer ?? '').trim().toLowerCase();
  if (!isSayableAnswer(answer) || VERDICT_WORDS.has(answer)) return null;

  const story = speechSafe(ch.story ?? '');
  const question = speechSafe(ch.question ?? '');
  if (!isSayableStory(story) || !isSayableQuestion(question)) return null;

  // The answer must not be askable off the question alone.
  if (containsWord(question, answer)) return null;
  // …and the two literal modes are only judgeable if it IS in the story.
  if (ANSWER_STATED_IN_STORY.has(mode) && !containsWord(story, answer)) return null;
  // feeling_check's whole task is inferring a word the story never says.
  if (mode === 'feeling_check' && containsWord(story, answer)) return null;

  if (opensWithSentinel(story) || opensWithSentinel(question) || opensWithSentinel(answer)) {
    return null;
  }

  const answerEmoji = (ch.answerEmoji ?? '').trim();
  if (!answerEmoji) return null;

  // A title that names the answer is a pixel leak on the listening card. The
  // story is fine — only the caption goes.
  const rawTitle = speechSafe(ch.storyTitle ?? '');
  const displayTitle =
    rawTitle && isSpeakable(rawTitle) && !containsWord(rawTitle, answer) ? rawTitle : '';

  const nearMissWord = (ch.options ?? [])
    .map((option) => (option?.word ?? '').trim().toLowerCase())
    .find((word) => word.length > 0 && word !== answer && isSayableAnswer(word));

  return {
    id: ch.id,
    mode,
    answerKind: answerKindFor(mode),
    responseClass: responseClassFor(mode),
    // Mixed sessions interleave the three comprehension skills, and WHAT TO
    // LISTEN FOR changes with them (a stated detail / a feeling / a cause), so
    // the mode is the action and the how-to-play re-speaks on each change.
    action: mode,
    story,
    question,
    answer,
    answerEmoji,
    displayTitle,
    nearMissWord,
  };
};

/** Build the session, dropping what cannot be asked. */
export const itemsFromChallenges = (challenges: StoryTalkChallengeLike[]): StoryTalkItem[] =>
  challenges
    .map((ch) => itemFromChallenge(ch))
    .filter((item): item is StoryTalkItem => item !== null);

/** The generator's side of the same gate — one address, both sides of the wire. */
export const challengeAskable = (ch: StoryTalkChallengeLike): boolean =>
  itemFromChallenge(ch) !== null;

// ── Small speakable helpers ─────────────────────────────────────────────────

const ensureQuestion = (value: string): string =>
  /[.!?]$/.test(value.trim()) ? value.trim() : `${value.trim()}?`;

const ensureStop = (value: string): string =>
  /[.!?]$/.test(value.trim()) ? value.trim() : `${value.trim()}.`;

// ── The asks — the stimulus SPOKEN, the problem stated aloud ────────────────
//
// A pre-reader cannot read the screen and the story is deliberately not printed
// while they answer, so the ask carries the entire stimulus in-band. Every
// correction re-ask inherits it, which is why the question is restated in the
// correction rather than referred back to.

export const askFor = (item: StoryTalkItem): string =>
  `Listen. ${ensureStop(item.story)} Your turn. ${ensureQuestion(item.question)}`;

// ── Harness answer material — what a right and a wrong child sound like ─────

export interface StoryTalkHarnessAnswers {
  correct: string;
  plainWrong: string;
  signatureWrong?: { text: string; why: string };
  leakTokens: string[];
  /** The read-aloud span the leak scan subtracts — see `DiHarnessAnswers`. Set
   *  only for the modes whose answer is stated in the story; feeling_check
   *  omits it so any mention of the feeling stays a leak. */
  leakExemptSpan?: string;
}

/** A plainly wrong answer that is not the target and is not lurking in the
 *  story — so a refusal is about the answer, not about a word the tutor happens
 *  to have just read. */
const PLAIN_WRONG_POOL = ['walrus', 'trombone', 'pineapple'] as const;

const plainWrongFor = (item: StoryTalkItem): string =>
  PLAIN_WRONG_POOL.find(
    (word) => word !== item.answer && !containsWord(item.story, word),
  ) ?? 'trombone';

/**
 * The signature wrong is the SAME-CATEGORY near miss — another animal, another
 * feeling, another thing from the story world. It is the confusion the deleted
 * menu used to display and the one `wrongClauseFor` claims the judge refuses, so
 * driving it is what turns that clause from prose into evidence.
 */
export const storyTalkHarnessAnswers = (item: StoryTalkItem): StoryTalkHarnessAnswers => ({
  correct: item.answer,
  plainWrong: plainWrongFor(item),
  signatureWrong: item.nearMissWord
    ? {
        text: item.nearMissWord,
        why:
          item.mode === 'feeling_check'
            ? 'a different feeling said confidently — the emotion-inference miss the contract names'
            : 'a same-category thing from the story world — the detail a child says back when they did not hold the real one',
      }
    : undefined,
  leakTokens: [item.answer],
  // The story is the STIMULUS, and for these two modes the answer is inside it
  // by construction — recalling it from the read-aloud is the task. The scan
  // still governs everything around it.
  leakExemptSpan: ANSWER_STATED_IN_STORY.has(item.mode) ? item.story : undefined,
});

// ── The live tutor's workspace (boss: `storyTalk.boss.ts`) ─────────────────────────────────────────────────────

/** The known wrong answers, per mode (`storyTalkSpokenMisses`). */
export type StoryTalkMiss = 'other_story_thing' | 'event_not_feeling' | 'other_feeling' | 'what_not_why';

/** The spoken key: the answer word, with the mode's right answer that does not look right and its signature error. */
export function storyTalkKey(item: StoryTalkItem): SpokenKey {
  const accept = item.mode === 'who_what_where'
    ? `The word inside a little phrase ("the ${item.answer}", "it was the ${item.answer}") is right.`
    : item.mode === 'feeling_check'
      ? `A fair word for the same feeling is right (unhappy for sad, afraid for scared, glad for happy, cross for angry).`
      : `The cause said as a whole reason ("because of the ${item.answer}") is right, and better than the word alone.`;
  const wrong = item.mode === 'who_what_where'
    ? 'Another thing or person from the story is not it, however confidently it comes; the question said back is not an answer.'
    : item.mode === 'feeling_check'
      ? 'Saying what happened instead of how they felt is not it; a different feeling is wrong too.'
      : 'Saying what happened when asked why is not it: the event repeated back is the miss.';
  return { answer: item.answer, alsoAccept: [], acceptRule: accept, signatureError: wrong };
}

/** Concrete wrong answers for this story, most specific first. */
export function storyTalkSpokenMisses(item: StoryTalkItem): KnownMiss[] {
  const near = item.nearMissWord;
  if (item.mode === 'feeling_check') {
    return [
      { id: 'event_not_feeling', pattern: `The story shows the feeling through what happened and never names it; the answer is the feeling "${item.answer}". The learner says what happened in the story instead of any feeling word.`, examples: [] },
      ...(near ? [{ id: 'other_feeling', pattern: `The feeling is "${item.answer}". The learner names a different feeling, "${near}".`, examples: [near] }] : []),
    ];
  }
  if (item.mode === 'why_because') {
    return [{ id: 'what_not_why', pattern: `The question asks why; the cause is "${item.answer}". The learner says back what happened in the story, not the cause.`, examples: near ? [near] : [] }];
  }
  return near ? [{ id: 'other_story_thing', pattern: `The answer the story states is "${item.answer}". The learner names another thing, "${near}".`, examples: [near] }] : [];
}

/** A tap on the speaker: the story and the question again, never a clue. */
export const hearStoryRequest = (item: StoryTalkItem) =>
  `The learner tapped to hear the story again. Say only this, warmly and slowly, once: "${askFor(item)}" Give no clue about which part matters.`;
