'use client';
import { useState, type ReactNode } from 'react';
import { LuminaAIProvider } from '@/contexts/LuminaAIContext';
import { LiveLessonRuntime } from '@/components/lumina/components/live-activity/runtime/LiveLessonRuntime';
import { LiveRuntimeContext, useRuntimeSnapshot } from '@/components/lumina/components/live-activity/runtime/LiveRuntimeContext';
import { LiveRuntimeSurface } from '@/components/lumina/components/live-activity/runtime/LiveRuntimeSurface';
import NumberLine, { type NumberLineData } from '@/components/lumina/primitives/visual-primitives/math/NumberLine';
import BaseTenBlocks, { type BaseTenBlocksData } from '@/components/lumina/primitives/visual-primitives/math/BaseTenBlocks';
import HundredsChart, { type HundredsChartData } from '@/components/lumina/primitives/visual-primitives/math/HundredsChart';
import ShapeBuilder, { type ShapeBuilderData, type ShapeBuilderChallenge } from '@/components/lumina/primitives/visual-primitives/math/ShapeBuilder';
import { buildPipTry } from '@/components/lumina/primitives/visual-primitives/math/hundredsChartWorkspace';
import { shapeAskText } from '@/components/lumina/primitives/visual-primitives/math/shapeMakeBuild';
import { stampShapeScenesAndPip } from '@/components/lumina/primitives/visual-primitives/math/shapeBuilderPip';

/**
 * Pip's tries on the four older number tools without a lesson (USER 2026-12-27): /lumina/lab/pip-tries?tool=number-line
 * (or base-ten, hundreds-chart, shape-builder). Each opens on Pip's wrong try. No tutor: Next and Try again are buttons.
 */
const TOOLS: Record<string, { mode: string; node: () => ReactNode }> = {
  'number-line': { mode: 'plot', node: () => <NumberLine runtimePlanItemId="lab" runtimeEvalMode="plot" data={{ instanceId: 'line', title: 'Number line',
    range: { min: 0, max: 20 }, gradeBand: 'K-2', numberType: 'integer', interactionMode: 'plot', supportTier: 'medium',
    challenges: [{ id: 'p0', type: 'plot_point', instruction: "Pip tried to put a point at 7. Check Pip's point and fix it so it is at 7.",
      hint: 'Count the spaces.', targetValues: [7], pipStart: 6 }] } as unknown as NumberLineData} /> },
  'base-ten': { mode: 'build_number', node: () => <BaseTenBlocks runtimePlanItemId="lab" runtimeEvalMode="build_number" data={{ instanceId: 'blocks',
    title: 'Blocks', description: 'Place value with blocks.', numberValue: 43, maxPlace: 'hundreds', gradeBand: '2-3',
    challenges: [{ type: 'build_number', targetNumber: 43, instruction: 'Build the number 43 with blocks.', hint: 'Look at each column.', pipTry: 'swapped' }] } as unknown as BaseTenBlocksData} /> },
  'hundreds-chart': { mode: 'highlight_sequence', node: () => {
    const c = { skipValue: 2, startNumber: 2, correctAnswer: '', options: [] as string[], hint: 'Look again.', id: 'p1', type: 'highlight_sequence',
      instruction: 'Tap the count by 2s.', givenCells: [] as number[], correctCells: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30] } as any;
    const data = { instanceId: 'chart', title: 'Skip counting', gridMax: 30, gradeBand: '1', challenges: [{ ...c, pipCells: buildPipTry(c, 'row_end')!, pipSlip: 'row_end' }] };
    return <HundredsChart runtimePlanItemId="lab" runtimeEvalMode="highlight_sequence" data={data as unknown as HundredsChartData} />;
  } },
  'shape-builder': { mode: 'make_shape', node: () => {
    const make = (id: string, ask: Parameters<typeof shapeAskText>[0]): ShapeBuilderChallenge => ({ id, type: 'make_shape', instruction: shapeAskText(ask, 'K-2'),
      hint: 'Count your sides.', narration: '', targetProperties: { sides: ask.sides, rightAngles: ask.rightAngles } } as ShapeBuilderChallenge);
    const all = [make('one', { sides: 6 }), make('two', { sides: 5 }), make('p', { sides: 4, rightAngles: 4 })];
    stampShapeScenesAndPip(all, 'K-2', 10);
    return <ShapeBuilder runtimePlanItemId="lab" runtimeEvalMode="make_shape" data={{ instanceId: 'shapes', title: 'Shapes', mode: 'build', gradeBand: 'K-2',
      challenges: [all[2]], grid: { type: 'dot', size: { rows: 10, columns: 10 }, showCoordinates: false },
      tools: { ruler: true, protractor: true, symmetryLine: false, parallelMarker: true }, preloadedShapes: [], classificationCategories: [] } as unknown as ShapeBuilderData} />;
  } },
};

export default function PipTriesLab() {
  const tool = (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('tool') : null) ?? 'number-line';
  const [runtime] = useState(() => new LiveLessonRuntime('pip-lab', { maxSupportLevel: 3, allowAnswerExposure: true, allowSupportArtifacts: true }));
  const pick = TOOLS[tool] ?? TOOLS['number-line'];
  return <div className="py-8"><LuminaAIProvider><LiveRuntimeContext.Provider value={runtime}>
    <LiveRuntimeSurface runtime={runtime}>{pick.node()}</LiveRuntimeSurface>
    <TutorButtons runtime={runtime} />
  </LiveRuntimeContext.Provider></LuminaAIProvider></div>;
}

function TutorButtons({ runtime }: { runtime: LiveLessonRuntime }) {
  const state = useRuntimeSnapshot(runtime);
  const op = (a: (typeof state.affordances)[number]) => (a.action as { operation?: string }).operation ?? a.action.type;
  const moves = state.affordances.filter(a => ['advance', 'retry'].includes(op(a)));
  return <div className="mx-auto mt-4 max-w-3xl space-y-3 text-slate-200">
    <p data-lab="ask" className="text-lg">Tutor says: {state.task?.task}</p>
    <p data-lab="result" className="text-sm text-slate-400">Checked: {state.task?.evidence.correctness ?? 'not yet'}</p>
    <div className="flex gap-3">{moves.map(a => <button key={JSON.stringify(a.action)} className="rounded border border-white/20 px-3 py-2"
      onClick={() => runtime.dispatch({ sessionEpoch: state.sessionEpoch, commandId: crypto.randomUUID(), instanceId: state.instanceId,
        itemId: state.task?.itemId, expectedRevision: state.revision, action: a.action })}>{op(a) === 'advance' ? 'Next' : 'Try again'}</button>)}</div>
  </div>;
}
