import { Type, Schema } from '../aiProvider/aiTypes';
import { ai } from '../geminiClient';
import type { GenerationContext } from '../generation/generationContext';
import type {
  WordFlipChallenge,
  WordFlipChallengeType,
  WordFlipData,
} from '../../primitives/visual-primitives/literacy/WordFlip';
import {
  buildModeConstraintSection,
  constrainChallengeTypeEnum,
  resolveEvalModes,
  type ChallengeTypeDoc,
  type EvalModeResolution,
} from '../evalMode';
import {
  ENDING_CARDS, basePart, inflectAsksFor, inflectItemsFrom,
} from '../../primitives/visual-primitives/literacy/inflectBuild';
import type { BuildPart } from '../../primitives/visual-primitives/literacy/affixBuild';
import { clampGradeToK2 } from '../scopeContext';
import { mulberry32, tierPick, type WordSpaceStamp } from '../wordSpace/pick';
import { flipSpace } from '../wordSpace/wordFlipSpaces';

// ---------------------------------------------------------------------------
// WORD FLIP generator (K-2: spoken morphology transformations).
//
// Gemini authors only typed, picturable noun/action candidates. Code validates
// each word against its declared transformation and derives every answer. The model
// never authors an answer key, so the counted-picture stimulus and spoken
// target cannot desynchronize.
//
// The DI port removed answer chips. The child sees either one -> many or
// today -> yesterday and says the transformed word into the same live judged
// loop. Every mode below has its own validated word pool and response contract.
// ---------------------------------------------------------------------------

const MODEL = 'gemini-flash-lite-latest';

const ALL_CHALLENGE_TYPES: WordFlipChallengeType[] = [
  'plural_s',
  'plural_es',
  'past_ed',
  'plural_y',
  'irregulars',
  'past_irregular',
];

const CHALLENGE_TYPE_DOCS: Record<WordFlipChallengeType, ChallengeTypeDoc> = {
  plural_s: {
    promptDoc:
      `"plural_s": regular one-to-many nouns formed by adding only -s (dog -> dogs). `
      + `Use common concrete K-1 nouns; exclude -es, y->ies, f/fe->ves, and irregular forms.`,
    schemaDescription: "'plural_s' (add -s)",
  },
  plural_es: {
    promptDoc:
      `"plural_es": regular one-to-many nouns ending in s, x, ch, or sh and formed by adding -es `
      + `(bus -> buses, fox -> foxes, dish -> dishes). Exclude z and o endings because their spelling is not uniform.`,
    schemaDescription: "'plural_es' (add -es)",
  },
  plural_y: {
    promptDoc:
      `"plural_y": regular one-to-many nouns ending in consonant+y and formed by changing y to -ies `
      + `(baby -> babies, puppy -> puppies). Exclude vowel+y nouns such as toy and key.`,
    schemaDescription: "'plural_y' (change consonant+y to -ies)",
  },
  irregulars: {
    promptDoc:
      `"irregulars": common one-to-many nouns whose plural is code-owned and recalled rather than built `
      + `(mouse -> mice, child -> children, foot -> feet). Use only the supplied irregular candidates.`,
    schemaDescription: "'irregulars' (recall an irregular plural)",
  },
  past_ed: {
    promptDoc:
      `"past_ed": familiar action verbs whose past form is made by adding only -ed `
      + `(jump -> jumped, walk -> walked). Use only the supplied regular-verb candidates.`,
    schemaDescription: "'past_ed' (add -ed to an action word)",
  },
  past_irregular: {
    promptDoc:
      `"past_irregular": familiar action verbs with a code-owned irregular past form `
      + `(run -> ran, go -> went). Use only the supplied irregular-verb candidates.`,
    schemaDescription: "'past_irregular' (recall an irregular past form)",
  },
};

type SeedNoun = { word: string; emoji: string };

const PLURAL_S_SEEDS: readonly SeedNoun[] = [
  { word: 'dog', emoji: '🐕' }, { word: 'cat', emoji: '🐈' },
  { word: 'bird', emoji: '🐦' }, { word: 'tree', emoji: '🌳' },
  { word: 'star', emoji: '⭐' }, { word: 'book', emoji: '📖' },
  { word: 'hat', emoji: '🎩' }, { word: 'car', emoji: '🚗' },
  { word: 'boat', emoji: '⛵' }, { word: 'bear', emoji: '🐻' },
  { word: 'duck', emoji: '🦆' }, { word: 'frog', emoji: '🐸' },
  { word: 'crab', emoji: '🦀' }, { word: 'cloud', emoji: '☁️' },
  { word: 'flower', emoji: '🌸' }, { word: 'apple', emoji: '🍎' },
  { word: 'shell', emoji: '🐚' }, { word: 'sock', emoji: '🧦' },
  { word: 'shoe', emoji: '👟' }, { word: 'ball', emoji: '⚽' },
  { word: 'kite', emoji: '🪁' }, { word: 'drum', emoji: '🥁' },
  { word: 'bell', emoji: '🔔' }, { word: 'spoon', emoji: '🥄' },
  { word: 'chair', emoji: '🪑' }, { word: 'door', emoji: '🚪' },
  { word: 'truck', emoji: '🚚' }, { word: 'plane', emoji: '✈️' },
  { word: 'snail', emoji: '🐌' }, { word: 'turtle', emoji: '🐢' },
  { word: 'rock', emoji: '🪨' }, { word: 'moon', emoji: '🌙' },
  { word: 'cup', emoji: '🥤' }, { word: 'pig', emoji: '🐷' },
  { word: 'cow', emoji: '🐮' },
];

const PLURAL_ES_SEEDS: readonly SeedNoun[] = [
  { word: 'bus', emoji: '🚌' }, { word: 'box', emoji: '📦' },
  { word: 'fox', emoji: '🦊' }, { word: 'dish', emoji: '🍽️' },
  { word: 'brush', emoji: '🪥' }, { word: 'watch', emoji: '⌚' },
  { word: 'bench', emoji: '🪑' }, { word: 'peach', emoji: '🍑' },
  { word: 'dress', emoji: '👗' }, { word: 'glass', emoji: '🥛' },
  { word: 'sandwich', emoji: '🥪' }, { word: 'church', emoji: '⛪' },
];

const PLURAL_Y_SEEDS: readonly SeedNoun[] = [
  { word: 'baby', emoji: '👶' }, { word: 'puppy', emoji: '🐶' },
  { word: 'bunny', emoji: '🐰' }, { word: 'pony', emoji: '🐴' },
  { word: 'cherry', emoji: '🍒' }, { word: 'fly', emoji: '🪰' },
  { word: 'butterfly', emoji: '🦋' }, { word: 'lady', emoji: '👩' },
  { word: 'city', emoji: '🏙️' }, { word: 'berry', emoji: '🫐' },
  { word: 'family', emoji: '👪' }, { word: 'candy', emoji: '🍬' },
];

/** Code-owned irregular answer key. Gemini may select these nouns, but it
 * cannot invent an irregular transformation. */
const IRREGULAR_PLURALS: Readonly<Record<string, string>> = {
  man: 'men', woman: 'women', child: 'children', foot: 'feet',
  tooth: 'teeth', goose: 'geese', mouse: 'mice', person: 'people',
  ox: 'oxen',
};

const IRREGULAR_SEEDS: readonly SeedNoun[] = [
  { word: 'man', emoji: '👨' }, { word: 'woman', emoji: '👩' },
  { word: 'child', emoji: '🧒' }, { word: 'foot', emoji: '🦶' },
  { word: 'tooth', emoji: '🦷' }, { word: 'goose', emoji: '🪿' },
  { word: 'mouse', emoji: '🐁' }, { word: 'person', emoji: '🧍' },
  { word: 'ox', emoji: '🐂' },
];

const PAST_ED_SEEDS: readonly SeedNoun[] = [
  { word: 'jump', emoji: '🤾' }, { word: 'walk', emoji: '🚶' },
  { word: 'play', emoji: '🤸' }, { word: 'help', emoji: '🤝' },
  { word: 'look', emoji: '👀' }, { word: 'wash', emoji: '🧼' },
  { word: 'kick', emoji: '🦵' }, { word: 'cook', emoji: '🧑‍🍳' },
  { word: 'paint', emoji: '🎨' }, { word: 'clean', emoji: '🧹' },
  { word: 'open', emoji: '🚪' }, { word: 'laugh', emoji: '😂' },
];

const IRREGULAR_PAST: Readonly<Record<string, string>> = {
  go: 'went', run: 'ran', eat: 'ate', see: 'saw', come: 'came',
  sit: 'sat', get: 'got', make: 'made', take: 'took', give: 'gave',
  have: 'had', do: 'did', say: 'said', sleep: 'slept',
};

const PAST_IRREGULAR_SEEDS: readonly SeedNoun[] = [
  { word: 'go', emoji: '🚶' }, { word: 'run', emoji: '🏃' },
  { word: 'eat', emoji: '🍽️' }, { word: 'see', emoji: '👀' },
  { word: 'come', emoji: '👋' }, { word: 'sit', emoji: '🪑' },
  { word: 'get', emoji: '🎁' }, { word: 'make', emoji: '🛠️' },
  { word: 'take', emoji: '🤲' }, { word: 'give', emoji: '🎁' },
  { word: 'have', emoji: '🤲' }, { word: 'do', emoji: '✅' },
  { word: 'say', emoji: '💬' }, { word: 'sleep', emoji: '😴' },
];

export const SEEDS_BY_TYPE: Record<WordFlipChallengeType, readonly SeedNoun[]> = {
  plural_s: PLURAL_S_SEEDS,
  plural_es: PLURAL_ES_SEEDS,
  plural_y: PLURAL_Y_SEEDS,
  irregulars: IRREGULAR_SEEDS,
  past_ed: PAST_ED_SEEDS,
  past_irregular: PAST_IRREGULAR_SEEDS,
};

// Includes invariant plurals that this production task deliberately excludes:
// "one sheep -> two sheep" has no audible transformation to judge.
const IRREGULAR_WORDS = new Set([
  ...Object.keys(IRREGULAR_PLURALS),
  'sheep', 'fish', 'deer',
]);

const buildNounPoolSchema = (): Schema => ({
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Engaging, kid-friendly session title including the topic (for example, 'One and Many at the Farm!').",
    },
    nouns: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          type: {
            type: Type.STRING,
            enum: ALL_CHALLENGE_TYPES,
            description: 'Word transformation type: plural or past-tense production.',
          },
          word: {
            type: Type.STRING,
            description: 'One lowercase concrete noun or action word a young child knows, letters only, 2-12 characters.',
          },
          emoji: {
            type: Type.STRING,
            description: 'Exactly one emoji that clearly depicts the noun or action.',
          },
        },
        required: ['type', 'word', 'emoji'],
      },
      description: '12-18 distinct, concrete, picturable nouns or action words obeying their declared transformation.',
    },
  },
  required: ['title', 'nouns'],
});

interface RawNoun { type?: string; word?: string; emoji?: string }
interface RawNounPool { title?: string; nouns?: RawNoun[] }
interface ValidNoun {
  type: WordFlipChallengeType;
  word: string;
  emoji: string;
  answer: string;
}

const shuffle = <T,>(arr: readonly T[]): T[] => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const isChallengeType = (value: string): value is WordFlipChallengeType =>
  ALL_CHALLENGE_TYPES.includes(value as WordFlipChallengeType);

/** Deterministic transformation oracle. null means the noun does not belong to
 * the declared mode and must be rejected rather than repaired. */
export const deriveWordFlipAnswer = (
  type: WordFlipChallengeType,
  word: string,
): string | null => {
  if (type === 'plural_s') {
    if (
      /(s|x|z|ch|sh|o)$/.test(word)
      || /(f|fe)$/.test(word)
      || /[^aeiou]y$/.test(word)
      || IRREGULAR_WORDS.has(word)
    ) return null;
    return `${word}s`;
  }
  if (type === 'plural_es') {
    return /(s|x|ch|sh)$/.test(word) ? `${word}es` : null;
  }
  if (type === 'plural_y') {
    return /[^aeiou]y$/.test(word) ? `${word.slice(0, -1)}ies` : null;
  }
  if (type === 'irregulars') return IRREGULAR_PLURALS[word] ?? null;
  if (type === 'past_ed') {
    return PAST_ED_SEEDS.some(seed => seed.word === word) ? `${word}ed` : null;
  }
  return IRREGULAR_PAST[word] ?? null;
};

const validateNounPool = (raw: RawNounPool): ValidNoun[] => {
  const survivors: ValidNoun[] = [];
  const seenWords = new Set<string>();
  let rejected = 0;

  for (const candidate of raw.nouns ?? []) {
    const type = candidate.type?.trim() ?? '';
    const word = candidate.word?.trim().toLowerCase() ?? '';
    const emoji = candidate.emoji?.trim() ?? '';
    if (!isChallengeType(type) || !/^[a-z]{2,12}$/.test(word)) { rejected += 1; continue; }
    const answer = deriveWordFlipAnswer(type, word);
    if (!answer) { rejected += 1; continue; }
    if (!emoji || /^[a-z0-9\s]*$/i.test(emoji)) { rejected += 1; continue; }
    if (seenWords.has(word)) { rejected += 1; continue; }
    seenWords.add(word);
    survivors.push({ type, word, emoji, answer });
  }

  if (rejected > 0) {
    console.warn(`[WordFlip] rejected ${rejected} malformed noun${rejected === 1 ? '' : 's'} (${survivors.length} survived)`);
  }
  return survivors;
};

const SYSTEM_INSTRUCTION =
  `You are an expert early-childhood language specialist. Supply typed pools of concrete, picturable nouns or `
  + `action words for a K-2 spoken grammar-transformation game. Follow each requested challenge-type rule exactly. `
  + `Every word is familiar, lowercase, letters only, and has exactly one clear emoji. All words are distinct. `
  + `Never author transformed answers.`;

const callGemini = async (schema: Schema, prompt: string, corrective?: string): Promise<RawNounPool> => {
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: corrective ? `${prompt}\n\n${corrective}` : prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: schema,
      systemInstruction: SYSTEM_INSTRUCTION,
    },
  });
  if (!response.text) throw new Error('No data returned from Gemini API');
  return JSON.parse(response.text) as RawNounPool;
};

const buildPrompt = (
  topic: string,
  intent: string | undefined,
  grade: string,
  seedHint: string,
  modeSection: string,
): string => `Give a typed pool of concrete K-2 words for a spoken grammar-transformation game. Plural items show
one thing and then several; past-tense items show an action today and ask how to say it when it happened yesterday.
Theme words to the topic where natural; a familiar everyday word is better than a forced topical one.
Topic: "${topic}".${intent ? `\nSPECIFIC FOCUS: "${intent}". Keep the grammar skill and picturability primary.` : ''}
TARGET GRADE LEVEL: ${grade}

${modeSection}

Produce 12-18 distinct typed words. For a blended or mixed session, use every listed type at least twice.

HARD RULES:
- Every word is lowercase letters only, 2-12 characters, concrete, familiar, and has exactly one clear emoji.
- plural_s: add only -s. No s/x/z/ch/sh/o, f/fe, consonant+y, or irregular nouns.
- plural_es: the noun ends in s, x, ch, or sh and adds only -es. No z or o endings.
- plural_y: the noun ends in consonant+y and changes y to -ies. No vowel+y nouns such as toy or key.
- irregulars: use only man, woman, child, foot, tooth, goose, mouse, person, ox. Every answer must sound different from its singular.
- past_ed: use only jump, walk, play, help, look, wash, kick, cook, paint, clean, open, laugh; add only -ed.
- past_irregular: use only go, run, eat, see, come, sit, get, make, take, give, have, do, say, sleep.
- Never provide a transformed answer; code owns it.
- All words are distinct.

Good candidates if they fit: ${seedHint}.

Also provide a fun session title including the topic.`;

const coverageScore = (pool: ValidNoun[], types: WordFlipChallengeType[]): number =>
  types.filter(type => pool.some(noun => noun.type === type)).length * 100 + pool.length;

const selectSessionNouns = (
  pool: ValidNoun[],
  activeTypes: WordFlipChallengeType[],
  sessionSize: number,
): ValidNoun[] => {
  const selected: ValidNoun[] = [];
  for (const type of activeTypes) {
    const candidate = shuffle(pool.filter(noun => noun.type === type))[0];
    if (candidate) selected.push(candidate);
  }
  const used = new Set(selected.map(noun => noun.word));
  selected.push(...shuffle(pool.filter(noun => !used.has(noun.word))).slice(0, sessionSize - selected.length));
  return selected.sort(
    (a, b) => ALL_CHALLENGE_TYPES.indexOf(a.type) - ALL_CHALLENGE_TYPES.indexOf(b.type),
  );
};

// ── build_inflect (open build, OB-8L) ───────────────────────────────────────

/** The open build has its own generator; its doc only routes intent to it (never in the spoken prompt). */
const BUILD_DOC: Record<string, ChallengeTypeDoc> = {
  build_inflect: {
    promptDoc: `"build_inflect": The learner MAKES a word that means more than one, or that tells it already happened, by `
      + `tapping a base-word card and an ending card (s, es, ies, ed); many words can fit one ask.`,
    schemaDescription: "'build_inflect' (make an inflected word from word and ending cards)",
  },
};

/** The resolution without the open build: what the spoken prompt and schema may use. Null when nothing spoken is left. */
const spokenOnly = (r: EvalModeResolution | null): EvalModeResolution | null => {
  if (!r) return null;
  const modes = r.modes.filter(m => !m.challengeTypes.includes('build_inflect'));
  if (!modes.length) return null;
  const allowedTypes = Array.from(new Set(modes.flatMap(m => m.challengeTypes)));
  return { ...r, modes, allowedTypes,
    promptDocs: allowedTypes.filter(t => t in CHALLENGE_TYPE_DOCS)
      .map(t => `- ${CHALLENGE_TYPE_DOCS[t as WordFlipChallengeType].promptDoc}`).join('\n') };
};

/** The regular rules a build board draws its bases from, and how many of each. */
const BUILD_DRAW: readonly [WordFlipChallengeType, 'noun' | 'verb', number][] =
  [['plural_s', 'noun', 2], ['plural_es', 'noun', 2], ['plural_y', 'noun', 2], ['past_ed', 'verb', 2]];

/**
 * The board and asks for `build_inflect`. Flash-lite offers topic-fitting words for the four regular rules (the same
 * typed pool the spoken modes use, validated by `deriveWordFlipAnswer`); code picks two bases per rule, fills any gap
 * from the code-owned seeds, adds the four ending cards, and writes every ask (`inflectAsksFor`). The model writes no
 * ask, no ending and no answer. If the draw fails, the seeds alone make the board.
 */
async function generateInflectBuild(ctx: GenerationContext): Promise<WordFlipData> {
  const types = BUILD_DRAW.map(([t]) => t);
  let pool: ValidNoun[] = [];
  let title = '';
  try {
    const schema = buildNounPoolSchema();
    const nouns = (schema.properties as Record<string, Schema>).nouns;
    ((nouns.items as Schema).properties as Record<string, Schema>).type.enum = types;
    const modeSection = `ALLOWED TYPES (use each at least three times):\n${types.map(t => `- ${CHALLENGE_TYPE_DOCS[t].promptDoc}`).join('\n')}`;
    const seedHint = shuffle(types.flatMap(t => SEEDS_BY_TYPE[t])).slice(0, 12).map(s => `${s.word} ${s.emoji}`).join(', ');
    const raw = await callGemini(schema, buildPrompt(ctx.topic, ctx.intent, ctx.gradeContext, seedHint, modeSection));
    pool = validateNounPool(raw);
    title = raw.title?.trim() ?? '';
  } catch (err) {
    console.warn('[WordFlip] build_inflect word draw failed, using the seed words:', err instanceof Error ? err.message : err);
  }
  const used = new Set<string>();
  const bases: BuildPart[] = [];
  for (const [type, kind, n] of BUILD_DRAW) {
    // A word that is irregular in any form, or already on the board as the other kind, is never a base.
    const fresh = (w: string) => !used.has(w) && !IRREGULAR_WORDS.has(w);
    const drawn = shuffle(pool.filter(p => p.type === type && fresh(p.word)));
    const seeds = shuffle(SEEDS_BY_TYPE[type].filter(s => fresh(s.word) && deriveWordFlipAnswer(type, s.word)));
    for (const w of [...drawn, ...seeds].slice(0, n)) { used.add(w.word); bases.push(basePart(w.word, kind, w.emoji)); }
  }
  const board = [...shuffle(bases), ...ENDING_CARDS];
  const supportTier = ctx.supportTier === 'easy' || ctx.supportTier === 'medium' || ctx.supportTier === 'hard' ? ctx.supportTier : undefined;
  const buildItems = inflectItemsFrom(inflectAsksFor(board), board, supportTier);
  if (buildItems.length < 3) throw new Error(`[WordFlip] build_inflect has only ${buildItems.length} askable items`);
  console.log('🔁 Word Flip (build_inflect):', { topic: ctx.topic, bases: bases.map(b => b.text), fromModel: pool.length,
    asks: buildItems.map(i => i.ask) });
  return {
    title: title || 'Make New Words', challengeType: 'build_inflect', task: 'build_inflect', challenges: [],
    availableParts: board, buildItems, gradeLevel: ctx.gradeContext, ...(supportTier ? { supportTier } : {}),
  };
}

export const generateWordFlip = async (ctx: GenerationContext): Promise<WordFlipData> => {
  // Pinned, or resolved from the intent. The open build is its own session shape: alone it goes to its generator; in a
  // blend with spoken modes it is left out (one mount is one shape) and the spoken modes run.
  const resolved = await resolveEvalModes(
    'word-flip',
    {
      targetEvalMode: ctx.targetEvalMode,
      intent: ctx.intent,
      objectiveText: ctx.objective?.text,
    },
    { ...CHALLENGE_TYPE_DOCS, ...BUILD_DOC },
  );
  if (resolved?.allowedTypes.length === 1 && resolved.allowedTypes[0] === 'build_inflect') return generateInflectBuild(ctx);
  const resolution = spokenOnly(resolved);
  // The lesson's tier rides on the session: the lever set reads it for when the model lever comes (default medium).
  const supportTier = ctx.supportTier === 'easy' || ctx.supportTier === 'medium' || ctx.supportTier === 'hard' ? ctx.supportTier : undefined;
  const tier = supportTier ? { supportTier } : {};
  const activeTypes = (resolution?.allowedTypes ?? ALL_CHALLENGE_TYPES) as WordFlipChallengeType[];
  const sessionSize = Math.max(5, activeTypes.length);
  const baseSchema = buildNounPoolSchema();
  const activeSchema = resolution
    ? constrainChallengeTypeEnum(baseSchema, activeTypes, CHALLENGE_TYPE_DOCS, { arrayName: 'nouns' })
    : baseSchema;
  const modeSection = buildModeConstraintSection(resolution, CHALLENGE_TYPE_DOCS);
  const seedHint = shuffle(activeTypes.flatMap(type => SEEDS_BY_TYPE[type]))
    .slice(0, 12)
    .map(seed => `${seed.word} ${seed.emoji}`)
    .join(', ');

  console.log(
    `[WordFlip] modes: ${resolution ? `${resolution.modes.map(mode => mode.evalMode).join('+')} (${resolution.source})` : 'mixed'} -> types [${activeTypes.join(', ')}]`,
  );

  // ── Word space (2026-10-13, service/wordSpace/wordFlipSpaces.ts): a single-rule session with a support tier
  //    takes its base words from code at the tier's difficulty (library nouns whose plural is itself a familiar
  //    word, or the rule's code-owned seed table). The answer is `deriveWordFlipAnswer`, as on the model path.
  //    No model call; too few bases → the model path.
  if (ctx.supportTier && !ctx.remediationFocus && activeTypes.length === 1) {
    const type = activeTypes[0];
    const grade = clampGradeToK2(ctx.grade, '1');
    const picks = tierPick(flipSpace(type, grade, deriveWordFlipAnswer, SEEDS_BY_TYPE[type]), ctx.supportTier, sessionSize,
      mulberry32(Math.floor(Math.random() * 2 ** 31)));
    console.log(`[WordFlip] Word space ${type} (${ctx.supportTier}, grade ${grade}): ${picks.length === sessionSize
      ? picks.map((p) => `${p.payload.word}>${p.payload.answer} ${p.structure} β${p.beta}`).join(', ') : `only ${picks.length}, model path`}`);
    if (picks.length === sessionSize) {
      const plural = type.startsWith('plural_') || type === 'irregulars';
      const challenges: WordFlipChallenge[] = picks.map((p, index) => ({
        id: `word-flip-${index + 1}`, type, sourceWord: p.payload.word, answer: p.payload.answer, emoji: p.payload.emoji,
        count: plural ? [2, 3, 4, 5][(index + p.payload.word.length) % 4] : undefined,
        wordSpace: { space: `flip-${type}`, structure: p.structure, beta: p.beta } satisfies WordSpaceStamp,
      }));
      return {
        title: plural ? 'One and Many' : 'Yesterday Words', challengeType: type, challenges, gradeLevel: ctx.gradeContext, ...tier,
      };
    }
  }

  try {
    const prompt = buildPrompt(ctx.topic, ctx.intent, ctx.gradeContext, seedHint, modeSection);
    let raw = await callGemini(activeSchema, prompt);
    let pool = validateNounPool(raw);
    const missingTypes = () => activeTypes.filter(type => !pool.some(noun => noun.type === type));

    if (pool.length < sessionSize || missingTypes().length > 0) {
      console.warn(`[WordFlip] usable pool ${pool.length}/${sessionSize}; missing [${missingTypes().join(', ')}] - retrying once`);
      const retryRaw = await callGemini(
        activeSchema,
        prompt,
        `PREVIOUS ATTEMPT REJECTED: regenerate 16 nouns and use every allowed type at least twice. `
        + `plural_s adds only -s; plural_es ends in s/x/ch/sh and adds only -es; plural_y changes consonant+y `
        + `to -ies; irregulars uses only the `
        + `supplied irregular list. Every entry needs lowercase letters, exactly one clear emoji, and a distinct word.`,
      );
      const retryPool = validateNounPool(retryRaw);
      if (coverageScore(retryPool, activeTypes) > coverageScore(pool, activeTypes)) {
        raw = retryRaw;
        pool = retryPool;
      }
    }

    const missing = activeTypes.filter(type => !pool.some(noun => noun.type === type));
    if (pool.length < sessionSize || missing.length > 0) {
      throw new Error(`[WordFlip] pool unusable after retry: ${pool.length}/${sessionSize} words; missing [${missing.join(', ')}]`);
    }
    const title = raw.title?.trim() ?? '';
    if (!title) throw new Error('[WordFlip] Gemini pool missing title');

    const countChoices = [2, 3, 4, 5];
    const counts = shuffle(Array.from(
      { length: sessionSize },
      (_, index) => countChoices[index % countChoices.length],
    ));
    const challenges: WordFlipChallenge[] = selectSessionNouns(pool, activeTypes, sessionSize).map((noun, index) => ({
      id: `word-flip-${index + 1}`,
      type: noun.type,
      sourceWord: noun.word,
      answer: noun.answer,
      emoji: noun.emoji,
      count: noun.type.startsWith('plural_') || noun.type === 'irregulars' ? counts[index] : undefined,
    }));

    const data: WordFlipData = {
      title,
      challengeType: activeTypes.length === 1 ? activeTypes[0] : 'mixed',
      challenges,
      gradeLevel: ctx.gradeContext,
      ...tier,
    };

    console.log('Word Flip Generated:', {
      title: data.title,
      poolSize: pool.length,
      challengeCount: challenges.length,
      words: challenges.map(challenge => challenge.sourceWord),
      types: challenges.map(challenge => challenge.type),
      counts: challenges.map(challenge => challenge.count),
    });
    return data;
  } catch (error) {
    console.error('Error generating word flip:', error);
    throw error;
  }
};
