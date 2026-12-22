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
import { TUTOR_HIDES } from './canvasTutorFacts';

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
export const canvasHearRequest = (word: string) => `The learner tapped a picture on the canvas. Say only this word, once: "${word}".`;

/** The same for a letter's sound or name (`heardLetter`). */
export const canvasHearLetterRequest = (request: string) => `The learner tapped something on the canvas to hear it. ${request}`;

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
export function withoutAnswers(item: CanvasChallenge, scene: unknown, canvasId?: string): unknown {
  const [start, solved, now] = [record(item.scene), record(item.proofScene), record(scene)];
  if (!now) return scene;
  const listed = canvasId && Object.hasOwn(TUTOR_HIDES, canvasId) ? TUTOR_HIDES[canvasId] : null;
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
const safeTitle = (item: CanvasChallenge): { canvas?: string } =>
  item.spoken && !item.spoken.open && keyAnswers(canvasSpokenKey(item.spoken)).some(a => containsPhrase(item.title, a)) ? {} : { canvas: item.title };

/** The learner's work in words: what the canvas shows now. Never the goal. */
export const describeCanvasWork = (scene: unknown): string => `the canvas now: ${sceneWords(scene)}`.slice(0, 300);

export function canvasScene(item: CanvasChallenge, view: { scene: unknown; tries: readonly CanvasTry[]; solved: boolean; canvasId?: string }): SceneOf {
  // An explain item: the tutor is the character (the kit's teach scene, `surfaceScene.ts`), and the canvas is what the
  // two of them look at. The idea travels only in the key.
  if (item.teach) {
    const t = item.teach;
    return { objects: [], facts: {
      task: `the learner explains out loud to ${t.character}; you play ${t.character}. The learner may move things on the canvas to show what they mean`,
      prompt: item.ask,
      canvas: item.title,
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
  return { objects: [], facts: {
    task: byVoice
      ? 'the learner works this canvas with their own voice, and the canvas checks itself as soon as it does what the prompt asks; there is nothing on the screen to touch for the voice. After each of their turns the lesson hears how they used their voice (soft, ordinary or loud) and the canvas answers; shownWork says what it heard. Never praise or judge the voice yourself: say what the canvas did'
      : item.spoken
      ? 'answer the prompt out loud, or show the answer on the canvas (drag, place, set, run); the canvas checks itself as soon as it shows the answer'
      : 'operate the canvas (drag, place, set, run) until it does what the prompt asks; the canvas checks itself the moment it does, so there is nothing to press. More than one finished canvas can be right',
    prompt: item.ask,
    ...safeTitle(item),
    // `shownWork`, not `now`: the observer leaves the shown path's state out when the answer was said (observeDialogue.ts).
    shownWork: sceneWords(view.solved ? view.scene ?? item.scene : withoutAnswers(item, view.scene ?? item.scene, view.canvasId)),
    step: view.solved ? 'it worked' : view.tries.length ? 'trying again' : 'not started',
    tries: view.tries.length ? view.tries.map((t, i) => `try ${i + 1}: ${t.work}`).join('; ').slice(0, 400) : 'none yet',
    constraints: 'The canvas judges itself: it moves on by itself when it is right, so never tell the learner to press or tap Check. If the learner seems finished and nothing happened, it is not right yet: ask what they see. You may name the things on the canvas and say what changed when the learner acted. When the prompt asks how many, which one, or what something says, that is the learner\'s to find: never say it, count it for them or hint at it, even if you can work it out. Never say what to set, where to put a thing, or which values meet the goal.',
  } };
}

/** A grade band a preschool child is in (the badge text, e.g. "preschool children (ages 3-5)", or PK). */
export const isPreschoolBand = (band?: string | null): boolean => /\b(preschool|pre-?k|pk|toddler)/i.test(band ?? '');
