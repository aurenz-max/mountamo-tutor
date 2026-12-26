/**
 * agent-canvas on the shared tutor/JEV teaching workspace. The canvas is a program in a sandboxed frame; the host knows
 * only what the page reports: whether its goal is met, and plain facts of what is on screen (`lumina.scene`, which the
 * author is told never holds the answer). The scene passes those facts on; the goal the program checks stays out of it.
 */
import type { SceneOf } from '../../../../components/live-activity/bossLevers';
import { containsPhrase, keyAnswers, tokenize } from '../../../../components/live-activity/spokenKey';
import type { PlayStep } from '../../../../service/agent-kit/canvas/stage';
import { canvasSpokenKey, type CanvasSpoken } from '../../../../service/agent-kit/canvas/canvasSpoken';
import type { CanvasDifficulty } from '../../../../service/agent-kit/canvas/canvasPractice';
import type { AuthoredLever } from '../../../../service/agent-kit/levers';
import type { TeachSpec } from '../../../../service/agent-kit/teachSurface';

/** One canvas: a program the child operates, with the author's own two playthroughs as its record. */
export interface CanvasChallenge {
  id: string;
  title: string;
  /** What the child is asked. Never how, never the answer. */
  ask: string;
  /** What the program checks, in words. For QA; never shown and never sent to the tutor. */
  goal: string;
  /** The whole page, mounted with sandbox="allow-scripts". Absent when the lesson shares one page (`AgentCanvasData.page`). */
  html?: string;
  /** This problem's values for the lesson's shared page. */
  params?: Record<string, unknown>;
  /** The author's playthrough that reached the goal, and its wrong attempt that did not. */
  proof: PlayStep[];
  miss: PlayStep[];
  /** What the page reported at rest and after each playthrough. */
  scene: unknown;
  proofScene?: unknown;
  missScene?: unknown;
  /** The named misconception (`service/misconceptions`) whose wrong build `miss` plays. Never shown. */
  missId?: string;
  /** What the page reported with `lumina.answer` when its author played it: the child may say it, or show it and press
   *  Check. Absent on a canvas that is only shown. Never shown, and it reaches the tutor only as the judge's key. */
  spoken?: CanvasSpoken;
  /** The problem's difficulty, computed by code from its structure (`canvasPractice.ts`). Absent on a problem whose
   *  spec states no demand. Never shown. */
  difficulty?: CanvasDifficulty;
  /** The scene facts a person marked as the answer (`TUTOR_HIDES`), empty when it was read and holds none. Absent: `withoutAnswers` guesses. */
  tutorHides?: readonly string[];
  /** Help and simplify levers the gate played and passed: each `item` is this problem with changed params. */
  levers?: AuthoredLever<CanvasChallenge>[];
  /** An explain item: the child says the idea to a character who has it wrong, with the canvas on screen. It has no
   *  Check; the tutor judges the words against the meaning key code derives (`teachSurface.ts`). */
  teach?: TeachSpec;
}

/** Where a shared page takes its params: `displayDocument` writes this object as JSON, and the host swaps in each problem's. */
export const SHARED_PARAMS = { __LUMINA_PARAMS__: true } as const;
const SHARED_PARAMS_JSON = JSON.stringify(SHARED_PARAMS);

/** The page one challenge runs: its own, or the lesson's shared page with this problem's params written in. */
export function canvasPage(item: Pick<CanvasChallenge, 'html' | 'params'>, page?: string): string {
  if (item.html) return item.html;
  if (!page || !page.includes(SHARED_PARAMS_JSON)) return '';
  // `<` is escaped so a string value can never close the page's script tag.
  return page.split(SHARED_PARAMS_JSON).join(JSON.stringify(item.params ?? {}).replace(/</g, '\\u003c'));
}

/** What a tapped picture asks the tutor to say (`lumina.say`): that word only, once. Question-side audio, never an answer. */
export const canvasHearRequest = (word: string) => `The learner tapped a picture on the screen. Say only this word, once: "${word}".`;

/** The same for a letter's sound or name (`heardLetter`). */
export const canvasHearLetterRequest = (request: string) => `The learner tapped something on the screen to hear it. ${request}`;

/** The same for a tapped part of a machine, an animal or a plant (`partLine`). The line is said exactly as it is written. */
export const canvasHearPartRequest = (line: string) => `The learner tapped a part of the picture to hear about it. Say only this, once: "${line}"`;

export interface CanvasTry { work: string; correct: boolean }

/** The page's scene facts as one line. */
export const sceneWords = (scene: unknown): string =>
  scene == null ? 'nothing reported yet' : (typeof scene === 'string' ? scene : JSON.stringify(scene)).slice(0, 500);

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const numbersIn = (text: string): string[] => [
  ...(text.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) ?? []).map(n => String(Number(n))),
  ...(text.toLowerCase().match(/[a-z]+/g) ?? []).map(w => NUMBER_WORDS.indexOf(w)).filter(n => n >= 0).map(String),
];
/** A scene value in one comparable form: 47, "47" and " 47 " are the same, and so are "The hen is on a bed." and "the hen is on a bed". */
const plain = (v: unknown): string | null =>
  typeof v === 'number' ? String(v)
    : typeof v === 'string' && v.trim() ? (Number.isFinite(Number(v)) ? String(Number(v)) : tokenize(v).join(' ') || v.trim()) : null;
const record = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : null;

export const LEARNER_FINDS_THIS = 'the learner finds this; never say it';

/**
 * The scene the tutor may read before the problem is solved. A page can report the very number the child is asked to find
 * (apple-orchard: `objectsOnMat: 47`), and a tutor told what is on screen says it. The answer is what the author's solved
 * playthrough put on screen and the goal or the spoken key names, unless the prompt already gives it. A fact that held an
 * answer before the child touched anything keeps its name and loses its value.
 *
 * A canvas a person has read (`TUTOR_HIDES`) is not guessed at: its listed facts lose their value, and no others.
 */
export function withoutAnswers(item: CanvasChallenge, scene: unknown): unknown {
  const [start, solved, now] = [record(item.scene), record(item.proofScene), record(scene)];
  if (!now) return scene;
  const listed = item.tutorHides;
  // "none" and "no card" say there is nothing to find.
  if (listed) return Object.fromEntries(Object.entries(now).map(([k, v]) => [k, listed.includes(k) && !/^no(ne)?\b/i.test(String(v)) ? LEARNER_FINDS_THIS : v]));
  if (!start) return scene;
  const given = new Set(numbersIn(item.ask));
  const named = new Set(numbersIn(item.goal));
  const answers = new Set(Object.entries(solved ?? {})
    .filter(([k, v]) => plain(v) !== plain(start[k])).map(([, v]) => plain(v)).filter(v => v !== null && named.has(v)));
  answers.add(plain(item.spoken?.answer));
  const isAnswer = (v: unknown) => { const p = plain(v); return p !== null && p !== '0' && answers.has(p) && !given.has(p) && !containsPhrase(item.ask, p); };
  return Object.fromEntries(Object.entries(now).map(([k, v]) => [k, isAnswer(v) && isAnswer(start[k]) ? LEARNER_FINDS_THIS : v]));
}

/** The canvas's name, unless it says an answer ("Read with a: cat, pan, hat"). */
const safeTitle = (item: CanvasChallenge): { name?: string } =>
  item.spoken && !item.spoken.open && keyAnswers(canvasSpokenKey(item.spoken)).some(a => containsPhrase(item.title, a)) ? {} : { name: item.title };

/** The learner's work in words: what the canvas shows now. Never the goal. */
export const describeCanvasWork = (scene: unknown): string => `on the screen: ${sceneWords(scene)}`.slice(0, 300);

/** How many parts of the work match the solved scene, and how many do not yet. A part is an entry of a list or of a
 *  nested record that the playthrough changes (each curtain, each plate, each thing to pack); a top-level value such as
 *  a count of pulls is no part. */
function partsMet(start: unknown, solved: unknown, now: unknown, nested = false): { met: number; left: number } {
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const sum = { met: 0, left: 0 };
  const add = (p: { met: number; left: number }) => { sum.met += p.met; sum.left += p.left; };
  if (same(start, solved)) return sum;
  if (Array.isArray(solved)) {
    const [from, at] = [start, now].map(v => (Array.isArray(v) ? v as unknown[] : []));
    if (from.length === solved.length) solved.forEach((v, i) => add(partsMet(from[i], v, at[i], true)));
    else {
      const without = (list: unknown[], gone: unknown[]) => {
        const rest = [...gone];
        return list.filter(v => { const i = rest.findIndex(g => same(g, v)); if (i >= 0) rest.splice(i, 1); return i < 0; });
      };
      const wanted = without(solved, from);
      const left = without(wanted, without(at, from));
      add({ met: wanted.length - left.length, left: left.length });
    }
    return sum;
  }
  const to = record(solved);
  if (to) for (const [k, v] of Object.entries(to)) add(partsMet(record(start)?.[k], v, record(now)?.[k], nested || !!record(v)));
  else if (nested) add(same(now, solved) ? { met: 1, left: 0 } : { met: 0, left: 1 });
  return sum;
}

/** What to say to a preschooler who pauses with part of the task done: the whole task again would tell them to do the
 *  done part too ("Open both curtains!" with one open). It never says which part, or that a part is right. */
export function restOfTask(item: CanvasChallenge, scene: unknown): string | null {
  if (!record(item.scene) || !record(item.proofScene) || !record(scene)) return null;
  const { met, left } = partsMet(item.scene, item.proofScene, scene);
  if (!met || !left) return null;
  return met === 1 && left === 1 && /\bboth\b/i.test(item.ask) ? 'Now the other one!' : "There's more to do!";
}

export function canvasScene(item: CanvasChallenge, view: { scene: unknown; tries: readonly CanvasTry[]; solved: boolean; preschool?: boolean; afterAMiss?: string; missed?: boolean }): SceneOf {
  // An explain item: the tutor is the character (the kit's teach scene, `surfaceScene.ts`), and the canvas is what the
  // two of them look at. The idea travels only in the key.
  if (item.teach) {
    const t = item.teach;
    return { objects: [], facts: {
      task: `the learner explains out loud to ${t.character}; you play ${t.character}. The learner may move things on the screen to show what they mean`,
      question: item.ask,
      name: item.title,
      character: `${t.character}, who thinks: "${t.holds}"`.slice(0, 400),
      ...(t.presses.length ? { presses: t.presses.map((p, i) => `press ${i + 1}: "${p}"`).join('; ').slice(0, 500) } : {}),
      shownWork: sceneWords(view.scene ?? item.scene),
      step: view.solved ? `${t.character} gets it now` : view.tries.length ? `${t.character} is still not sure` : 'not started',
      constraints: `You are ${t.character}. Open in character with the wrong idea, in your own words. Judge each try against the key the task gives you, on meaning. A thin try gets one press, in character; never say the idea yourself before it is credited. When it is credited, say in ${t.character}'s voice that you get it now and what changed your mind.`,
    } };
  }
  // A canvas worked by the child's voice (its playthrough speaks): the canvas's own scene, which carries the decisions
  // model's reading of each turn (`spoken_voice`), is the truth about the voice (12-13: the tutor praised a soft voice
  // the canvas never heard and pointed the child at a "voice control on the screen").
  const byVoice = !!item.proof?.some(step => step.do === 'voice' || step.do === 'voiceHeard');
  const rest = view.preschool && !view.solved && !byVoice && !item.spoken ? restOfTask(item, view.scene) : null;
  return { objects: [], facts: {
    task: byVoice
      ? 'the learner plays with their own voice, and the screen moves on by itself as soon as the voice does what the question asks; there is nothing on the screen to touch for the voice. After each of their turns the lesson hears how they used their voice (soft, ordinary or loud) and the screen answers; shownWork says what it heard. Never praise or judge the voice yourself: say what happened on the screen'
      : item.spoken
      ? 'say the answer out loud, or show it on the screen by moving, tapping or holding things; the screen moves on by itself as soon as it shows the answer'
      : 'do what the question asks by moving, tapping or holding things on the screen; the screen moves on by itself the moment it is right. More than one way can be right',
    question: item.ask,
    ...safeTitle(item),
    // `shownWork`, not `now`: the observer leaves the shown path's state out when the answer was said (observeDialogue.ts).
    shownWork: sceneWords(view.solved ? view.scene ?? item.scene : withoutAnswers(item, view.scene ?? item.scene)),
    ...(rest ? { restOfTask: rest } : {}),
    // The child agent's line for this problem (`childAgent/playCard.ts`), and whether the child has missed it yet.
    ...(view.afterAMiss && !view.solved ? { afterAMiss: view.afterAMiss, ...(view.missed ? { missed: 'yes' } : {}) } : {}),
    step: view.solved ? 'it worked' : view.tries.length ? 'trying again' : 'not started',
    tries: view.tries.length ? view.tries.map((t, i) => `try ${i + 1}: ${t.work}`).join('; ').slice(0, 400) : 'none yet',
    constraints: 'The screen moves on by itself when it is right: never tell the learner to press or tap Check. If they seem finished and nothing happened, it is not right yet: say what it shows now. You may name the things on the screen and say what changed when the learner acted. How many, which one or what something says is theirs to find when the question asks it: never say it, count it for them or hint at it. Never say what to set, where to put a thing, or which values meet the goal.',
  } };
}

/** A grade band a preschool child is in (the badge text, e.g. "preschool children (ages 3-5)", or PK). */
export const isPreschoolBand = (band?: string | null): boolean => /\b(preschool|pre-?k|pk|toddler)/i.test(band ?? '');
