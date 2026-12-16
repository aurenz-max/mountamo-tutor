/**
 * Agent Canvas's generator. A lesson is served a canvas from the checked library (`library/`, written only by
 * `scripts/canvas-check.mjs --promote`): no author run, no browser, one small model call that says which library canvas,
 * if any, teaches this objective. Code then builds the lesson from that canvas's program and problems.
 *
 * Authoring a new canvas (`agent-kit/canvas/canvasAuthor.ts`) takes minutes and needs Chromium, so it is not on the
 * lesson path. It runs in the tester and the scripts, and here only when LUMINA_CANVAS_LIVE=1 and nothing in the library
 * fits. The path from an authored canvas to the library is `/canvas-primitive`.
 */
import { Type, type Schema } from '@google/genai';
import { ai } from '../../geminiClient';
import type { GenerationContext } from '../../generation/generationContext';
import type { AgentCanvasData } from '../../../primitives/visual-primitives/core/agent-canvas/AgentCanvas';
import { canvasLesson, isCanvasSet, pickProblems, pickSet, type CanvasProblem, type CanvasSet } from './canvasLesson';
import type { CanvasBand } from '../../agent-kit/canvas/canvasPractice';
import { CANVAS_LIBRARY, type CanvasLibraryEntry } from './library';
import { canvasLine, findCanvas, gradesFor, isPreschoolCanvas } from './canvasCandidates';
import { isPreschoolBand } from '../../../primitives/visual-primitives/core/agent-canvas/agentCanvasWorkspace';

/** A lesson shows at most this many problems of one canvas, in the spec's order (its progression). A canvas with more
 *  shows the run nearest the asked difficulty band, when its problems carry a computed difficulty. */
const MAX_PROBLEMS = 5;
/** The most items a canvas lesson holds (`validateAgentCanvasData`). */
const MAX_ITEMS = 6;

/** The most ids a response enum holds. Past this the id is free text and code checks it against the pool. */
const MAX_ENUM = 60;

interface LibraryCanvas { id: string; title: string; source: string; problems: CanvasProblem[] }

const gradeWords = (g?: string) => (!g ? 'elementary' : g.toUpperCase() === 'PK' ? 'preschool' : g.toUpperCase() === 'K' ? 'Kindergarten' : /^\d+$/.test(g) ? `grade ${g}` : g);

/** The library canvas that teaches this objective, or null. The model reads the objective; code only offers what exists. */
export async function pickCanvas(ask: { topic: string; grade: string; objective: string }, all: readonly CanvasLibraryEntry[] = CANVAS_LIBRARY): Promise<CanvasLibraryEntry | null> {
  // Code filters by grade, as the manifest path does (canvasCandidates.ts). An enum of the whole library (137 ids on
  // 11-28) is refused by the API as a schema with too much branching, so every unplaced serve failed.
  const at = gradesFor(ask.grade, ask.grade);
  const library = at ? all.filter(c => c.grades.some(g => at.includes(g.toUpperCase()))) : all;
  if (!library.length) return null;
  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      canvas: { type: Type.STRING, ...(library.length <= MAX_ENUM ? { enum: [...library.map(c => c.id), 'none'] } : {}), description: 'The id of the canvas that teaches this objective, or none.' },
      why: { type: Type.STRING, description: 'One sentence.' },
    },
    required: ['canvas', 'why'],
  };
  const prompt = `A lesson needs an interactive canvas for one objective. Choose the canvas whose activity IS this objective: operating it must practise the same skill, at this grade. If none does, answer none. A canvas on a neighbouring topic is none.

Lesson topic: ${ask.topic}
Grade: ${ask.grade}
Objective: ${ask.objective || '(none given: use the topic)'}

Canvases:
${library.map(canvasLine).join('\n')}`;
  const response = await ai.models.generateContent({ model: 'gemini-flash-lite-latest', contents: prompt, config: { responseMimeType: 'application/json', responseSchema: schema } });
  const picked = JSON.parse(response.text ?? '{}') as { canvas?: string; why?: string };
  console.log(`[AgentCanvas] library pick for "${ask.topic}": ${picked.canvas} (${picked.why ?? ''})`);
  return library.find(c => c.id === picked.canvas) ?? null;
}

/** A library (or pilot) canvas as a lesson: its program, and its problems in order. */
export async function libraryLesson(entry: CanvasLibraryEntry, grade?: string, opts: { pilot?: boolean; studentId?: string; difficulty?: CanvasBand; set?: CanvasSet; maxProblems?: number } = {}): Promise<AgentCanvasData> {
  const c = await entry.load() as LibraryCanvas;
  // An explain item is said, not built: it follows the built problems and does not take one of their places.
  const most = opts.maxProblems ?? MAX_PROBLEMS;
  const plain = c.problems.filter(p => !p.teach);
  // A play day asks for a canvas's easy, normal or stretch run by how the child did last time (`playSets.ts`).
  const built = opts.set ? pickSet(plain, most, opts.set) : pickProblems(plain, most, opts.difficulty);
  const problems = [...built, ...c.problems.filter(p => p.teach).slice(0, (opts.maxProblems ?? MAX_ITEMS) - built.length)];
  const lesson = canvasLesson({ title: c.title, ask: problems[0].ask ?? '', goal: problems[0].goal ?? '', html: '', source: c.source, params: problems[0].params,
    proof: problems[0].proof, scene: null, problems, agentDebug: { library: c.id, ...(opts.pilot ? { pilot: true } : {}) } as never }, { grade });
  // A preschool canvas checks itself when the child meets its goal: no Check to find and press (USER 2026-12-13).
  const autoCheck = isPreschoolCanvas(entry) || isPreschoolBand(grade);
  return { ...lesson, canvasId: c.id, ...(autoCheck ? { autoCheck: true } : {}), ...(opts.set && built.length < plain.length ? { set: opts.set } : {}), ...(opts.pilot ? { pilot: { studentId: opts.studentId ?? null } } : {}) };
}

export async function generateAgentCanvas(gctx: GenerationContext): Promise<AgentCanvasData> {
  const grade = gradeWords(gctx.grade ?? gctx.gradeContext);
  const objective = [gctx.objective?.text, gctx.intent].filter(Boolean).join('. ');
  // The manifest picked a canvas by its own catalog entry (`canvas:<id>`, see canvasCandidates.ts): serve that one.
  // config.difficulty (a lesson's or Pulse's band): which run of problems a long canvas shows.
  const asked = String(gctx.supportTier ?? gctx.raw.difficulty ?? '').toLowerCase();
  const difficulty = asked === 'easy' || asked === 'medium' || asked === 'hard' ? asked : undefined;
  const placed = typeof gctx.raw.canvasId === 'string' ? findCanvas(gctx.raw.canvasId) : null;
  // The child sees this grade as a badge: without a curriculum grade, only the band's name, not its writing advice.
  const set = isCanvasSet(gctx.raw.set) ? gctx.raw.set : undefined;
  if (placed) return libraryLesson(placed.entry, gradeWords(gctx.grade ?? gctx.gradeContext?.split(' - ')[0]), { pilot: placed.pilot, ...(difficulty ? { difficulty } : {}), ...(set ? { set } : {}), ...(typeof gctx.raw.maxProblems === 'number' ? { maxProblems: gctx.raw.maxProblems } : {}), ...(typeof gctx.raw.pilotStudentId === 'string' ? { studentId: gctx.raw.pilotStudentId } : {}) });
  const entry = await pickCanvas({ topic: gctx.topic, grade, objective });
  if (entry) return libraryLesson(entry, grade, difficulty ? { difficulty } : {});
  if (process.env.LUMINA_CANVAS_LIVE === '1') {
    const { authorCanvas } = await import('../../agent-kit/canvas/canvasAuthor');
    const c = await authorCanvas({ topic: gctx.topic, grade, ...(objective ? { objective } : {}) });
    console.log(`[AgentCanvas] authored live "${c.title}": ${c.proof.length} proof steps, ${c.miss.length} miss steps`);
    return canvasLesson(c, { grade });
  }
  throw new Error(`No checked canvas in the library teaches "${objective || gctx.topic}". Author one and promote it (/canvas-primitive), or set LUMINA_CANVAS_LIVE=1 to author live.`);
}
