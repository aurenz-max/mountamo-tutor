import { Type, Schema } from "../aiProvider/aiTypes";
import type { AnalogClockData, ClockChallenge } from "../../primitives/visual-primitives/math/AnalogClock";
import { ai } from "../geminiClient";
import type { GenerationContext } from "../generation/generationContext";
import {
  resolveEvalModeConstraint,
  constrainChallengeTypeEnum,
  buildChallengeTypePromptSection,
  logEvalModeResolution,
  type ChallengeTypeDoc,
} from "../evalMode";
import { buildScopePromptSection } from "../scopeContext";
import { difficultyBand, getItemSpace, resolveItemSpace, tierPick } from "../itemSpace";
import { bandFittingTargets, bandForGrid, clockChallenges, clockGrid, elapsedChallenges } from "./analogClockItemSpace";
import { buildAmPmSession } from "./clockAmPm";

const SPACE_COUNT = 5;

/**
 * read, set_time, match and elapsed sessions picked by code from the time item spaces at the requested
 * tier (analogClockItemSpace.ts), or null: no tier, another mode, no space fits the lesson, or the band
 * cannot fill a session on the lesson's minute grid. The LLM only names the elapsed activities.
 */
/**
 * Whether the lesson keeps every time on the hour (math-k audit 2026-11-10: TIME001-03-C, -E, -F are
 * o'clock objectives, and the K grid was half hours, so an o'clock lesson could show :30). One
 * schema-constrained flash-lite call over the lesson's own words; false on no topic, failure, or any
 * lesson that names half hours, quarters or minutes, which keeps the existing grid.
 */
export async function resolveWholeHours(lesson: { topic: string; intent?: string; objectiveText?: string; grade?: string }): Promise<boolean> {
  const { topic, intent, objectiveText, grade } = lesson;
  if (!topic && !intent && !objectiveText) return false;
  try {
    const result = await ai.models.generateContent({
      model: "gemini-flash-lite-latest",
      contents: `An analog clock activity picks its times in code. Decide whether THIS lesson keeps every time on the hour.

TOPIC: "${topic}"
${objectiveText ? `OBJECTIVE: "${objectiveText}"\n` : ''}${intent ? `INTENT: "${intent}"\n` : ''}GRADE: ${grade ?? 'unknown'}

- wholeHoursOnly = true ONLY when the lesson is about whole hours: "o'clock", "to the hour", "whole-hour times", "the hour hand points exactly to a number".
- wholeHoursOnly = false when the lesson includes half hours, half past, quarter hours, five minutes or minutes, or names no limit on the times.`,
      config: {
        temperature: 0,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: { wholeHoursOnly: { type: Type.BOOLEAN, description: "True only when every time in the lesson is on the hour (o'clock)." } },
          required: ["wholeHoursOnly"],
        },
      },
    });
    const whole = !!(result.text && JSON.parse(result.text)?.wholeHoursOnly === true);
    if (whole) console.log('[AnalogClock] lesson names whole hours: every time is on the hour');
    return whole;
  } catch (err) {
    console.warn('[AnalogClock] whole-hour resolution failed; keeping the grade grid', err);
    return false;
  }
}

async function clockFromItemSpace(opts: {
  mode?: string; difficulty?: string; topic: string; intent?: string; grade?: string; wholeHours?: boolean;
}): Promise<{ challenges: ClockChallenge[]; gradeBand: 'K' | '1-2' | '3-5' } | null> {
  const band = difficultyBand(opts.difficulty);
  const mode = opts.mode;
  if (!band || (mode !== 'read' && mode !== 'set_time' && mode !== 'match' && mode !== 'elapsed')) return null;
  const lesson = opts.intent || opts.topic;
  const elapsed = mode === 'elapsed';
  const spaceId = elapsed ? 'elapsed-time' : 'clock-time';
  const space = await resolveItemSpace(
    `Lesson: ${lesson}. In this activity the learner `
      + (elapsed ? 'finds how much time passes from a start time on a clock to an end time.'
        : mode === 'set_time' ? 'sets the hands of an analog clock to a time.' : 'reads the time an analog clock shows.'),
    opts.grade,
    [spaceId],
  );
  if (space !== spaceId) return null;
  // An o'clock lesson's grid is the whole hour. Its twelve times are too few for three tiers, so every
  // tier picks from all of them (the tier still sets the reading aids).
  const grid = opts.wholeHours ? 60 : clockGrid(opts.grade, `${opts.topic} ${opts.intent ?? ''}`);
  const log = (m: string) => console.log(`[AnalogClock] Item space ${space}: ${m}`);
  const pick = opts.wholeHours
    ? (n: number, _lo: number, _hi: number, rand?: () => number, accept?: (it: any) => boolean) =>
      getItemSpace(space).pick(n, -Infinity, Infinity, rand, accept)
    : tierPick(getItemSpace(space), log);
  let challenges: ClockChallenge[];
  if (elapsed) {
    let activities: string[] = [];
    try {
      const result = await ai.models.generateContent({
        model: "gemini-flash-lite-latest",
        contents: `Lesson: "${lesson}". List ${SPACE_COUNT + 1} different everyday activities a child does that start and end `
          + `at a time (e.g. "Soccer practice", "The school play"), each 1-4 words, capitalized. No times or numbers.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: { type: Type.OBJECT, properties: { activities: { type: Type.ARRAY, items: { type: Type.STRING } } }, required: ["activities"] },
        },
      });
      activities = ((result.text ? JSON.parse(result.text).activities : []) as string[])
        .map((a) => String(a).trim().replace(/[.!]+$/, ""))
        .filter((a) => /^[A-Z][A-Za-z' -]{1,30}$/.test(a));
    } catch (err) {
      console.warn("[AnalogClock] activity names failed; using the fallback list", err);
    }
    challenges = elapsedChallenges({ pick, band, count: SPACE_COUNT, grid, activities: Array.from(new Set(activities)) });
  } else {
    challenges = clockChallenges({ pick, band, count: SPACE_COUNT, grid, mode });
  }
  log(`${mode} band [${band.join(', ')}] grid ${grid}: `
    + (challenges.length ? challenges.map((c) => `${c.itemSpace!.structure}@${c.itemSpace!.beta}`).join(' ') : 'no session fits; own path kept'));
  if (!challenges.length) return null;
  return { challenges, gradeBand: bandFittingTargets(bandForGrid(grid, opts.grade), challenges) };
}

// ---------------------------------------------------------------------------
// Challenge type documentation registry
// ---------------------------------------------------------------------------

const CHALLENGE_TYPE_DOCS: Record<string, ChallengeTypeDoc> = {
  hand_name: {
    promptDoc:
      `"hand_name": Kindergarten. The child POINTS at the hand the question names — the short one for the hour, `
      + `the long one for the minutes. Give only targetHour and targetMinute (any time on the dial); the system `
      + `chooses which hand is asked for and writes the instruction, so do NOT say "hour hand" or "minute hand" `
      + `in yours. K.MD / 1.MD.3 foundation.`,
    schemaDescription: "'hand_name' (K: point at the named hand)",
  },
  count_face: {
    promptDoc:
      `"count_face": Kindergarten. The child taps the numbers 1 to 12 in order around the face. `
      + `Give only targetHour and targetMinute for the hands to rest at; the system writes the instruction. `
      + `No options, no time to read.`,
    schemaDescription: "'count_face' (K: tap 1-12 around the face)",
  },
  hear_time: {
    promptDoc:
      `"hear_time": Kindergarten. The child hears a whole-hour time read aloud and picks the clock FACE that shows it `
      + `from four faces. Give only targetHour (targetMinute is forced to :00); the system builds the four faces and `
      + `writes the instruction. Do NOT author options.`,
    schemaDescription: "'hear_time' (K: hear a time, pick the face)",
  },
  read: {
    promptDoc:
      `"read": Student reads an analog clock face and picks the correct time from 4 options. `
      + `Provide only targetHour and targetMinute (the time on the dial) — the system builds the 4 options and marks the correct one. Do NOT author options.`,
    schemaDescription: "'read' (read analog clock face)",
  },
  set_time: {
    promptDoc:
      `"set_time": Student drags clock hands to show a given time. `
      + `Only targetHour and targetMinute are needed — no MC options. `
      + `Instruction tells the student what time to set (e.g., "Set the clock to 3:15").`,
    schemaDescription: "'set_time' (set clock hands to target time)",
  },
  set_time_ampm: {
    promptDoc:
      `"set_time_ampm": Student sets the hands to an everyday event's time (waking up, lunch, bedtime) and picks a.m. or p.m. from the event.`,
    schemaDescription: "'set_time_ampm' (set the clock and choose a.m. or p.m.)",
  },
  match: {
    promptDoc:
      `"match": Student matches an analog clock face to the correct digital time from 4 options. `
      + `Provide only targetHour and targetMinute (the time on the dial) — the system builds the 4 options and marks the correct one. Do NOT author options.`,
    schemaDescription: "'match' (match analog to digital time)",
  },
  elapsed: {
    promptDoc:
      `"elapsed": Student watches a stopwatch and determines elapsed time. `
      + `Set startHour/startMinute for the starting time and targetHour/targetMinute for the ending time (the system computes elapsed = end − start, builds the 4 duration options, and marks the correct one — do NOT author options). `
      + `Include elapsedDescription (e.g., "30 minutes later") for flavor.`,
    schemaDescription: "'elapsed' (determine elapsed time)",
  },
};

type ChallengeType =
  | 'read' | 'set_time' | 'set_time_ampm' | 'match' | 'elapsed'
  // K clock-parts family: the face itself, before the time it tells.
  | 'hand_name' | 'count_face' | 'hear_time';

// ---------------------------------------------------------------------------
// Within-mode difficulty = structural SUPPORT tier (config.difficulty)
// ---------------------------------------------------------------------------
// The two-field contract: config.targetEvalMode says WHICH skill (task identity,
// matched to the objective by the manifest); config.difficulty says how much
// on-clock SUPPORT the student gets while reading/setting time ('easy' = max
// scaffolding, 'hard' = bare dial). The tier NEVER changes the time value — the
// eval mode + grade-band granularity own that. A harder tier means fewer reading
// aids (minute-tick numbers, hand-color legend, digital echo), never a different
// time. See memory: structural-difficulty-not-numeric.

type SupportTier = 'easy' | 'medium' | 'hard';

const SUPPORT_TIERS: readonly SupportTier[] = ['easy', 'medium', 'hard'];

/**
 * Read the manifest's support tier. The manifest schema enum-constrains
 * config.difficulty to exactly these values, so this is a STRICT lookup.
 * Unknown/absent → null (no tier applied; grade-band defaults stand).
 */
function normalizeSupportTier(difficulty?: string): SupportTier | null {
  const d = difficulty?.toLowerCase().trim() ?? '';
  return (SUPPORT_TIERS as readonly string[]).includes(d) ? (d as SupportTier) : null;
}

interface SupportScaffold {
  /** Number labels (0,5,10..55) at the minute-tick positions around the dial —
   *  offloads "what minute does the hand point to?". Strongest reading aid. */
  showMinuteNumbers: boolean;
  /** Hand-color legend ("blue = hour, white = minute") so the student doesn't
   *  have to recall which hand is which. */
  showHandLegend: boolean;
  /** Live digital echo of the displayed time. ANSWER-LEAK on read/match/elapsed
   *  (the displayed/elapsed time IS the asked answer there), so it is ONLY ever
   *  enabled on set_time, where the TARGET time is given and the echo is a
   *  self-check toward it — never the answer. Guarded per-mode in resolve. */
  showDigitalEcho: boolean;
  /** Prompt guidance describing the scaffolding level at this tier. */
  promptLines: string[];
}

/**
 * Resolve the on-clock reading-support structure for a tier on a pinned mode.
 * Support is withdrawn as the tier hardens; the per-mode lines reframe the SAME
 * "what time is it / set this time" task with fewer reading aids — never a
 * different time, never crossing grade-band granularity.
 *
 * Digital-echo answer-leak guard: the echo is the time readout. On read/match
 * the displayed time is the answer; on elapsed the duration is the answer (and
 * the stopwatch already shows live). So the echo is enabled ONLY on set_time —
 * and only at easy — where the asked answer is the TARGET the student is told to
 * reach, so a readout of the *current* hand position is a legitimate self-check.
 */
function resolveSupportStructure(pinnedType: ChallengeType, tier: SupportTier): SupportScaffold {
  const showMinuteNumbers = tier === 'easy';
  // The hand legend says which hand is which — in hand_name that IS the answer,
  // so it is off at every tier there. (Answer-leak rule, not a tier decision.)
  const showHandLegend = pinnedType !== 'hand_name' && tier !== 'hard';
  // ANSWER-LEAK guard: echo only on set_time (target given), and only at easy.
  const showDigitalEcho = (pinnedType === 'set_time' || pinnedType === 'set_time_ampm') && tier === 'easy';

  const promptLines: string[] = [
    `Support tier: ${tier.toUpperCase()} — this sets on-clock READING SUPPORT only (${tier === 'easy' ? 'maximum support: minute-position numbers and a hand-color legend help the student read the dial' : tier === 'medium' ? 'moderate support: only the hand-color legend remains; the student reads the minute position themselves' : 'minimum support: a bare dial — the student reads hand positions unaided and explains what they see'}). The TIME VALUE never changes by tier — keep it on the grade-band granularity and within the eval mode. A harder tier removes reading AIDS, never changes the time.`,
  ];
  switch (pinnedType) {
    case 'read':
    case 'match':
      promptLines.push(
        tier === 'easy'
          ? 'The dial shows numbered minute marks and a hand legend; hints may name which hand to read first (short = hour) but never state the time.'
          : tier === 'hard'
            ? 'The dial is bare (no minute numbers, no legend); hints should ask the student to describe where each hand points and reason out the time, never naming it.'
            : 'The dial keeps the hand legend but drops the minute numbers; hints point to a hand position rather than naming the time.',
      );
      break;
    case 'set_time':
    case 'set_time_ampm':
      promptLines.push(
        tier === 'easy'
          ? 'The student is told the TARGET time; numbered minute marks, a hand legend, and a digital echo of the current hand position help them check their progress toward the target (the echo shows what they have set, not the answer — the answer was given).'
          : tier === 'hard'
            ? 'Bare dial, no digital echo: the student must judge the hand positions against the target by eye and explain how they know they have it right.'
            : 'Keep the hand legend but drop the minute numbers and the digital echo; the student aligns the hands to the target using the dial alone.',
      );
      break;
    case 'hand_name':
    case 'count_face':
    case 'hear_time':
      promptLines.push(
        'Kindergarten clock parts: the child points at a hand, counts the numbers round the face, or picks the face that matches a spoken time. Never name which hand is which in the instruction or the hint — that is the answer in hand_name.',
      );
      break;
    case 'elapsed':
      promptLines.push(
        tier === 'easy'
          ? 'Numbered minute marks and a hand legend help the student read the start and end positions; the duration itself is never stated.'
          : tier === 'hard'
            ? 'Bare dial; the student reads start and end positions and reasons out the elapsed duration unaided.'
            : 'Keep the hand legend but drop the minute numbers; the student reads the positions to find the duration.',
      );
      break;
  }
  return { showMinuteNumbers, showHandLegend, showDigitalEcho, promptLines };
}

/**
 * Apply the within-mode support tier deterministically (reading aids only; code owns the SUPPORT
 * structure). Runs PER CHALLENGE, gated only on a tier being present (a blended session must get it too):
 * each challenge resolves its scaffold from its OWN mode. NEVER touches the time values or the options,
 * and the digital echo can only appear where it is not the answer (resolveSupportStructure).
 */
function applySupportTier(data: { challenges: unknown[] }, supportTier: SupportTier | null, pinnedType?: ChallengeType): void {
  if (!supportTier) return;
  for (const ch of data.challenges as Array<{
    type: ChallengeType;
    showMinuteNumbers?: boolean;
    showHandLegend?: boolean;
    showDigitalEcho?: boolean;
    supportTier?: SupportTier;
  }>) {
    const sc = resolveSupportStructure(ch.type, supportTier);
    ch.showMinuteNumbers = sc.showMinuteNumbers;
    ch.showHandLegend = sc.showHandLegend;
    ch.showDigitalEcho = sc.showDigitalEcho;
    ch.supportTier = supportTier;
  }
  console.log(
    `[AnalogClock] Support tier "${supportTier}" applied per-challenge (${pinnedType ? `single-mode ${pinnedType}` : 'blended'})`,
  );
}

// ---------------------------------------------------------------------------
// Deterministic MC synthesis (POST-PROCESS-DERIVE — AC-1)
// ---------------------------------------------------------------------------
// The LLM cannot reliably author 4 well-formed, non-leaking MC options with a
// correct index: flash-lite drops the nullable option fields (SP-14), and its
// free-text elapsed-duration strings defeat any substring match (e.g. "5 minutes"
// ⊂ "45 minutes"). So the SYSTEM owns the options — we compute the correct answer
// from the time values the LLM chose, synthesize [correct + 3 distractors] in ONE
// canonical format, shuffle, and set correctOptionIndex to the correct slot.
// Always emits exactly 4 options → the component's getOptions() filter never drops
// a slot, so the rendered indices can never desync from correctOptionIndex.

/** "H:MM" — mirrors the component's formatTime (hour normalized to 1–12). */
function formatClockTime(hour: number, minute: number): string {
  const h = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  return `${h}:${String(minute).padStart(2, '0')}`;
}

/** Canonical elapsed-duration phrasing — used for BOTH the correct option and the
 *  distractors so the correct answer can't be spotted by format. */
function formatDuration(totalMins: number): string {
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h > 0 && m > 0) return `${h} hour${h > 1 ? 's' : ''} ${m} minute${m > 1 ? 's' : ''}`;
  if (h > 0) return `${h} hour${h > 1 ? 's' : ''}`;
  return `${m} minute${m > 1 ? 's' : ''}`;
}

/** Grade-band minute granularity — distractors stay on the same grid as the answer
 *  so the correct time isn't the only "clean" value on the dial. */
function allowedMinutesFor(gradeBand: string): number[] {
  if (gradeBand === 'K') return [0, 30];
  if (gradeBand === '1-2') return [0, 15, 30, 45];
  return [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
}

/** Shift an hour by ±n keeping it in the 1–12 range. */
function shiftHour(hour: number, delta: number): number {
  return ((hour - 1 + delta) % 12 + 12) % 12 + 1;
}

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** 3 plausible wrong "H:MM" times, distinct from the correct time and each other. */
function buildTimeDistractors(targetHour: number, targetMinute: number, gradeBand: string, wholeHours = false): string[] {
  const correct = formatClockTime(targetHour, targetMinute);
  // An o'clock lesson's wrong times are other whole hours: a 3:30 beside 3:00 tests a grid it never taught.
  const minutes = wholeHours ? [0] : allowedMinutesFor(gradeBand);
  const hours = [targetHour, shiftHour(targetHour, 1), shiftHour(targetHour, -1), shiftHour(targetHour, 2), shiftHour(targetHour, -2)];
  const pool = new Set<string>();
  for (const h of hours) {
    for (const m of minutes) {
      const s = formatClockTime(h, m);
      if (s !== correct) pool.add(s);
    }
  }
  return shuffleInPlace(Array.from(pool)).slice(0, 3);
}

/** How far apart the two hands sit on the dial, in degrees (0 = one behind the other). */
function handSeparation(hour: number, minute: number): number {
  const hourDeg = ((hour % 12) + minute / 60) * 30;
  const minuteDeg = minute * 6;
  const d = Math.abs(hourDeg - minuteDeg) % 360;
  return d > 180 ? 360 - d : d;
}

/**
 * A time whose two hands a child can tell apart. `hand_name` asks them to point
 * at one, and at 6:30 the hands sit fifteen degrees apart — the long one is
 * hidden behind the short one and the question has no answer. Found on the
 * 2026-09-09 K probe; the oracle now refuses it, and this keeps it from arising.
 */
function separableTime(hour: number, minute: number): { hour: number; minute: number } {
  const candidates = [
    { hour, minute },
    { hour, minute: minute === 0 ? 30 : 0 },
    { hour: shiftHour(hour, 3), minute },
    { hour: shiftHour(hour, 3), minute: minute === 0 ? 30 : 0 },
  ];
  return candidates.find((c) => handSeparation(c.hour, c.minute) >= 25) ?? { hour: 3, minute: 0 };
}

/** Hour words, so a K instruction can SAY the time the child is listening for. */
const HOUR_WORDS = [
  '', 'one', 'two', 'three', 'four', 'five', 'six',
  'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
];

/** 3 wrong whole-hour faces for hear_time — every option differs by the HOUR,
 *  so the child is choosing between clock faces, not reading minute hands. */
function buildHourFaceDistractors(targetHour: number): string[] {
  const pool: string[] = [];
  for (let h = 1; h <= 12; h++) if (h !== targetHour) pool.push(formatClockTime(h, 0));
  return shuffleInPlace(pool).slice(0, 3);
}

/** 3 plausible wrong elapsed durations, distinct from the correct duration. */
function buildDurationDistractors(elapsedMins: number): string[] {
  const correct = formatDuration(elapsedMins);
  const seen = new Set<string>([correct]);
  const out: string[] = [];
  const offsets = [15, 30, 45, 60, 90, -15, -30, -60, 120, 180];
  for (const off of shuffleInPlace([...offsets])) {
    const v = elapsedMins + off;
    if (v <= 0) continue;
    const s = formatDuration(v);
    if (!seen.has(s)) { seen.add(s); out.push(s); }
    if (out.length === 3) break;
  }
  // Defensive fill — the offset pool is always large enough in practice.
  let mult = 1;
  while (out.length < 3 && mult <= 6) {
    const s = formatDuration(elapsedMins + 60 * mult++);
    if (!seen.has(s)) { seen.add(s); out.push(s); }
  }
  return out.slice(0, 3);
}

/** Synthesize option0-3 + correctOptionIndex on a read/match/elapsed challenge,
 *  DISCARDING any options the LLM produced. Correct-by-construction: no dropped
 *  fields, no string matching. */
function synthesizeMCOptions(
  ch: {
    type: string;
    targetHour: number;
    targetMinute: number;
    startHour?: number;
    startMinute?: number;
    option0?: string;
    option1?: string;
    option2?: string;
    option3?: string;
    correctOptionIndex?: number;
  },
  gradeBand: string,
  wholeHours = false,
): void {
  let correctStr: string;
  let distractors: string[];

  if (ch.type === 'elapsed') {
    const sH = ch.startHour ?? ch.targetHour;
    const sM = ch.startMinute ?? 0;
    const startTotal = (sH % 12) * 60 + sM;
    let endTotal = (ch.targetHour % 12) * 60 + ch.targetMinute;
    if (endTotal <= startTotal) endTotal += 720; // crossed 12
    const elapsedMins = endTotal - startTotal;
    correctStr = formatDuration(elapsedMins);
    distractors = buildDurationDistractors(elapsedMins);
  } else if (ch.type === 'hear_time') {
    // The options are FACES, and they differ by the hour alone.
    correctStr = formatClockTime(ch.targetHour, 0);
    distractors = buildHourFaceDistractors(ch.targetHour);
  } else {
    // read / match — the answer is the time shown on the dial
    correctStr = formatClockTime(ch.targetHour, ch.targetMinute);
    distractors = buildTimeDistractors(ch.targetHour, ch.targetMinute, gradeBand, wholeHours);
  }

  const options = shuffleInPlace([correctStr, ...distractors]);
  ch.option0 = options[0];
  ch.option1 = options[1];
  ch.option2 = options[2];
  ch.option3 = options[3];
  ch.correctOptionIndex = options.indexOf(correctStr);
}

// ---------------------------------------------------------------------------
// Gemini JSON schema
// ---------------------------------------------------------------------------

const analogClockSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Title for the clock activity (e.g., 'Reading the Clock', 'What Time Is It?')",
    },
    description: {
      type: Type.STRING,
      description: "Brief educational description of what students will learn",
    },
    gradeBand: {
      type: Type.STRING,
      description: "Grade band: 'K' for Kindergarten, '1-2' for Grades 1-2, '3-5' for Grades 3-5",
    },
    challenges: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: "Unique challenge ID (e.g., 'c1', 'c2')",
          },
          type: {
            type: Type.STRING,
            description: "Challenge type: 'read' (read analog clock face), 'set_time' (set clock hands to target time), 'match' (match analog to digital time), 'elapsed' (determine elapsed time)",
          },
          instruction: {
            type: Type.STRING,
            description: "Student-facing instruction. Do NOT reveal the answer in the text.",
          },
          targetHour: {
            type: Type.NUMBER,
            description: "Target hour (1-12)",
          },
          targetMinute: {
            type: Type.NUMBER,
            description: "Target minute (0-59)",
          },
          // NOTE: option0-3 and correctOptionIndex are intentionally NOT in this
          // schema. The system synthesizes the 4 MC options and the correct index
          // deterministically from the time values (see synthesizeMCOptions). Asking
          // flash-lite for them caused dropped fields (SP-14) and substring-match
          // desync (AC-1).
          startHour: {
            type: Type.NUMBER,
            description: "Starting hour for elapsed-time challenges (1-12)",
          },
          startMinute: {
            type: Type.NUMBER,
            description: "Starting minute for elapsed-time challenges (0-59)",
          },
          elapsedDescription: {
            type: Type.STRING,
            description: "Description of elapsed time (e.g., '30 minutes later')",
          },
          hint: {
            type: Type.STRING,
            description: "Hint text shown after incorrect attempts",
          },
        },
        required: ["id", "type", "instruction", "targetHour", "targetMinute", "hint"],
      },
      description: "Array of 4-6 progressive challenges",
    },
  },
  required: ["title", "challenges", "gradeBand"],
};

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

type AnalogClockConfig = {
  targetEvalMode?: string;
  /**
   * Per-component support tier from the manifest ('easy' | 'medium' | 'hard').
   * Second axis of the two-field contract: targetEvalMode = which skill,
   * difficulty = how much on-clock reading scaffolding within it. NEVER changes
   * the time value (eval-mode/grade-band axis owns that).
   */
  difficulty?: string;
};

export const generateAnalogClock = async (
  ctx: GenerationContext,
): Promise<AnalogClockData> => {
  const { topic } = ctx;
  const gradeLevel = ctx.gradeContext;
  const scopeSection = buildScopePromptSection(ctx.scope);
  const config = ctx.raw as AnalogClockConfig;
  // ── Resolve eval mode ──
  const evalConstraint = resolveEvalModeConstraint(
    'analog-clock',
    config?.targetEvalMode,
    CHALLENGE_TYPE_DOCS,
  );

  // ── Within-mode support tier (only meaningful within ONE pinned mode for the
  // prompt tone; the deterministic application at the end runs per challenge). ──
  const pinnedType =
    evalConstraint?.allowedTypes.length === 1
      ? (evalConstraint.allowedTypes[0] as ChallengeType)
      : undefined;
  const supportTier = normalizeSupportTier(config?.difficulty);
  const tierScaffold =
    pinnedType && supportTier ? resolveSupportStructure(pinnedType, supportTier) : null;
  const tierSection = tierScaffold
    ? `\n## WITHIN-MODE SUPPORT TIER (reading-aid level — NOT time value)\n${tierScaffold.promptLines.map((l) => `- ${l}`).join('\n')}\n`
    : '';

  // ── set_time_ampm is code-only: the event table owns every item (clockAmPm.ts); the tier picks the events. ──
  if (pinnedType === 'set_time_ampm') {
    const challenges = buildAmPmSession(supportTier);
    const ampmData: AnalogClockData = {
      title: 'Set the Clock: a.m. or p.m.?',
      description: 'Set the hands to the time of each event, then choose a.m. or p.m.',
      gradeBand: bandFittingTargets('1-2', challenges),
      challenges,
    };
    applySupportTier(ampmData, supportTier, pinnedType);
    console.log(`[AnalogClock] set_time_ampm ${supportTier ?? 'no tier'}: ${challenges.map((c) => `${c.event} ${c.targetHour}:${String(c.targetMinute).padStart(2, '0')} ${c.period}`).join(' | ')}`);
    return ampmData;
  }

  // ── Item-space path: with a tier, code picks the times (the tier also keeps its reading aids). ──
  // ── Whole hours: an o'clock lesson keeps every time on the hour (read from the lesson, not a regex).
  // Asked only where times are picked (read, set_time, match, elapsed, or a blend) and the lesson names
  // no finer grid. ──
  const lessonIntent = (config as { intent?: string })?.intent ?? ctx.intent;
  const timeModes = !pinnedType || ['read', 'set_time', 'match', 'elapsed'].includes(pinnedType);
  const wholeHours = timeModes && clockGrid(ctx.grade, `${topic} ${lessonIntent ?? ''}`) >= 30
    ? await resolveWholeHours({ topic, intent: lessonIntent, objectiveText: ctx.scope?.objectiveText, grade: ctx.grade })
    : false;

  const spaced = await clockFromItemSpace({
    mode: pinnedType, difficulty: config?.difficulty, topic, intent: (config as { intent?: string })?.intent, grade: ctx.grade,
    wholeHours,
  });
  if (spaced) {
    const spacedData: AnalogClockData = {
      title: pinnedType === 'elapsed' ? 'How Much Time Passes?' : pinnedType === 'set_time' ? 'Set the Clock' : 'What Time Is It?',
      description: pinnedType === 'elapsed' ? 'Find how much time passes from the start to the end.' : 'Read the hands of the clock.',
      gradeBand: spaced.gradeBand,
      challenges: spaced.challenges,
    };
    applySupportTier(spacedData, supportTier, pinnedType);
    return spacedData;
  }

  // ── Build mode-constrained schema ──
  const activeSchema = evalConstraint
    ? constrainChallengeTypeEnum(analogClockSchema, evalConstraint.allowedTypes, CHALLENGE_TYPE_DOCS)
    : analogClockSchema;

  // ── Build prompt ──
  const challengeTypeSection = buildChallengeTypePromptSection(evalConstraint, CHALLENGE_TYPE_DOCS);

  const prompt = `
Create an educational analog clock activity for teaching "${topic}" to ${gradeLevel} students.
${scopeSection}
CONTEXT:
- Students learn to read analog clocks, set times, match analog to digital, and calculate elapsed time
- The analog clock has an hour hand and a minute hand on a 12-hour face
- Key skills: telling time, understanding hour/minute relationship, elapsed time

${challengeTypeSection}
${tierSection}
${wholeHours ? `WHOLE HOURS (overrides the granularity below): this lesson is about o'clock times. targetMinute (and startMinute) must be 0 in every challenge.\n` : ''}GRADE-LEVEL TIME GRANULARITY (CRITICAL):
- Kindergarten (gradeBand "K"): ONLY use :00 (on the hour) and :30 (half-hour). targetMinute must be 0 or 30.
- Grades 1-2 (gradeBand "1-2"): Use :00, :15, :30, :45 (quarter-hour intervals). targetMinute must be 0, 15, 30, or 45.
- Grades 3-5 (gradeBand "3-5"): Use 5-minute intervals. targetMinute must be a multiple of 5 (0, 5, 10, 15, ..., 55).

CHALLENGE TYPE RULES:
- "read" and "match": Provide ONLY targetHour and targetMinute (the time on the dial). The system synthesizes the 4 MC options and the correct index — do NOT author options.
- "set_time": Only needs targetHour, targetMinute, and instruction. No MC options needed.
- "elapsed": Set startHour/startMinute and targetHour/targetMinute (the end time). Include elapsedDescription. The system computes elapsed = end − start and synthesizes the 4 duration options and the correct index — do NOT author options.

CRITICAL RULES:
1. Generate 4-6 challenges that progress in difficulty
2. Do NOT reveal the answer in the instruction text
3. Do NOT author multiple-choice options — the system builds them deterministically from your time values. Just choose good, grade-appropriate times.
4. targetHour must be 1-12, targetMinute must be 0-59
5. Use warm, age-appropriate language
6. Include helpful hints that guide without giving the answer
7. Vary the hours used across challenges — do not repeat the same hour

Return the complete analog clock configuration.
`;

  logEvalModeResolution('AnalogClock', config?.targetEvalMode, evalConstraint);

  const result = await ai.models.generateContent({
    model: "gemini-flash-lite-latest",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: activeSchema,
    },
  });

  const data = result.text ? JSON.parse(result.text) : null;

  if (!data) {
    throw new Error('No valid analog clock data returned from Gemini API');
  }

  // ── Validation & defaults ──

  // gradeBand
  if (data.gradeBand !== 'K' && data.gradeBand !== '1-2' && data.gradeBand !== '3-5') {
    const gl = gradeLevel.toLowerCase();
    if (gl.includes('kinder') || gl.includes('k')) data.gradeBand = 'K';
    else if (gl.includes('1') || gl.includes('2')) data.gradeBand = '1-2';
    else data.gradeBand = '3-5';
  }

  // Filter to valid challenge types
  const validTypes = ['read', 'set_time', 'match', 'elapsed', 'hand_name', 'count_face', 'hear_time'];
  data.challenges = (data.challenges || []).filter(
    (c: { type: string }) => validTypes.includes(c.type),
  );

  // Validate each challenge
  for (const ch of data.challenges as Array<{
    type: string;
    targetHour: number;
    targetMinute: number;
    startHour?: number;
    startMinute?: number;
    correctOptionIndex?: number;
    option0?: string;
    option1?: string;
    option2?: string;
    option3?: string;
    hint?: string;
  }>) {
    // Clamp targetHour to 1-12
    if (ch.targetHour < 1 || ch.targetHour > 12 || !Number.isInteger(ch.targetHour)) {
      ch.targetHour = Math.max(1, Math.min(12, Math.round(ch.targetHour || 12)));
    }
    // Clamp targetMinute to 0-59
    if (ch.targetMinute < 0 || ch.targetMinute > 59 || !Number.isInteger(ch.targetMinute)) {
      ch.targetMinute = Math.max(0, Math.min(59, Math.round(ch.targetMinute || 0)));
    }

    // Validate elapsed-specific fields
    if (ch.type === 'elapsed') {
      if (ch.startHour != null) {
        ch.startHour = Math.max(1, Math.min(12, Math.round(ch.startHour)));
      }
      if (ch.startMinute != null) {
        ch.startMinute = Math.max(0, Math.min(59, Math.round(ch.startMinute)));
      }
    }

    // MC options + correctOptionIndex are synthesized deterministically below
    // (synthesizeMCOptions), AFTER the fallback so real and fallback challenges
    // are handled uniformly. No string matching, no trust in LLM option fields.

    // Ensure hint exists
    if (!ch.hint) {
      ch.hint = 'Look carefully at where the hour and minute hands are pointing.';
    }
  }

  // ── Fallback if empty ── (options synthesized by the pass below, not hardcoded)
  if (data.challenges.length === 0) {
    const fallbackType = evalConstraint?.allowedTypes[0] ?? 'read';
    console.log(`[AnalogClock] No valid challenges — using ${fallbackType} fallback`);
    data.challenges = [{
      id: 'c1',
      type: fallbackType,
      instruction: fallbackType === 'set_time'
        ? 'Set the clock to 3:00!'
        : 'What time does the clock show?',
      targetHour: 3,
      targetMinute: 0,
      hint: 'Look at the short hand first — it points to the hour.',
    }];
  }

  // ── Whole hours: every read, match, set_time and elapsed time on the hour, and code's wording, since
  // the model's instruction or hint may name the minutes it chose. ──
  if (wholeHours) {
    for (const ch of data.challenges as Array<{ type: string; targetHour: number; targetMinute: number; startMinute?: number; instruction?: string; hint?: string }>) {
      if (!['read', 'match', 'set_time', 'elapsed'].includes(ch.type)) continue;
      ch.targetMinute = 0;
      if (ch.type === 'elapsed') { ch.startMinute = 0; continue; }
      if (ch.type === 'set_time') {
        ch.instruction = `Set the clock to ${formatClockTime(ch.targetHour, 0)}.`;
        ch.hint = 'The long hand points at the 12. Where does the short hand point?';
      } else {
        if (/\d/.test(ch.instruction ?? '')) ch.instruction = ch.type === 'match' ? 'Which digital time matches the clock?' : 'What time does the clock show?';
        ch.hint = 'Look at the short hand first. Where is the long hand pointing?';
      }
    }
  }

  // ── SESSION FLOOR for the K clock parts. A live atlas draw came back with a
  // single hand_name item (AC-7): one item is a demo, not practice, and with one
  // item the hand alternation below can only ever ask for the hour — the child
  // never meets the minute hand at all. The clones carry different hours; the
  // pass underneath then owns their hands, times and wording, exactly as it does
  // for the model's own. ──
  {
    const K_CLOCK_MODES = new Set(['hand_name', 'count_face', 'hear_time']);
    const pinnedK = pinnedType && K_CLOCK_MODES.has(pinnedType) ? pinnedType : null;
    const list = data.challenges as Array<{ id: string; type: string; targetHour: number; targetMinute: number }>;
    if (pinnedK && list.length > 0 && list.length < 4) {
      const seed = list.find((c) => c.type === pinnedK) ?? list[0];
      let guard = 0;
      while (list.length < 4 && guard++ < 8) {
        const i = list.length;
        list.push({
          ...seed,
          id: `c${i + 1}`,
          type: pinnedK,
          targetHour: shiftHour(seed.targetHour, i * 2 + 1),
          targetMinute: seed.targetMinute,
        });
      }
      console.log(`[AnalogClock] Session floor: backfilled to ${list.length} ${pinnedK} challenges`);
    }
  }

  // ── K clock parts: code owns which hand is asked for, the hand positions
  // that make the two hands tellable apart, and the wording. The model is never
  // told which hand the question is about, so it cannot answer it in the
  // instruction — and a face where both hands overlap (12:00) has no answer at
  // all, so it is moved rather than shipped. ──
  {
    let handIndex = 0;
    for (const ch of data.challenges as Array<{
      type: string;
      targetHour: number;
      targetMinute: number;
      targetHand?: 'hour' | 'minute';
      instruction?: string;
      hint?: string;
    }>) {
      if (ch.type === 'hand_name') {
        // Alternate the asked-for hand: drawn per challenge, a five-item session
        // lands on one hand every time often enough to be guessable.
        ch.targetHand = handIndex % 2 === 0 ? 'hour' : 'minute';
        handIndex += 1;
        // The hands must be far apart on the dial. :30 puts the long hand down
        // and the short hand mid-way between two numbers; :00 puts it straight
        // up, which collides with the short hand at twelve o'clock.
        // Whole hours or half past, then moved if the two hands would sit on
        // top of each other (12:00, and 5:30 / 6:30 where the short hand has
        // drifted down to meet the long one).
        const snapped = ch.targetMinute >= 15 && ch.targetMinute < 45 ? 30 : 0;
        const separable = separableTime(ch.targetHour, snapped);
        ch.targetHour = separable.hour;
        ch.targetMinute = separable.minute;
        ch.instruction = ch.targetHand === 'hour'
          ? 'Touch the hand that tells us the hour.'
          : 'Touch the hand that tells us the minutes.';
        ch.hint = ch.targetHand === 'hour'
          ? 'One hand is short and one is long. The short one moves slowly, all day long.'
          : 'One hand is short and one is long. The long one races all the way round in an hour.';
      }
      if (ch.type === 'count_face') {
        ch.instruction = 'Touch the numbers all the way round the clock. Start at 1.';
        ch.hint = 'After 1 comes 2. Keep going round the same way.';
      }
      if (ch.type === 'hear_time') {
        // Whole hours only: the child is matching a spoken time to a face.
        ch.targetMinute = 0;
        ch.instruction = `Which clock shows ${HOUR_WORDS[ch.targetHour] ?? ch.targetHour} o'clock?`;
        ch.hint = 'Look at the short hand on each clock. Which one points at the number you heard?';
      }
    }
  }

  // The hands snap to the band's grid: a set_time target off it (2:25 on a quarter-hour snap) could not be set.
  data.gradeBand = bandFittingTargets(data.gradeBand, data.challenges);

  // elapsed: the dial shows only the start, so the instruction must name the end time ("finished at the target
  // time shown" has no answer). One that does not, or that names the duration, is rewritten in code.
  for (const ch of data.challenges as Array<{ type: string; instruction?: string; startHour?: number; startMinute?: number; targetHour: number; targetMinute: number }>) {
    if (ch.type !== 'elapsed') continue;
    const end = formatClockTime(ch.targetHour, ch.targetMinute);
    let mins = ((ch.targetHour % 12) * 60 + ch.targetMinute) - (((ch.startHour ?? ch.targetHour) % 12) * 60 + (ch.startMinute ?? 0));
    if (mins <= 0) mins += 720;
    const text = ch.instruction ?? '';
    if (!text.includes(end) || text.includes(formatDuration(mins)) || new RegExp(`\\b${mins}\\s*min`).test(text)) {
      ch.instruction = `It starts at the time on the clock and ends at ${end}. How much time passes?`;
    }
  }

  // ── Synthesize MC options + correctOptionIndex for every read/match/elapsed
  // challenge (real or fallback). System owns the options — see synthesizeMCOptions. ──
  for (const ch of data.challenges as Array<{
    type: string;
    targetHour: number;
    targetMinute: number;
    startHour?: number;
    startMinute?: number;
    option0?: string;
    option1?: string;
    option2?: string;
    option3?: string;
    correctOptionIndex?: number;
  }>) {
    if (ch.type === 'read' || ch.type === 'match' || ch.type === 'elapsed' || ch.type === 'hear_time') {
      synthesizeMCOptions(ch, data.gradeBand, wholeHours);
    }
  }

  applySupportTier(data, supportTier, pinnedType);

  // Final summary log
  const typeBreakdown = (data.challenges as Array<{ type: string }>).map(c => c.type).join(', ');
  console.log(`[AnalogClock] Final: ${data.challenges.length} challenge(s) → [${typeBreakdown}]`);

  return data;
};
