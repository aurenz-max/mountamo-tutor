/**
 * gemini-di-word-reading — menu-scoped generator for the di-word-reading
 * primitive. Fork A (pool service): the item CONTENT is a curated word menu
 * owned in code — decodable CVC words grouped by short vowel plus a
 * high-frequency sight-word set. Gemini's only job is to SELECT which words
 * the objective is about (from the menu) and write a kid title. Graphemes,
 * reward emoji, word type, and ASR aliases are attached deterministically
 * from the menu — the rhyme-studio K pattern (entropy in the prompt,
 * attachments in code), because flash-lite is unreliable at emitting nested
 * per-item content and structured output is convergent on values.
 *
 * SCOPE: short-vowel CVC words + a starter sight-word set. The objective's
 * phonics pattern is code-enforced: a "short a" objective binds every CVC
 * word to /a/ (resolveScopedVowels mirror of word-workout's family); a
 * sight-word objective draws from the sight set. No DEFAULT_ITEMS-style
 * content ships from the component; all items originate here.
 *
 * EVAL MODES (L1): `cvc_reading`, the preserved `read_word` base,
 * `sight_word`, and `word_reading_review`. Fork-A code owns every pool and
 * explicitly interleaves curated blends / mixed sessions.
 */

import { Type, Schema } from "../aiProvider/aiTypes";
import { ai } from "../geminiClient";
import {
  buildModeConstraintSection,
  resolveEvalModes,
} from "../evalMode";
import type {
  DiWordReadingData,
  DiWordReadingChallenge,
} from "../../primitives/visual-primitives/direct-instruction/DiWordReading";
import {
  DI_WORD_READING_CHALLENGE_TYPES,
  DI_WORD_READING_TYPE_DOCS,
  type DiWordReadingChallengeType,
} from '../../primitives/visual-primitives/direct-instruction/diWordReadingModes';
import { clampGradeToK2 } from '../scopeContext';
import { mulberry32, type WordSpaceItem, type WordSpaceStamp } from '../wordSpace/pick';
import { scopeFromObjective } from '../wordSpace/scope';
import {
  WORD_READING_SPACE_GRADES, drawWordReading, type WordReadingPayload,
} from '../wordSpace/diWordReadingSpaces';

type ShortVowel = 'a' | 'e' | 'i' | 'o' | 'u';

/** One curated menu entry: everything the tutor and the reward need. */
interface MenuEntry {
  word: string;
  wordType: 'cvc' | 'sight';
  /** The short vowel a CVC word drills — the phonics-pattern scoping key. */
  vowel?: ShortVowel;
  /** Graphemes for the sound-out model (CVC only). */
  graphemes?: string[];
  /** POST-affirmation reward picture only (answer-leak rule: the answer IS
   *  the printed word, so nothing pictures it before the read). Sight words
   *  carry none — they just affirm. */
  emoji?: string;
  /** Passive ASR cross-check aliases incl. near-neighbour homophones. */
  asrAliases: string[];
}

const cvc = (
  word: string,
  vowel: ShortVowel,
  emoji?: string,
  extraAliases: string[] = [],
): MenuEntry => ({
  word,
  wordType: 'cvc',
  vowel,
  graphemes: word.split(''),
  ...(emoji ? { emoji } : {}),
  asrAliases: [word, ...extraAliases],
});

const sight = (word: string, extraAliases: string[] = []): MenuEntry => ({
  word,
  wordType: 'sight',
  asrAliases: [word, ...extraAliases],
});

/**
 * The curated word menu. Every CVC word is short-vowel decodable with
 * single-letter graphemes (no digraphs/blends — unbenched); sight words are
 * the earliest high-frequency set. Near-neighbour homophones (sun/son,
 * red/read, see/sea) stay in the aliases so runs can report them.
 */
const WORD_MENU: Record<string, MenuEntry> = {
  // ── short a ──────────────────────────────────────────────────────
  sam: cvc('sam', 'a'),
  mat: cvc('mat', 'a', undefined, ['matt']),
  cat: cvc('cat', 'a', '🐱'),
  hat: cvc('hat', 'a', '🎩'),
  pan: cvc('pan', 'a', '🍳'),
  map: cvc('map', 'a', '🗺️'),
  // ── short e ──────────────────────────────────────────────────────
  red: cvc('red', 'e', '🔴', ['read']),
  hen: cvc('hen', 'e', '🐔'),
  net: cvc('net', 'e', '🥅'),
  pen: cvc('pen', 'e', '🖊️'),
  bed: cvc('bed', 'e', '🛏️'),
  leg: cvc('leg', 'e', '🦵'),
  // ── short i ──────────────────────────────────────────────────────
  pig: cvc('pig', 'i', '🐷'),
  sit: cvc('sit', 'i'),
  pin: cvc('pin', 'i', '📌'),
  lip: cvc('lip', 'i', '👄'),
  dig: cvc('dig', 'i'),
  big: cvc('big', 'i'),
  // ── short o ──────────────────────────────────────────────────────
  dog: cvc('dog', 'o', '🐶', ['dawg']),
  pot: cvc('pot', 'o', '🍲'),
  hot: cvc('hot', 'o', '🔥'),
  log: cvc('log', 'o', '🪵'),
  mop: cvc('mop', 'o'),
  top: cvc('top', 'o'),
  // ── short u ──────────────────────────────────────────────────────
  sun: cvc('sun', 'u', '☀️', ['son']),
  cup: cvc('cup', 'u', '🥤'),
  bug: cvc('bug', 'u', '🐛'),
  run: cvc('run', 'u', '🏃'),
  tub: cvc('tub', 'u', '🛁'),
  mud: cvc('mud', 'u'),
  // ── sight words (whole-word recall — no picture, no sound-out) ──
  the: sight('the', ['thee', 'duh']),
  see: sight('see', ['sea', 'c']),
  go: sight('go'),
  to: sight('to', ['two', 'too']),
  is: sight('is'),
  we: sight('we', ['wee']),
  my: sight('my'),
  and: sight('and'),
};

const MENU_WORDS = Object.keys(WORD_MENU);
const SIGHT_WORDS = MENU_WORDS.filter((w) => WORD_MENU[w].wordType === 'sight');
const cvcWordsForVowels = (vowels: ShortVowel[] | null): string[] =>
  MENU_WORDS.filter((w) => {
    const e = WORD_MENU[w];
    return e.wordType === 'cvc' && (!vowels || (e.vowel && vowels.includes(e.vowel)));
  });

const DEFAULT_INSTANCE_COUNT = 4;
const MAX_INSTANCE_COUNT = 6;
/** Sensible starter set when the objective names no menu words: an easy CVC
 *  spread across vowels plus one sight word (mirrors the bench probe mix). */
const DEFAULT_WORDS = ['sam', 'pig', 'sun', 'the'];

/** Skill docs for the intent→mode router (Fork A — no schema to constrain).
 *  One identity at birth; /add-eval-modes widens this record later. */
export const CHALLENGE_TYPE_DOCS = DI_WORD_READING_TYPE_DOCS;
const ALL_TYPES: readonly DiWordReadingChallengeType[] = DI_WORD_READING_CHALLENGE_TYPES;
// Sight + distinct vowel families first: after up to two lesson anchors, even
// the default four-item review still crosses decoding and whole-word recall.
const REVIEW_SPREAD = ['the', 'red', 'pig', 'dog', 'sun', 'sam'];

// ── Misconception remediation: deterministic menu emphasis ────────────────

export type DiWordReadingRemediationMove =
  | 'stops_before_whole_word'
  | 'near_neighbor_read'
  | 'sounds_out_sight_word';

export const resolveDiRemediationMove = (
  challengeType: DiWordReadingChallengeType,
  remediationFocus?: string,
): DiWordReadingRemediationMove | null => {
  const focus = remediationFocus?.trim().toLowerCase();
  if (!focus) return null;

  const namesSight = /\b(?:sight|high[ -]?frequency|irregular)\b/.test(focus);
  const soundsOut = /\b(?:sound(?:s|ed|ing)?[ -]?out|decode[sd]?|decoding)\b/.test(focus);
  if (namesSight && soundsOut) {
    return challengeType === 'cvc_reading' ? null : 'sounds_out_sight_word';
  }

  const namesWholeWord = /\bwhole[ -]?word\b/.test(focus);
  const stopsEarly = /\b(?:stops?|stopped|without|does not|doesn't|never)\b/.test(focus);
  if (soundsOut && namesWholeWord && stopsEarly) {
    return challengeType === 'sight_word' ? null : 'stops_before_whole_word';
  }

  const nearNeighbor = /\bnear[ -]?neighbou?r\b|\bclose[ -]?sound(?:ing)?\b/.test(focus)
    || /\b(?:vowel|consonant)\s+substitut(?:e[sd]?|ion)\b/.test(focus);
  if (nearNeighbor) {
    return challengeType === 'sight_word' ? null : 'near_neighbor_read';
  }

  return null;
};

const CONTINUANT_GRAPHEMES = new Set(['m', 's', 'f', 'r', 'n', 'l', 'v', 'z']);
const IRREGULAR_SIGHT_ORDER = ['the', 'to', 'see', 'is', 'my', 'we', 'go', 'and'];

const isSmoothCvc = (word: string): boolean => {
  const entry = WORD_MENU[word];
  return entry?.wordType === 'cvc'
    && CONTINUANT_GRAPHEMES.has(word[0])
    && CONTINUANT_GRAPHEMES.has(word[word.length - 1]);
};

const oneGraphemeDifferenceAt = (left: string, right: string, position: number | null): boolean => {
  if (left.length !== right.length) return false;
  const differences = left.split('').flatMap((letter, index) => letter === right[index] ? [] : [index]);
  return differences.length === 1 && (position === null || differences[0] === position);
};

const diagnosedContrastPosition = (focus?: string): number | null => {
  const normalized = focus?.toLowerCase() ?? '';
  if (/\b(?:vowel|middle|medial)\b/.test(normalized)) return 1;
  if (/\b(?:first|initial|onset)\b/.test(normalized)) return 0;
  if (/\b(?:last|final|ending)\b/.test(normalized)) return 2;
  return null;
};

const rankWordsForRemediation = (
  words: string[],
  move: DiWordReadingRemediationMove,
  remediationFocus: string,
  requested: number,
): string[] => {
  if (requested <= 0) return words;
  let targets: string[] = [];
  if (move === 'stops_before_whole_word') {
    targets = words.filter(isSmoothCvc).slice(0, requested);
  } else if (move === 'sounds_out_sight_word') {
    targets = IRREGULAR_SIGHT_ORDER.filter((word) => words.includes(word)).slice(0, requested);
  } else {
    const cvcWords = words.filter((word) => WORD_MENU[word]?.wordType === 'cvc');
    const position = diagnosedContrastPosition(remediationFocus);
    outer: for (let i = 0; i < cvcWords.length; i++) {
      for (let j = i + 1; j < cvcWords.length; j++) {
        if (oneGraphemeDifferenceAt(cvcWords[i], cvcWords[j], position)) {
          targets = [cvcWords[i], cvcWords[j]].slice(0, requested);
          break outer;
        }
      }
    }
  }
  const targetSet = new Set(targets);
  return [...targets, ...words.filter((word) => !targetSet.has(word))];
};

/** Gemini emits ONLY the wrapper — never the per-item content (Fork A). */
const wrapperSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description:
        "Short, warm activity title for a beginning reader (e.g. 'Word Time!'). Do NOT put any of the target words in it.",
    },
    description: {
      type: Type.STRING,
      description:
        "One friendly sentence telling the child they will read some words out loud. Do NOT name the target words.",
    },
    targetWords: {
      type: Type.ARRAY,
      items: { type: Type.STRING, enum: MENU_WORDS },
      description:
        "The 4-5 words (from the allowed set only) this objective is about, in a sensible teaching order. " +
        "Named words win; a phonics pattern (like short a) means CVC words with that vowel; a sight-word " +
        "objective means words from the sight set; a generic objective means an easy CVC spread across " +
        "vowels plus one sight word.",
    },
  },
  required: ["title", "targetWords"],
};

/**
 * Short vowel(s) the objective names, or null if it is vowel-generic.
 * Mirrors word-workout's resolveScopedVowels: a "short a" lesson binds every
 * CVC word to /a/. Code-enforced after selection (the LLM window is advisory;
 * code builds the structure).
 */
const resolveScopedVowels = (text: string): ShortVowel[] | null => {
  const found = new Set<ShortVowel>();
  const re = /short[\s-]*['’]?\s*([aeiou])\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text.toLowerCase())) !== null) found.add(m[1] as ShortVowel);
  return found.size > 0 ? Array.from(found) : null;
};

/** Does the objective ask for sight / high-frequency words? */
const resolveSightScope = (text: string): boolean =>
  /sight[\s-]*words?|high[\s-]*frequency/i.test(text);

/** Scan free text for menu words named as targets (fallback + safety net). */
const scanWordsFromText = (text: string): string[] => {
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const word of MENU_WORDS) {
    const re = new RegExp(`(^|[^a-z])${word}([^a-z]|$)`);
    if (re.test(lower)) found.push(word);
  }
  return found;
};

/** Dedupe (order-preserving), keep menu words only, and cap. */
const takeUnique = (source: string[], n: number): string[] => {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const w of source) {
    if (!(w in WORD_MENU) || seen.has(w)) continue;
    seen.add(w);
    out.push(w);
    if (out.length >= n) break;
  }
  return out;
};

/** Code-owned pool for one task identity. Eval-mode identity outranks a
 * conflicting content hint; review keeps at most two focus anchors, then
 * broadens across every vowel family plus sight-word recall. */
const candidatesForType = (
  type: DiWordReadingChallengeType,
  modelSelected: string[],
  scopeText: string,
  scopedVowels: ShortVowel[] | null,
  sightScoped: boolean,
): string[] => {
  const named = scanWordsFromText(scopeText);
  if (type === 'cvc_reading') {
    const pool = cvcWordsForVowels(scopedVowels);
    return takeUnique([...named, ...modelSelected, ...pool].filter((w) => pool.includes(w)), pool.length);
  }
  if (type === 'sight_word') {
    return takeUnique(
      [...named, ...modelSelected, ...SIGHT_WORDS].filter((w) => SIGHT_WORDS.includes(w)),
      SIGHT_WORDS.length,
    );
  }
  if (type === 'word_reading_review') {
    const focus = scopedVowels
      ? [...named, ...modelSelected, ...cvcWordsForVowels(scopedVowels)]
        .filter((w) => cvcWordsForVowels(scopedVowels).includes(w))
      : sightScoped
        ? [...named, ...modelSelected, ...SIGHT_WORDS].filter((w) => SIGHT_WORDS.includes(w))
        : [...named, ...modelSelected];
    return takeUnique([...focus.slice(0, 2), ...REVIEW_SPREAD, ...MENU_WORDS], MENU_WORDS.length);
  }
  if (scopedVowels) {
    const pool = cvcWordsForVowels(scopedVowels);
    return takeUnique([...named, ...modelSelected, ...pool].filter((w) => pool.includes(w)), pool.length);
  }
  if (sightScoped) {
    return takeUnique(
      [...named, ...modelSelected, ...SIGHT_WORDS].filter((w) => SIGHT_WORDS.includes(w)),
      SIGHT_WORDS.length,
    );
  }
  return takeUnique([...named, ...modelSelected, ...DEFAULT_WORDS, ...MENU_WORDS], MENU_WORDS.length);
};

const distribute = (count: number, k: number): number[] => {
  const base = Math.floor(count / k);
  const remainder = count % k;
  return Array.from({ length: k }, (_, i) => base + (i < remainder ? 1 : 0));
};

const buildChallenge = (
  word: string,
  index: number,
  type: DiWordReadingChallengeType,
): DiWordReadingChallenge => {
  const entry = WORD_MENU[word];
  return {
    id: `diwr-${index + 1}-${word}`,
    challengeType: type,
    word: entry.word,
    wordType: entry.wordType,
    ...(entry.graphemes ? { graphemes: entry.graphemes } : {}),
    ...(entry.emoji ? { emoji: entry.emoji } : {}),
    asrAliases: entry.asrAliases,
  };
};

type SupportTier = 'easy' | 'medium' | 'hard';
const SUPPORT_TIERS: readonly SupportTier[] = ['easy', 'medium', 'hard'];
function normalizeSupportTier(difficulty?: string): SupportTier | null {
  const d = difficulty?.toLowerCase().trim() ?? '';
  return (SUPPORT_TIERS as readonly string[]).includes(d) ? (d as SupportTier) : null;
}

export const generateDiWordReading = async (
  topic: string,
  gradeLevel: string,
  config?: {
    intent?: string;
    objectiveText?: string;
    challengeCount?: number;
    /** Eval mode pinned by the tester/curator. Wins over intent, no LLM call. */
    targetEvalMode?: string;
    /** Private student-model input; consumed only by code-owned menu ranking. */
    remediationFocus?: string;
    /** Canonical curriculum grade ('K', '1'): the word space serves K and 1. */
    grade?: string;
    [key: string]: unknown;
  },
): Promise<DiWordReadingData> => {
  const intent = config?.intent;
  const remediationFocus = config?.remediationFocus;
  const count = Math.min(
    MAX_INSTANCE_COUNT,
    // The manifest stamps `count`; `challengeCount` is the tester's name for it.
    Math.max(3, config?.challengeCount ?? (Number(config?.count) || DEFAULT_INSTANCE_COUNT)),
  );

  // The objective's phonics scope, resolved from ALL the text we have and
  // code-enforced below (topic/objective beats whatever the model picks).
  const scopeText = `${intent ?? ''} ${config?.objectiveText ?? ''} ${topic}`;
  const scopedVowels = resolveScopedVowels(scopeText);
  const sightScoped = resolveSightScope(scopeText);

  const resolution = await resolveEvalModes(
    'di-word-reading',
    { targetEvalMode: config?.targetEvalMode, intent, objectiveText: config?.objectiveText },
    CHALLENGE_TYPE_DOCS,
  );
  const modeTypes: DiWordReadingChallengeType[] =
    (resolution?.allowedTypes as DiWordReadingChallengeType[] | undefined) ?? [...ALL_TYPES];
  const modeSection = buildModeConstraintSection(resolution, CHALLENGE_TYPE_DOCS);
  const shares = modeTypes.length === 1 ? [count] : distribute(count, modeTypes.length);
  const supportTier = normalizeSupportTier(typeof config?.difficulty === 'string' ? config.difficulty : undefined);

  // ── Word space (2026-10-14, service/wordSpace/diWordReadingSpaces.ts): with a support tier, grade K or 1 and no
  //    remediation focus, code picks each mode's words at the tier's third of the mode's predicted beta, from the
  //    word library inside the objective's letter scope (CVC) and the Dolch lists (sight). A mode whose space
  //    cannot fill its slots takes the menu path below; when every mode fills, no model call is made.
  const spaceGrade = clampGradeToK2(
    typeof config?.grade === 'string' ? config.grade : undefined,
    /\b(?:grade\s*1|first)\b/i.test(gradeLevel) ? '1' : 'K',
  );
  const spacePicks = new Map<DiWordReadingChallengeType, WordSpaceItem<WordReadingPayload>[]>();
  if (supportTier && !remediationFocus?.trim() && WORD_READING_SPACE_GRADES.includes(spaceGrade)) {
    const parsed = scopeFromObjective([config?.objectiveText, intent, topic]);
    const rand = mulberry32(Math.floor(Math.random() * 2 ** 31));
    const usedWords = new Set<string>();
    const heardWords = new Set<string>();
    modeTypes.forEach((type, i) => {
      const picks = drawWordReading(type, shares[i], spaceGrade, parsed, supportTier, rand, usedWords, heardWords);
      console.log(`[DiWordReading] Word space ${type} (${supportTier}, grade ${spaceGrade}, ${parsed?.label ?? 'no letter scope'}): ${
        picks.length >= shares[i] ? picks.map((p) => `${p.words[0]} ${p.structure} β${p.beta}`).join(', ')
          : `only ${picks.length} of ${shares[i]}, model path`}`);
      if (picks.length >= shares[i]) spacePicks.set(type, picks);
    });
  }
  const needsModel = modeTypes.some((type) => !spacePicks.has(type));

  const prompt = `Pick the target WORDS for a brisk Direct Instruction word-reading practice (beginning reader).

TOPIC: "${topic}"${intent ? `\nOBJECTIVE FOCUS: "${intent}"` : ''}

${modeSection}

You may ONLY choose from these words:
- Decodable CVC: ${cvcWordsForVowels(null).join(', ')}
- Sight words: ${SIGHT_WORDS.join(', ')}

RULES:
- Choose the ${count} words that best match the topic/objective. If the objective names specific words, use those (only if they are in the allowed set).
- If the objective names a phonics pattern (like "short a"), choose ONLY CVC words with that vowel.${scopedVowels ? `\n- HARD VOWEL SCOPE: this objective is about short ${scopedVowels.join(', ')} — every CVC word you pick MUST use only that vowel.` : ''}
- If the objective is about sight words / high-frequency words, choose ONLY from the sight list.
- If it is generic ("word reading", "decoding"), pick an easy CVC spread across different vowels plus one sight word.
- Write a warm, short kid title and a one-sentence description. Never put any target word in the title or description — the child must read the words, not hear them first.

Return the wrapper JSON only.`;

  // Resolve which eval-mode SKILL this objective calls for. One identity at
  // birth — every resolution lands on read_word; the call is wired so the
  // /add-eval-modes ladder drops in without reshaping this generator.
  let selected: string[] = [];
  let title = 'Word Reading';
  let description = 'Let’s read some words out loud together!';

  if (needsModel) try {
    const response = await ai.models.generateContent({
      model: "gemini-flash-lite-latest",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: wrapperSchema,
        systemInstruction:
          "You are an early-reading specialist scoping a Direct Instruction word-reading drill. " +
          "You select target words from an allowed menu only, in a sensible teaching order, and you " +
          "never reveal the target words in the title or description.",
      },
    });
    const text = response.text;
    if (text) {
      const parsed = JSON.parse(text) as {
        title?: string;
        description?: string;
        targetWords?: unknown;
      };
      if (typeof parsed.title === 'string' && parsed.title.trim()) title = parsed.title.trim();
      if (typeof parsed.description === 'string' && parsed.description.trim()) {
        description = parsed.description.trim();
      }
      if (Array.isArray(parsed.targetWords)) {
        selected = parsed.targetWords
          .map((w) => String(w).toLowerCase().trim())
          .filter((w) => w in WORD_MENU);
      }
    }
  } catch (error) {
    console.error("Error generating di-word-reading wrapper:", error);
  }

  // Fallback ladder: model selection → scan the objective/topic → scoped pool
  // → starter set.
  if (selected.length === 0) {
    selected = scanWordsFromText(scopeText);
  }

  // Fork-A authoritative build. Single pins use one pool; blends and mixed
  // sessions split the item budget and interleave every selected identity.
  // A shared used-set prevents duplicate printed words across mode slices.
  const used = new Set<string>(Array.from(spacePicks.values()).flat().map((p) => p.words[0]));
  const buildWordsFor = (type: DiWordReadingChallengeType, n: number): string[] => {
    const candidates = candidatesForType(type, selected, scopeText, scopedVowels, sightScoped);
    const remediationMove = resolveDiRemediationMove(type, remediationFocus);
    const namedAnchors = scanWordsFromText(scopeText).filter((word) => candidates.includes(word));
    const anchors = type === 'word_reading_review'
      ? takeUnique([...namedAnchors, ...candidates.slice(0, 2)], 2)
      : takeUnique(namedAnchors, n);
    const remainder = candidates.filter((word) => !anchors.includes(word));
    const ranked = remediationMove
      ? [...anchors, ...rankWordsForRemediation(
          remainder,
          remediationMove,
          remediationFocus ?? '',
          Math.min(2, Math.max(0, n - anchors.length)),
        )]
      : candidates;
    let words = takeUnique(ranked.filter((word) => !used.has(word)), n);
    if (words.length < n) words = takeUnique([...words, ...ranked], n);
    words.forEach((word) => used.add(word));

    if (remediationFocus?.trim()) {
      console.log('[DiRemediation]', {
        primitive: 'di-word-reading',
        type,
        move: remediationMove,
        requested: remediationMove ? Math.min(2, n) : 0,
        actual: remediationMove
          ? words.filter((word) => {
              if (remediationMove === 'stops_before_whole_word') return isSmoothCvc(word);
              if (remediationMove === 'sounds_out_sight_word') return SIGHT_WORDS.includes(word);
              return words.some((other) => other !== word
                && oneGraphemeDifferenceAt(word, other, diagnosedContrastPosition(remediationFocus)));
            }).slice(0, 2).length
          : 0,
        skippedReason: remediationMove ? null : 'mode_conflict_or_unsupported_focus',
      });
    }
    return words;
  };

  // One list per mode (space picks, or the menu for a mode the space could not fill), interleaved so every
  // selected identity runs through the session.
  type Slot = { type: DiWordReadingChallengeType; word: string; space?: WordSpaceItem<WordReadingPayload> };
  const perMode: Slot[][] = modeTypes.map((type, i) => spacePicks.get(type)?.map((p) => ({ type, word: p.words[0], space: p }))
    ?? buildWordsFor(type, shares[i]).map((word) => ({ type, word })));
  const interleaved: Slot[] = [];
  const maxLength = Math.max(0, ...perMode.map((slots) => slots.length));
  for (let round = 0; round < maxLength; round++) {
    for (const slots of perMode) if (slots[round]) interleaved.push(slots[round]);
  }
  let challenges: DiWordReadingChallenge[] = interleaved.slice(0, count).map(({ type, word, space }, i) => (space
    ? {
      id: `diwr-${i + 1}-${word}`, challengeType: type, ...space.payload,
      wordSpace: { space: `di-word-reading-${space.payload.wordType}`, structure: space.structure, beta: space.beta } satisfies WordSpaceStamp,
    }
    : buildChallenge(word, i, type)));

  // Guarantee a runnable session even if every scope filter emptied out.
  if (challenges.length === 0) {
    challenges = DEFAULT_WORDS.map((word, i) => buildChallenge(word, i, 'read_word'));
  }

  // Where the levers start (`/add-support-tiers` Phase 6), stamped per challenge only when a tier is present: easy starts
  // with the model card of a different word, medium and hard without it. On the menu path the words never change with
  // the tier; on the word-space path above the tier also picked them. The mode and the ask never change.
  if (supportTier) challenges = challenges.map((c) => ({ ...c, supportTier }));

  const data: DiWordReadingData = {
    title,
    description,
    challengeType: challenges[0]?.challengeType ?? 'read_word',
    gradeLevel: gradeLevel || 'kindergarten',
    challenges,
    // Flat item-set summary for the tutoring scaffold's RUNTIME STATE (catalog
    // contextKey `words`) — present from the first auth-time prompt, before the
    // component's live context sync takes over. Same shape as the sibling packs'
    // `sentences` / `letters` / `facts`. It lists words the child has not read
    // yet, which is why the catalog's WORD READING directive carries an explicit
    // never-preview clause: this is background for the tutor, never something to
    // say aloud ahead of the printed word.
    words: challenges.map((c) => c.word).join(', '),
  };

  console.log("DI Word Reading Generated:", {
    title: data.title,
    mode: resolution ? `${resolution.modes.map((m) => m.evalMode).join('+')} (${resolution.source})` : 'mixed',
    types: challenges.map((c) => c.challengeType),
    scope: scopedVowels ? `short ${scopedVowels.join(',')}` : sightScoped ? 'sight words' : 'generic',
    words: challenges.map((c) => `${c.word}(${c.wordType})`),
    source: spacePicks.size === modeTypes.length ? 'word space' : spacePicks.size ? 'word space + menu' : 'menu',
    count: challenges.length,
  });

  return data;
};
