import { Type, Schema } from "../aiProvider/aiTypes";
import { ai } from "../geminiClient";
import { makeLetterItems } from '../../primitives/visual-primitives/literacy/letterBuild';
import type { GenerationContext, SupportTier } from "../generation/generationContext";
import { buildRemediationPrompt } from "../generation/remediationPrompt";
import { clampGradeToK2 } from "../scopeContext";
import { themedFocusLine } from './themeFocus';
import { isCvcSpelling } from './letterGroups';
import { mulberry32, tierPick, tierPickFocus, type WordSpaceStamp } from '../wordSpace/pick';
import { blendFocus, blendScope, blendSpace, type BlendPattern } from '../wordSpace/phonicsSpaces';
import { scopeFromObjective } from '../wordSpace/scope';
import { PhonicsBlenderData } from "../../primitives/visual-primitives/literacy/PhonicsBlender";
import {
  resolveEvalModeConstraint,
  constrainChallengeTypeEnum,
  buildChallengeTypePromptSection,
  logEvalModeResolution,
  type ChallengeTypeDoc,
} from '../evalMode';

// ---------------------------------------------------------------------------
// Challenge type documentation registry
// ---------------------------------------------------------------------------

const CHALLENGE_TYPE_DOCS: Record<string, ChallengeTypeDoc> = {
  cvc: {
    promptDoc:
      `"cvc": Simple consonant-vowel-consonant words with 3 phonemes each (cat, dog, sun, bus). `
      + `Use short vowel sounds only. Each phoneme maps to exactly one letter. `
      + `K level. 4-5 words per session.`,
    schemaDescription: "'cvc' (simple CVC blending)",
  },
  cvce: {
    promptDoc:
      `"cvce": Words with silent-e and long vowel sounds (cake, bike, bone, cute). `
      + `IMPORTANT: The silent-e MUST be its own phoneme with sound "//" and letters "e". `
      + `The vowel before it uses its long sound. Example: "cake" = /k/ "c", /ā/ "a", /k/ "k", /silent/ "e". `
      + `NEVER use underscore notation like "a_e" or "i_e" in the letters field. `
      + `Only use regular CVCE words — exclude irregular words like "one", "done", "gone", "come", "some", "love", "have", "give", "live". `
      + `Grade 1 level. 4-6 words per session.`,
    schemaDescription: "'cvce' (silent-e words)",
  },
  blend: {
    promptDoc:
      `"blend": Words with consonant blends where each consonant is a separate phoneme: initial blends (stop, clap, frog, `
      + `drum, blue) AND final blends (lamp, sand, jump, fast, milk). Mix initial and final blends in the session. No `
      + `silent-e words. 3-5 phonemes per word. Grade 1 level. 4-6 words per session.`,
    schemaDescription: "'blend' (consonant blends)",
  },
  digraph: {
    promptDoc:
      `"digraph": Words with digraphs (sh, ch, th, wh, ph) where the digraph is ONE phoneme (ship, chop, thin, whip, phone), `
      + `at the start AND at the end (dash, rich, path, moth, graph). `
      + `3-4 phonemes per word. Grade 1 level. 4-6 words per session.`,
    schemaDescription: "'digraph' (two letters, one sound)",
  },
  'r-controlled': {
    promptDoc:
      `"r-controlled": Words with r-controlled vowels (ar, er, ir, or, ur) where the r-controlled vowel is ONE phoneme (farm, fern, bird, corn). `
      + `3-5 phonemes per word. Grade 2 level. 4-6 words per session.`,
    schemaDescription: "'r-controlled' (r-controlled vowels)",
  },
  diphthong: {
    promptDoc:
      `"diphthong": Words with diphthongs (oi/oy, ou/ow) where the diphthong is ONE phoneme (coin, boy, cloud, cow). `
      + `3-5 phonemes per word. Grade 2 level. 4-6 words per session.`,
    schemaDescription: "'diphthong' (vowel diphthongs)",
  },
};

// ---------------------------------------------------------------------------
// Within-mode support tier (ctx.supportTier) — SCAFFOLD WITHDRAWAL ONLY
//
// CONTRACT (docs/contracts/phonics-blender.md): difficulty here is owned by the
// EVAL-MODE ladder (cvc → cvce_blend → digraph → advanced). A support tier is
// strictly WITHIN-MODE: it withdraws on-screen / instructional HELP and NEVER
// touches which words are drawn, the `patternType`, the phoneme model, or the
// answer (R9 — tier must be separable from mode for calibration).
//
// That is exactly why nothing below reaches the prompt: the scaffold fields are
// stamped in CODE after the parse, deterministically, so the DRAW is identical
// across tiers and only the presentation differs.
//
// Levers (one field each), by modality:
//   #1 perception  showBlendPreview   — the listen-phase preview row.
//                                       'full' ("c · a · t → cat") → 'word' (the
//                                       target word only, no ordered letter
//                                       chain) → 'none' (row hidden; the student
//                                       works from tap-to-hear audio + emoji).
//   #4 structure   showSlotCount      — the build area's exact-phoneme-count "?"
//                                       drop slots vs. ONE open drop zone at hard.
//                                       The Check enable rule stays length-based
//                                       either way, so the answer is unchanged.
//   #1 perception  showTileLetters    — the small letters sub-label under the /k/
//                                       notation on READER-grade tiles. NO-OP at
//                                       Kindergarten, whose tiles are letter-
//                                       PRIMARY by band contract (R3).
//   #2 instruction nameTargetPhonemes — the tutor enumerates the word's sounds
//                                       when it introduces the word (easy/medium)
//                                       vs. names only the word (hard).
//
// NEVER withdrawn at ANY tier or grade (band supports always win):
//   • tap-to-hear phoneme + whole-word audio ([PRONOUNCE_SOUND]) — R2, the point
//     of the primitive;
//   • the Grade-K how-to-play protocol — R1 (protocol, not answer);
//   • letter-primary K tiles — R3;  • the Check confirm — R4 (no auto-submit);
//   • the word emoji — R8;         • the tile set itself — R6/R7 (no distractors,
//     no extra tiles, ever);        • the deterministic "Blend!" fallback.
// ---------------------------------------------------------------------------

interface PhonicsBlenderSupportScaffold {
  showBlendPreview: 'full' | 'word' | 'none';
  showSlotCount: boolean;
  showTileLetters: boolean;
  nameTargetPhonemes: boolean;
}

/** Pure tier → scaffold map. No content, no word choice, no patternType. */
function resolveSupportScaffold(tier: SupportTier): PhonicsBlenderSupportScaffold {
  return {
    showBlendPreview: tier === 'easy' ? 'full' : tier === 'medium' ? 'word' : 'none',
    showSlotCount: tier !== 'hard',
    showTileLetters: tier !== 'hard',
    nameTargetPhonemes: tier !== 'hard',
  };
}

/**
 * Schema definition for Phonics Blender Data
 *
 * Generates sound-by-sound word building activities for K-2 phonics instruction.
 * Students hear individual phonemes, arrange sound tiles in order, then blend
 * into complete words. Supports CVC, CVCE, blends, digraphs, diphthongs,
 * and r-controlled vowels.
 */
const phonicsBlenderSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Engaging title for the phonics blending activity (e.g., 'Blend CVC Words!')"
    },
    gradeLevel: {
      type: Type.STRING,
      description: "Target grade level ('K', '1', or '2')"
    },
    patternType: {
      type: Type.STRING,
      enum: ["cvc", "cvce", "blend", "digraph", "r-controlled", "diphthong"],
      description: "The phonics pattern type for this activity"
    },
    words: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: "Unique identifier for this word (e.g., 'w1', 'w2')"
          },
          targetWord: {
            type: Type.STRING,
            description: "The complete target word (e.g., 'cat', 'ship', 'cake')"
          },
          phonemes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: {
                  type: Type.STRING,
                  description: "Unique phoneme identifier (e.g., 'w1_p1', 'w1_p2')"
                },
                sound: {
                  type: Type.STRING,
                  description: "The phoneme displayed to the student in slash notation (e.g., '/k/', '/æ/', '/t/', '/sh/', '/ā/')"
                },
                letters: {
                  type: Type.STRING,
                  description: "The letter(s) this phoneme maps to in the word (e.g., 'c', 'a', 't', 'sh', 'th'). For CVCE words, silent-e is its own phoneme with letters 'e'."
                }
              },
              required: ["id", "sound", "letters"]
            },
            description: "Array of phonemes that make up this word, in correct blending order"
          },
          emoji: {
            type: Type.STRING,
            description: "A single emoji that visually represents the word (e.g., '🐱' for cat, '🚌' for bus, '🎂' for cake). Must be exactly one emoji character."
          },
          imageDescription: {
            type: Type.STRING,
            description: "Brief description of the word for visual context (e.g., 'a small furry cat')"
          }
        },
        required: ["id", "targetWord", "phonemes", "emoji", "imageDescription"]
      },
      description: "Array of 4-6 words to blend in this session"
    }
  },
  required: ["title", "gradeLevel", "patternType", "words"]
};

/**
 * Generate phonics blender data using Gemini AI
 *
 * Creates interactive sound-by-sound word building activities that scale
 * from Kindergarten CVC words through Grade 2 multisyllabic blending.
 *
 * @param topic - Theme for the word set (e.g., "Animals", "Food", "At the Park")
 * @param gradeLevel - Grade level ('K', '1', or '2') determines pattern complexity
 * @param config - Optional configuration overrides
 * @returns PhonicsBlenderData with grade-appropriate words and phoneme breakdowns
 */
/** The pattern a bundled mode serves this session: the one the objective names, else a random one. Exported for tests. */
export function pickBundledPattern(allowed: readonly string[], text: string, rand = Math.random): string {
  const t = text.toLowerCase();
  const named = allowed.filter(p => (p === 'blend' && /\bblends?\b|\bclusters?\b|\b(bl|cl|fl|gl|pl|sl|br|cr|dr|fr|gr|pr|tr|st|sp|sn|sk|sm|sw|mp|nd|nt|lk|ft)\b/.test(t))
    || (p === 'cvce' && /silent[- ]?e\b|magic[- ]?e\b|\bcvce\b|long vowel/.test(t))
    || (p === 'r-controlled' && /r-controlled|bossy r|\br[- ]vowels?\b/.test(t))
    || (p === 'diphthong' && /diphthong|\b(oi|oy|ou)\b/.test(t)));
  const from = named.length === 1 ? named : allowed;
  return from[Math.floor(rand() * from.length)] ?? allowed[0];
}

/**
 * A word the component can show and the tutor can judge: its tiles spell it in order, and its tiles fit the
 * pattern (a cvc word is spelled C-V-C with 3 tiles; a silent-e word ends in its own e tile; a digraph word
 * has a two-letter tile). Exported for the word-space test, which runs every space word through it.
 */
export function isBlendWordUsable(w: PhonicsBlenderData['words'][number], pattern: PhonicsBlenderData['patternType']): boolean {
  const tiles = w.phonemes ?? [];
  if (tiles.length < 2 || tiles.map((p) => p.letters).join('').toLowerCase() !== (w.targetWord ?? '').toLowerCase()) return false;
  if (tiles.some((p) => p.letters.includes('_') || !p.letters)) return false;
  switch (pattern) {
    case 'cvc': return isCvcSpelling(w.targetWord) && tiles.length === 3;
    case 'cvce': return tiles[tiles.length - 1].letters === 'e' && tiles[tiles.length - 1].sound === '//';
    case 'digraph': return tiles.some((p) => ['sh', 'ch', 'th', 'wh', 'ph'].includes(p.letters));
    case 'r-controlled': return tiles.some((p) => /^(ar|or|er|ir|ur)$/.test(p.letters));
    case 'diphthong': return tiles.some((p) => /^(oi|oy|ou|ow)$/.test(p.letters));
    case 'blend': return tiles.length >= 3;
  }
}

const SPACE_TITLES: Record<BlendPattern, string> = {
  cvc: 'Blend the Sounds!', cvce: 'Silent E Words', blend: 'Blend Words', digraph: 'Two Letters, One Sound',
  'r-controlled': 'Bossy R Words', diphthong: 'Vowel Sound Words',
};

type PhonicsBlenderConfig = Partial<PhonicsBlenderData & {
  /** Target eval mode from the IRT calibration system. */
  targetEvalMode: string;
}>;

export const generatePhonicsBlender = async (
  ctx: GenerationContext,
): Promise<PhonicsBlenderData> => {
  const { topic } = ctx;
  const intent = ctx.intent;
  const gradeLevel = ctx.gradeContext;
  const config = ctx.raw as PhonicsBlenderConfig;

  // ── Eval mode resolution ────────────────────────────────────────────
  // build_blend (open build, qa/open-build/ROADMAP.md OB-3L L4): start-blend and end-blend asks on the shared letter
  // build surface, code-owned; no model call. Any real word with the blend passes (the shared word judge).
  if (config?.targetEvalMode === 'build_blend') {
    const buildItems = makeLetterItems(['blend_start', 'blend_end'], [], [], 4);
    console.log('[PhonicsBlender] build_blend: letter build', buildItems.map(i => i.ask));
    return { title: 'Build Blend Words', gradeLevel: ctx.grade ?? '1', patternType: 'blend', words: [], task: 'letter_build',
      buildItems, ...(ctx.supportTier ? { supportTier: ctx.supportTier } : {}) } as PhonicsBlenderData;
  }
  const bundled = resolveEvalModeConstraint(
    'phonics-blender',
    config?.targetEvalMode,
    CHALLENGE_TYPE_DOCS,
  );
  // A session has ONE root patternType, so a mode that bundles two (cvce_blend = cvce + blend) used to pin
  // allowedTypes[0] and never serve a blend (PHB-1, tracker SP-18). The session's pattern now follows the objective
  // (blends/clusters → blend, silent e → cvce) and is drawn at random when it names neither, so both are reachable.
  const sessionPattern = bundled && bundled.allowedTypes.length > 1
    ? pickBundledPattern(bundled.allowedTypes, `${topic} ${intent ?? ''}`) : bundled?.allowedTypes[0];
  const evalConstraint = bundled && sessionPattern ? { ...bundled, allowedTypes: [sessionPattern],
    promptDocs: `- ${CHALLENGE_TYPE_DOCS[sessionPattern]?.promptDoc ?? ''}` } : bundled;
  logEvalModeResolution('PhonicsBlender', config?.targetEvalMode, evalConstraint);

  // Ladder rung from the canonical curriculum grade (ctx.grade) first; the prose
  // gradeLevel band never matched ['K','1','2'] and pinned every objective to 'K',
  // so grades 1-2 were served kindergarten cvc content.
  const gradeLevelKey = clampGradeToK2(
    ctx.grade,
    (['K', '1', '2'].includes(gradeLevel.toUpperCase()) ? gradeLevel.toUpperCase() : 'K') as 'K' | '1' | '2',
  );
  const defaultPatternType = gradeLevelKey === 'K' ? 'cvc' : gradeLevelKey === '1' ? 'blend' : 'r-controlled';

  // ── Word space (2026-10-13, service/wordSpace): with a support tier and no remediation focus, code picks the
  //    words at the tier's difficulty from the word library, inside the objective's letter scope, and builds
  //    each word's tiles from its letter-to-sound alignment. No model call. When the space cannot fill a
  //    session (fewer than 4 words), the model path below runs instead.
  if (ctx.supportTier && !ctx.remediationFocus) {
    const pattern = (evalConstraint?.allowedTypes[0] ?? config?.patternType ?? defaultPatternType) as BlendPattern;
    const parsed = scopeFromObjective([ctx.objective.text, intent, topic]);
    const space = blendSpace(pattern, gradeLevelKey, parsed);
    const rand = mulberry32(Math.floor(Math.random() * 2 ** 31));
    const scope = blendScope(pattern, parsed);
    const draw = (n: number) => (pattern === 'cvc' && scope.focusRule === 'most'
      ? tierPickFocus(space, blendFocus(scope), ctx.supportTier!, n, rand)
      : tierPick(space, ctx.supportTier!, n, rand));
    const five = draw(5);
    const picks = five.length === 5 ? five : draw(4);
    const words: PhonicsBlenderData['words'] = picks.map((p, i) => ({
      id: `w${i + 1}`,
      ...p.payload,
      phonemes: p.payload.phonemes.map((t, j) => ({ id: `w${i + 1}_p${j + 1}`, ...t })),
      wordSpace: { space: `phonics-${pattern}`, structure: p.structure, beta: p.beta } satisfies WordSpaceStamp,
    })).filter((w) => isBlendWordUsable(w, pattern));
    console.log(`[PhonicsBlender] Word space ${pattern} (${ctx.supportTier}, grade ${gradeLevelKey}, ${scope.label}, ${space.length} words): ${words.length >= 4
      ? picks.map((p) => `${p.words[0]} ${p.structure} β${p.beta}`).join(', ')
      : `only ${words.length}, model path`}`);
    if (words.length >= 4) {
      const scaffold = resolveSupportScaffold(ctx.supportTier);
      return {
        title: SPACE_TITLES[pattern], gradeLevel: gradeLevelKey, patternType: pattern, words,
        supportTier: ctx.supportTier, ...scaffold,
      };
    }
  }

  const activeSchema = evalConstraint
    ? constrainChallengeTypeEnum(phonicsBlenderSchema, evalConstraint.allowedTypes, CHALLENGE_TYPE_DOCS, {
        fieldName: 'patternType',
        rootLevel: true,
      })
    : phonicsBlenderSchema;

  // Grade-specific phonics pattern guidelines
  const gradeContext: Record<string, string> = {
    'K': `
KINDERGARTEN GUIDELINES:
- Pattern type: cvc (consonant-vowel-consonant)
- 4-5 words per session
- Only CVC words with 3 phonemes each (e.g., cat = /k/ /æ/ /t/)
- Use short vowel sounds: /æ/ (a), /ĕ/ (e), /ĭ/ (i), /ŏ/ (o), /ŭ/ (u)
- Use common consonant sounds kids know: b, c, d, f, g, h, j, k, l, m, n, p, r, s, t, v, w, z
- Choose concrete, familiar words kids can picture: cat, dog, sun, bus, map, hat, pin, mop, cup, bed
- Each phoneme should map to exactly one letter
- Phoneme sounds use simple slash notation: /k/, /a/, /t/
- Choose words a five-year-old already says; a word may fit the topic theme only if it is one of those
- Example: "cat" -> phonemes: [{ sound: "/k/", letters: "c" }, { sound: "/a/", letters: "a" }, { sound: "/t/", letters: "t" }]
`,
    '1': `
GRADE 1 GUIDELINES:
- Pattern types: cvce, blend, or digraph
- 4-6 words per session
- For CVCE: words with silent-e (cake, bike, bone, cute, lake)
  - The silent-e MUST be its own separate phoneme with sound "//" and letters "e"
  - The vowel before it uses its long sound: "cake" = /k/ "c", /ā/ "a", /k/ "k", /silent/ "e"
  - NEVER use underscore notation like "a_e" or "i_e" — each letter is its own phoneme
  - EXCLUDE irregular words: "one", "done", "gone", "come", "some", "love", "have", "give", "live"
- For BLENDS: words with consonant blends (stop, clap, frog, drum, skip)
  - Each consonant in the blend is a separate phoneme: /s/ /t/ /ŏ/ /p/ for "stop"
- For DIGRAPHS: words with sh, ch, th, wh (ship, chop, thin, whip)
  - The digraph counts as ONE phoneme: /sh/ /ĭ/ /p/ for "ship"
- Use a mix of short and long vowel sounds as appropriate
- 3-5 phonemes per word
- Choose words grade 1 students encounter in reading
`,
    '2': `
GRADE 2 GUIDELINES:
- Pattern types: r-controlled or diphthong
- 4-6 words per session
- For R-CONTROLLED: words with ar, er, ir, or, ur (farm, fern, bird, corn, burn)
  - The r-controlled vowel is ONE phoneme: /f/ /ar/ /m/ for "farm"
- For DIPHTHONGS: words with oi/oy, ou/ow (coin, boy, cloud, cow, point)
  - The diphthong is ONE phoneme: /k/ /oi/ /n/ for "coin"
- Can include multisyllabic words (2 syllables): basket, rabbit, sunset
  - Break into phonemes, not syllables: /b/ /a/ /s/ /k/ /ĕ/ /t/ for "basket"
- 3-6 phonemes per word
- Use grade 2 vocabulary that students are learning to decode
`
  };

  // ── Build prompt ────────────────────────────────────────────────────
  const phonicsRemediationSection = ctx.remediationFocus
    ? buildRemediationPrompt(ctx.remediationFocus) + `
- Use only real, familiar, decodable words - never invented pseudo-words.
- When contrasting confused sounds or patterns, place each one in separate real words; do not create a fake minimal pair.`
    : '';
  const challengeTypeSection = buildChallengeTypePromptSection(
    evalConstraint,
    CHALLENGE_TYPE_DOCS,
  ) + phonicsRemediationSection;

  const generationPrompt = `Create a phonics blending activity for the topic: "${topic}".
${themedFocusLine(topic, intent, { targets: 'target words', carrier: 'the title', themeWords: true })}
TARGET GRADE LEVEL: ${gradeLevelKey}

${!evalConstraint ? (gradeContext[gradeLevelKey] || gradeContext['K']) : ''}

${challengeTypeSection}

REQUIRED INFORMATION:

1. **Title**: Fun, engaging title for the activity that includes the topic

2. **Grade Level**: "${gradeLevelKey}"

3. **Pattern Type**: "${evalConstraint ? evalConstraint.allowedTypes[0] : (config?.patternType || defaultPatternType)}"

4. **Words** (4-6 words):
   For EACH word provide:
   - id: Unique word identifier (w1, w2, w3, etc.)
   - targetWord: The complete word
   - phonemes: Array of phonemes IN CORRECT BLENDING ORDER, EACH with:
     - id: Unique phoneme ID (w1_p1, w1_p2, etc.)
     - sound: The phoneme in slash notation (e.g., /k/, /sh/, /ā/)
     - letters: The letter(s) this phoneme maps to in the written word
   - emoji: A SINGLE emoji that clearly represents the word as a visual anchor for young readers
     - Examples: cat → 🐱, dog → 🐶, sun → ☀️, bus → 🚌, hat → 🎩, cake → 🎂, ship → 🚢, frog → 🐸
     - Must be exactly one emoji character
     - Choose the most universally recognized emoji for the word
     - Pick concrete, picturable words — if no clear emoji exists, choose a different word
   - imageDescription: Brief visual description of the word

   CRITICAL PHONEME RULES:
   - Every phoneme in the array must be in the correct blending order (left to right)
   - The concatenation of all phoneme "letters" fields MUST exactly spell the targetWord
     - VERIFY: join all letters fields with no separator — the result must equal targetWord exactly
   - Every sound in the word must have its own phoneme entry — do not skip any sounds
     - Example: "nine" = /n/ "n", /ī/ "i", /n/ "n", /silent/ "e" (4 phonemes, not 2)
   - Digraphs (sh, ch, th, wh) are SINGLE phonemes with 2-letter "letters" field
   - R-controlled vowels (ar, er, ir, or, ur) are SINGLE phonemes
   - Diphthongs (oi, oy, ou, ow) are SINGLE phonemes
   - Silent-e in CVCE words: the silent "e" MUST be its own separate phoneme with sound "//" and letters "e"
     - The vowel before it uses its long sound
     - NEVER use underscore notation like "a_e" or "i_e" in the letters field
     - Example: "cake" = /k/ "c", /ā/ "a", /k/ "k", /silent/ "e"
     - Example: "bike" = /b/ "b", /ī/ "i", /k/ "k", /silent/ "e"
   - NEVER include irregular words that don't follow the pattern (e.g., "one", "done", "have" are NOT CVCE)
   - Each phoneme ID must be unique within the word (use pattern: w1_p1, w1_p2)
   - Phoneme sounds should use simple notation students can understand

Now generate a phonics blending activity for "${topic}" at grade level ${gradeLevelKey}. Ensure all phoneme letters concatenate exactly to the target word.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-flash-lite-latest',
      contents: generationPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: activeSchema,
        systemInstruction: `You are an expert K-2 reading specialist and phonics instructor. You create engaging, developmentally appropriate phonics blending activities that teach students to decode words sound by sound. You understand phonemic awareness deeply — you know which letter combinations form single phonemes (digraphs, diphthongs, r-controlled vowels) vs. separate sounds. You always ensure phoneme breakdowns are linguistically accurate and that the concatenation of letter mappings exactly spells the target word. You choose words that are concrete, picturable, and motivating for young learners.`,
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No data returned from Gemini API");
    }

    const result = JSON.parse(text) as PhonicsBlenderData;

    // Merge only primitive data overrides. Cross-cutting registry signals are
    // private prompt inputs and must never ride into student-visible data.
    // `difficulty` stays stripped here on purpose — the support tier is read
    // from the normalized `ctx.supportTier` below, never re-parsed from config.
    const {
      targetEvalMode: _targetEvalMode,
      remediationFocus: _remediationFocus,
      objectiveId: _objectiveId,
      objectiveText: _objectiveText,
      objectiveVerb: _objectiveVerb,
      objectiveGrade: _objectiveGrade,
      intent: _intent,
      difficulty: _difficulty,
      ...configRest
    } = config as PhonicsBlenderConfig & Record<string, unknown>;
    void [_targetEvalMode, _remediationFocus, _objectiveId, _objectiveText, _objectiveVerb, _objectiveGrade, _intent, _difficulty];
    const finalData: PhonicsBlenderData = {
      ...result,
      ...configRest,
    };

    // ── Post-process: inject patternType if Gemini dropped it ──────────
    // Must run AFTER config merge since configRest may contain patternType: undefined
    if (!finalData.patternType) {
      finalData.patternType = (evalConstraint?.allowedTypes[0]
        ?? config?.patternType
        ?? defaultPatternType) as PhonicsBlenderData['patternType'];
    }

    // ── CVC gate (contract R6 in code) ──────────────────────────────────
    // The prompt alone held under a themed intent in the 2026-09-16 probe, but
    // a theme pulls toward its own nouns and "truck" is not CVC. A cvc word must
    // be spelled C-V-C, carry 3 phonemes, and have phoneme letters that spell
    // it. Keep the whole set if fewer than 3 would remain (the cvc-speller
    // floor), and say so.
    if (finalData.patternType === 'cvc' && Array.isArray(finalData.words)) {
      const isUsable = (w: PhonicsBlenderData['words'][number]) =>
        isCvcSpelling(w.targetWord ?? '')
        && (w.phonemes ?? []).length === 3
        && (w.phonemes ?? []).map((p) => p.letters).join('').toLowerCase() === w.targetWord.toLowerCase();
      const usable = finalData.words.filter(isUsable);
      const dropped = finalData.words.filter((w) => !isUsable(w)).map((w) => w.targetWord);
      if (dropped.length && usable.length >= 3) {
        finalData.words = usable;
        console.log(`[PhonicsBlender] dropped ${dropped.length} non-CVC word(s): ${dropped.join(', ')}`);
      } else if (dropped.length) {
        console.warn(`[PhonicsBlender] ${dropped.length} non-CVC word(s) but too few would remain; KEEPING ALL: ${dropped.join(', ')}`);
      }
    }

    // ── Within-mode support tier: withdraw scaffolding ONLY ────────────
    // Gated SOLELY on ctx.supportTier (already normalized upstream in
    // resolveGenerationContext) — never on patternType, never by re-parsing
    // config.difficulty here. No tier ⇒ no fields stamped ⇒ byte-identical
    // legacy full-help render. Runs AFTER the config merge so the tier is the
    // last word on presentation, and AFTER the patternType injection so it is
    // obvious the tier never participates in resolving the pattern (R9).
    const supportTier = ctx.supportTier;
    if (supportTier) {
      const scaffold = resolveSupportScaffold(supportTier);
      finalData.supportTier = supportTier;
      finalData.showBlendPreview = scaffold.showBlendPreview;
      finalData.showSlotCount = scaffold.showSlotCount;
      finalData.showTileLetters = scaffold.showTileLetters;
      finalData.nameTargetPhonemes = scaffold.nameTargetPhonemes;
    }

    console.log('Phonics Blender Generated:', {
      title: finalData.title,
      gradeLevel: finalData.gradeLevel,
      patternType: finalData.patternType,
      supportTier: supportTier ?? '(none — full help)',
      wordCount: finalData.words?.length || 0,
      words: finalData.words?.map(w => w.targetWord) || [],
    });

    return finalData;

  } catch (error) {
    console.error("Error generating phonics blender:", error);
    throw error;
  }
};
