import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Info, Image as ImageIcon } from 'lucide-react';
import { drawPicture } from '../../../service/lessonApi';
import { usePrimitiveEvaluation, type PrimitiveEvaluationResult } from '../../../evaluation';
import type { CompareContrastMetrics } from '../../../evaluation/types';
import { SoundManager } from '../../../utils/SoundManager';
import { LuminaReadAloud, LuminaNamedDrawing, useNamedDrawings } from '../../../ui';
import type { TeachingWorkspace } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import type { TeachingEvaluationResult } from '../../../components/live-activity/runtime/useWorkspaceRunner';
import { useWorkspaceProgressFor } from '../../../components/live-activity/runtime/useWorkspaceProgress';
import { withWorkspaceOnly } from '../../../components/live-activity/runtime/withTeachingWorkspace';
import { PipDock, PipWorkspace } from '../../../pip/WorkspacePip';
import { compareContrastBoss } from './compareContrast.boss';
import {
  compareAsk, compareMiss, compareScene, compareTraits, describeComparePick, REGION_TARGET, regionWord,
  type ComparisonRegion, type CompareTrait,
} from './compareContrastWorkspace';

export { buildComparisonItems, type ComparisonItem, type ComparisonRegion } from './compareContrastWorkspace';

/**
 * Compare & Contrast: how are two living things alike and different?
 *
 * One characteristic at a time, the child says or taps whom it belongs to: the first thing, the second, or both. Each
 * answer is judged in code from the comparison's own key (`compareContrastWorkspace.ts`), on the tutor's runtime (its
 * boss: `compareContrast.boss.ts`). A wrong pick reveals nothing; Try again and moving on are the tutor's. The big idea
 * shows once every characteristic is placed, so it cannot give an answer away.
 */

const useCompareProgress = useWorkspaceProgressFor('bio-compare-contrast');

export interface EntityAttribute {
  category: string;
  value: string;
  isShared: boolean;
}

export interface EntityInfo {
  name: string;
  imagePrompt: string;
  imageUrl?: string; // Generated or provided image URL
  attributes: EntityAttribute[];
}

export interface SharedAttribute {
  category: string;
  value: string;
}

export interface CompareContrastData {
  title: string;
  mode: 'side-by-side' | 'venn-interactive';
  entityA: EntityInfo;
  entityB: EntityInfo;
  sharedAttributes: SharedAttribute[];
  keyInsight: string; // The 'so what' — why this comparison matters
  gradeBand: 'K-2' | '3-5' | '6-8';

  // Evaluation props (optional, auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<CompareContrastMetrics>) => void;
}

interface CompareContrastProps {
  data: CompareContrastData;
  className?: string;
  runtimePlanItemId?: string;
  runtimeEvalMode?: string;
}

/** Our drawing when the library has the thing, the given picture, else one made once (PRINCIPLES.md 8). */
function useEntityPictures(a: EntityInfo, b: EntityInfo) {
  const drawings = useNamedDrawings([a.name, b.name]);
  const [made, setMade] = useState<Record<string, string>>({});
  useEffect(() => {
    if (drawings) return;
    let live = true;
    for (const e of [a, b]) {
      if (e.imageUrl || !e.imagePrompt) continue;
      drawPicture({ show: e.imagePrompt }).then(url => { if (live && url) setMade(m => ({ ...m, [e.name]: url })); }).catch(() => {});
    }
    return () => { live = false; };
  }, [drawings, a, b]);
  return { drawings, url: (e: EntityInfo) => e.imageUrl || made[e.name] };
}

const CompareContrastSurface: React.FC<CompareContrastProps> = ({ data, className = '', runtimePlanItemId }) => {
  const { entityA, entityB } = data;
  const isPreReader = data.gradeBand === 'K-2';
  const resolvedInstanceId = data.instanceId || `compare-contrast-${data.title}`;
  const items = useMemo(() => compareTraits(data), [data]);
  const pictures = useEntityPictures(entityA, entityB);

  const [chosen, setChosen] = useState<ComparisonRegion | null>(null);
  const [firstPicks, setFirstPicks] = useState<Record<string, ComparisonRegion>>({});
  const [finished, setFinished] = useState(false);
  const workspace = useRef<TeachingWorkspace | null>(null);
  const finish = useRef<(r: TeachingEvaluationResult) => void>(() => {});
  const progress = useCompareProgress({
    challenges: items, getChallengeId: t => t.id,
    instanceId: resolvedInstanceId, objectiveId: data.objectiveId, planItemId: runtimePlanItemId,
    workspace, assignment: compareContrastBoss.assignment,
    onItemOpened: () => setChosen(null),
    onFinished: r => { setFinished(true); finish.current(r); },
  });
  const item: CompareTrait | undefined = items[Math.min(progress.currentIndex, items.length - 1)];
  const solved = !!item && chosen === item.correctRegion;

  const { submitResult, hasSubmitted } = usePrimitiveEvaluation<CompareContrastMetrics>({
    primitiveType: 'bio-compare-contrast',
    instanceId: resolvedInstanceId,
    skillId: data.skillId,
    subskillId: data.subskillId,
    objectiveId: data.objectiveId,
    exhibitId: data.exhibitId,
    onSubmit: data.onEvaluationSubmit as ((result: PrimitiveEvaluationResult<CompareContrastMetrics>) => void) | undefined,
  });

  const choose = useCallback((region: ComparisonRegion) => {
    if (!item || progress.canAttempt === false || solved) return;
    SoundManager.snap();
    setChosen(region);
    setFirstPicks(p => (item.id in p ? p : { ...p, [item.id]: region }));
    progress.commitCheck(describeComparePick(item, region), region === item.correctRegion, compareMiss(item, region));
  }, [item, progress, solved]);

  finish.current = result => {
    if (hasSubmitted || !items.length || progress.recordsEvaluation === false) return;
    // The first pick on each characteristic is the child's answer; later tries are in the teaching attempts.
    const placements = items.filter(t => firstPicks[t.id]).map(t => ({
      attributeValue: t.key, placedRegion: firstPicks[t.id], correctRegion: t.correctRegion, isCorrect: firstPicks[t.id] === t.correctRegion,
    }));
    const correctPlacements = placements.filter(p => p.isCorrect).length;
    submitResult(result.passed, result.accuracy, {
      type: 'bio-compare-contrast', mode: data.mode, totalAttributes: items.length, correctPlacements,
      accuracy: result.accuracy, placements,
    }, { studentWork: { placements }, challengeResults: result.outcomes, learningResponses: result.learningResponses,
      teachingAttempts: result.teachingAttempts, assistanceProvenance: result.assistanceProvenance },
    undefined, result.diagnosisEvidence);
  };

  useLayoutEffect(() => {
    if (!item) return;
    workspace.current = { ...compareScene(item, chosen, isPreReader) };
  });

  /** A tap on "hear it": a silent request to the tutor, never a learner turn. */
  const hear = useCallback((text: string) => {
    if (!text) return;
    progress.requestHear?.(`The learner tapped to hear this. Say only this, once, warmly and slowly: "${text}"`);
  }, [progress]);

  const look = (region: ComparisonRegion) => chosen !== region ? '' : region === item?.correctRegion
    ? 'border-emerald-400 bg-emerald-500/25 scale-105' : 'border-rose-400 bg-rose-500/20';
  const open = progress.canAttempt !== false && !solved;

  const picture = (entity: EntityInfo, size: string) => pictures.drawings
    ? <LuminaNamedDrawing drawings={pictures.drawings} name={entity.name} className={size} />
    : pictures.url(entity)
      ? <img src={pictures.url(entity)} alt="" draggable={false} className={`${size} w-auto object-cover rounded-xl`} />
      : <ImageIcon className={`${size} w-auto text-slate-500`} />;

  const target = (region: ComparisonRegion, accent: string, children: React.ReactNode) => (
    <button type="button" data-pip-object={REGION_TARGET[region]} aria-label={item ? regionWord(item, region) : ''}
      onClick={() => choose(region)} disabled={!open}
      className={`flex flex-col items-center gap-3 p-4 rounded-2xl border-2 transition-all min-h-[180px] justify-center ${look(region) || accent}`}>
      {children}
    </button>
  );

  return (
    <div className={className} data-compare-surface>
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-white mb-2">{data.title}</h2>
      </div>

      {item && !finished && (
        <div>
          <PipDock />
          <PipWorkspace>
            <div className="space-y-8">
              {/* One characteristic to think about. */}
              <div className="bg-slate-800/40 backdrop-blur-sm rounded-2xl border border-white/10 p-8 flex items-center gap-4">
                <div className="flex-1">
                  <div className="text-3xl font-bold text-white leading-snug">{item.category}</div>
                  <div className="text-xl text-slate-300 mt-2 leading-relaxed">{item.value}</div>
                </div>
                <LuminaReadAloud size="lg" aria-label="Hear it again" onClick={() => hear(compareAsk(item))} />
              </div>
              {/* Three answers: the first thing, both, the second thing. A tap is checked at once. */}
              <div className="grid grid-cols-3 gap-4">
                {target("A-only", "border-blue-400/40 bg-blue-500/10 hover:bg-blue-500/20", <>
                  {picture(entityA, "h-28")}
                  <span className="text-xl font-bold text-slate-100">{entityA.name}</span>
                </>)}
                {target("shared", "border-emerald-400/40 bg-emerald-500/10 hover:bg-emerald-500/20", <>
                  <div className="flex items-center -space-x-4">{picture(entityA, "h-14")}{picture(entityB, "h-14")}</div>
                  <span className="text-xl font-bold text-emerald-200">Both</span>
                </>)}
                {target("B-only", "border-purple-400/40 bg-purple-500/10 hover:bg-purple-500/20", <>
                  {picture(entityB, "h-28")}
                  <span className="text-xl font-bold text-slate-100">{entityB.name}</span>
                </>)}
              </div>
              {/* Progress as dots, not "3 of 17". */}
              <div className="flex justify-center gap-2">
                {items.map((t, i) => (
                  <span key={t.id} className={`w-3 h-3 rounded-full ${i < progress.currentIndex ? 'bg-emerald-400' : i === progress.currentIndex ? 'bg-white' : 'bg-slate-700'}`} />
                ))}
              </div>
            </div>
          </PipWorkspace>
        </div>
      )}

      {/* The big idea, once every characteristic is placed: earlier it could tell an answer. */}
      {finished && (
        <div className="mt-6 bg-gradient-to-r from-blue-500/10 to-purple-500/10 backdrop-blur-sm rounded-xl border border-blue-400/30 p-6">
          <h4 className="text-lg font-semibold text-blue-300 mb-2 flex items-center gap-2">
            <Info className="w-5 h-5" />
            The big idea
            <LuminaReadAloud iconOnly size="sm" aria-label="Read the big idea aloud" onClick={() => hear(data.keyInsight)} />
          </h4>
          <p className="text-slate-300 leading-relaxed">{data.keyInsight}</p>
        </div>
      )}
    </div>
  );
};

/** Taught only on the shared tutor workspace (its boss: `compareContrast.boss.ts`). */
const CompareContrast = withWorkspaceOnly<CompareContrastProps>('bio-compare-contrast', CompareContrastSurface, props => props.data.title);

export default CompareContrast;
