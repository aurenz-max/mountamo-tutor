/**
 * Agent Canvas's generator. A lesson is served a canvas from the checked library (`library/`, written only by
 * `scripts/canvas-check.mjs`, voted or not): no author run, no browser; when the lesson named no canvas, the lesson's canvas finder says which one,
 * if any, teaches this objective. Code then builds the lesson from that canvas's program and problems.
 *
 * Authoring a new canvas (`agent-kit/canvas/canvasAuthor.ts`) takes minutes and needs Chromium, so it is not on the
 * lesson path. It runs in the tester and the scripts, and here only when LUMINA_CANVAS_LIVE=1 and nothing in the library
 * fits. The path from an authored canvas to the library is `/canvas-primitive`.
 */
import type { GenerationContext } from '../../generation/generationContext';
import type { AgentCanvasData } from '../../../primitives/visual-primitives/core/agent-canvas/AgentCanvas';
import { canvasLesson, isCanvasSet, pickProblems, pickSet, type CanvasProblem, type CanvasSet } from './canvasLesson';
import type { CanvasBand } from '../../agent-kit/canvas/canvasPractice';
import type { CanvasLibraryEntry } from './library';
import { findCanvas, practiceCandidates } from './canvasCandidates';
import { oneLetterEach } from './letterAsk';

/** A lesson shows at most this many problems of one canvas, in the spec's order (its progression). A canvas with more
 *  shows the run nearest the asked difficulty band, when its problems carry a computed difficulty. */
const MAX_PROBLEMS = 5;
/** The most items a canvas lesson holds (`validateAgentCanvasData`). */
const MAX_ITEMS = 6;

interface LibraryCanvas { id: string; title: string; source: string; problems: CanvasProblem[] }

const gradeWords = (g?: string) => (!g ? 'elementary' : g.toUpperCase() === 'PK' ? 'preschool' : g.toUpperCase() === 'K' ? 'Kindergarten' : /^\d+$/.test(g) ? `grade ${g}` : g);

/**
 * The checked canvas that teaches this objective, or null, when the lesson placed the generic host with no canvas named.
 * The same finder a lesson's plan uses (`practiceCandidates`): its pool, its grades, its idea of fitting.
 */
export async function pickCanvas(ask: { topic: string; grade: string; objective: string }): Promise<{ entry: CanvasLibraryEntry; pilot: boolean } | null> {
  const { canvases } = await practiceCandidates({ topic: ask.topic, gradeLevel: ask.grade, objectives: [{ id: 'objective', text: ask.objective || ask.topic, grade: ask.grade }] });
  const first = canvases.find(c => c.objectiveIds.includes('objective')) ?? null;
  console.log(`[AgentCanvas] pick for "${ask.topic}": ${first?.entry.id ?? 'none'}`);
  return first ? { entry: first.entry, pilot: first.pilot } : null;
}

/** A library (or pilot) canvas as a lesson: its program, and its problems in order. */
export async function libraryLesson(entry: CanvasLibraryEntry, grade?: string, opts: { pilot?: boolean; studentId?: string; difficulty?: CanvasBand; set?: CanvasSet; maxProblems?: number } = {}): Promise<AgentCanvasData> {
  const c = await entry.load() as LibraryCanvas;
  // An explain item is said, not built: it follows the built problems and does not take one of their places.
  const plain = c.problems.filter(p => !p.teach);
  // A shorter run leaves problems out. On a letter canvas each problem is its own letter, so the child gets them all.
  const most = oneLetterEach(plain) ? MAX_PROBLEMS : opts.maxProblems ?? MAX_PROBLEMS;
  // A play day asks for a canvas's easy, normal or stretch run by how the child did last time (`playSets.ts`).
  const built = opts.set ? pickSet(plain, most, opts.set) : pickProblems(plain, most, opts.difficulty);
  const problems = [...built, ...c.problems.filter(p => p.teach).slice(0, (opts.maxProblems ?? MAX_ITEMS) - built.length)];
  const lesson = canvasLesson({ title: c.title, ask: problems[0].ask ?? '', goal: problems[0].goal ?? '', html: '', source: c.source, params: problems[0].params,
    proof: problems[0].proof, scene: null, problems, agentDebug: { library: c.id, ...(opts.pilot ? { pilot: true } : {}) } as never }, { grade, id: c.id });
  // Every canvas checks itself when the child meets its goal (`AgentCanvasData.autoCheck`, on unless set false).
  return { ...lesson, canvasId: c.id, ...(opts.set && built.length < plain.length ? { set: opts.set } : {}), ...(opts.pilot ? { pilot: { studentId: opts.studentId ?? null } } : {}) };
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
  const picked = await pickCanvas({ topic: gctx.topic, grade, objective });
  if (picked) return libraryLesson(picked.entry, grade, { pilot: picked.pilot, ...(difficulty ? { difficulty } : {}) });
  if (process.env.LUMINA_CANVAS_LIVE === '1') {
    const { authorCanvas } = await import('../../agent-kit/canvas/canvasAuthor');
    const c = await authorCanvas({ topic: gctx.topic, grade, ...(objective ? { objective } : {}) });
    console.log(`[AgentCanvas] authored live "${c.title}": ${c.proof.length} proof steps, ${c.miss.length} miss steps`);
    return canvasLesson(c, { grade });
  }
  throw new Error(`No checked canvas in the library teaches "${objective || gctx.topic}". Author one and promote it (/canvas-primitive), or set LUMINA_CANVAS_LIVE=1 to author live.`);
}
