/**
 * agent-canvas's boss on the spoken preset (2026-11-15; the tap preset before). Every canvas is operated and the
 * program's own goal check judges it on Check. A canvas whose page reported one sayable answer (`lumina.answer`,
 * `service/agent-kit/canvas/canvasSpoken.ts`) is also answered out loud: the tutor judges the words against that key,
 * and Check still counts. This file validates a lesson and plays the harness. The canvas runs in a sandboxed frame the
 * harness (jsdom) cannot run, so a shown play delivers what the author's own recorded playthrough made the page report
 * (`report`), then presses Check: the right play is the author's proof, the wrong play its wrong attempt.
 *
 * Practice (2026-11-23, `service/agent-kit/canvas/canvasPractice.ts`): a problem may carry help and simplify levers
 * (the kit's one authored lever set; each lever's item is the problem with changed params, played by the gate), and a
 * problem with `teach` is an explain item, said to a character and judged on meaning by the kit's teach key.
 */
import { hasText, spokenBoss } from '../../../../components/live-activity/boss';
import { canvasSay, canvasSpokenKey, canvasSpokenMisses, readSpoken, spokenIssues } from '../../../../service/agent-kit/canvas/canvasSpoken';
import { authoredLeverSet } from '../../../../service/agent-kit/levers';
import { teachErrors, teachMisses, teachSay, teachSpokenKey } from '../../../../service/agent-kit/teachSurface';
import { agentCanvasCard, CANVAS_MISSES, type CanvasMiss } from './agentCanvas.card';
import type { AgentCanvasData } from './AgentCanvas';
import { canvasPage, type CanvasChallenge } from './agentCanvasWorkspace';

/** Why a stored canvas cannot run, or null. */
export function canvasItemError(c: CanvasChallenge, page?: string): string | null {
  if (!c || !hasText(c.id)) return 'it has no id';
  if (!hasText(c.ask)) return 'it has no ask';
  if (!/lumina-display/.test(canvasPage(c, page))) return 'it has no canvas page';
  // An explain item is said, not built: it needs no playthrough, and its words must not give the idea away.
  if (c.teach) return teachErrors(c.teach, c.ask)[0] ?? null;
  if (!Array.isArray(c.proof) || !c.proof.length) return 'its author never played it to the goal';
  if (!Array.isArray(c.miss) || !c.miss.length) return 'its author never showed a wrong attempt staying unmet';
  if (c.spoken !== undefined) return spokenIssues(c.ask, c.spoken)[0] ?? null;
  return null;
}

/** Reject an agent-canvas lesson the workspace cannot run. */
export function validateAgentCanvasData(value: unknown): AgentCanvasData {
  const d = value as AgentCanvasData;
  if (!d || !hasText(d.title) || !Array.isArray(d.challenges) || d.challenges.length < 1 || d.challenges.length > 6)
    throw new Error('Generated canvas session has invalid lesson content.');
  if (new Set(d.challenges.map(c => c?.id)).size !== d.challenges.length) throw new Error('Canvas items need distinct ids.');
  for (const c of d.challenges) {
    const error = canvasItemError(c, d.page);
    if (error) throw new Error(`Canvas item ${c?.id}: ${error}.`);
    for (const l of c.levers ?? []) {
      const le = canvasItemError(l.item, d.page);
      if (le) throw new Error(`Canvas item ${c.id} lever ${l.id}: ${le}.`);
    }
  }
  return d;
}

const spokenOf = (c: CanvasChallenge) => (c.spoken ? readSpoken(c.spoken) : null);

/** The problem's own levers (written in its spec, played by the gate): the one lever set every agent primitive uses. */
export const agentCanvasLevers = authoredLeverSet<CanvasChallenge>({
  modeOf: () => 'canvas',
  missesOf: () => CANVAS_MISSES,
});

export const agentCanvasBoss = spokenBoss<AgentCanvasData, CanvasChallenge, CanvasMiss>({
  levers: agentCanvasLevers,
  card: agentCanvasCard,
  validate: validateAgentCanvasData,
  items: d => d.challenges,
  speech: {
    ask: c => c.ask,
    // An explain item's key is its idea, as a meaning. A canvas with no reported answer has no key: it is shown, and
    // the program's goal judges it.
    key: c => { if (c.teach) return teachSpokenKey(c.teach); const s = spokenOf(c); return s ? canvasSpokenKey(s) : null; },
    misses: c => { if (c.teach) return teachMisses(c.teach); const s = spokenOf(c); return s ? canvasSpokenMisses(s) : []; },
    say: c => { if (c.teach) return teachSay(c.teach); const s = spokenOf(c); return s ? canvasSay(s) : { correct: '', plainWrong: '' }; },
    show: (right, item) => [
      { type: 'report', goal: right, scene: right ? item.proofScene ?? item.scene : item.missScene ?? item.scene },
      { type: 'choose', label: 'Check' },
    ],
  },
  drive: {
    component: 'primitives/visual-primitives/core/agent-canvas/AgentCanvas.tsx',
    instanceId: 'agent-canvas',
    defaults: { grade: 'Grade 3', mode: 'canvas', topic: 'Area of rectangles' },
    mounted: '[data-pip-object="workspace"]',
  },
});
