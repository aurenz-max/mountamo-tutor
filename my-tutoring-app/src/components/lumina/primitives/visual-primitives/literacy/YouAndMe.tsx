'use client';

/**
 * You & Me — two partners, one action. The child plays the speaking partner and tells the
 * other what happened, choosing I or you (and myself or yourself on independent actions)
 * from that role. Wired to the live tutor by its boss (`youAndMe.card.ts` + `youAndMe.boss.ts`,
 * the spoken preset): it runs only on the shared tutor/JEV teaching workspace. The tutor
 * judges each spoken sentence against the key and the runtime owns progression. An unbound
 * mount shows the shared "needs the tutor" card.
 */
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { LuminaBadge, LuminaButton, LuminaCard, LuminaCardContent, LuminaCardHeader,
  LuminaCardTitle, LuminaChallengeCounter, LuminaPanel, LuminaPrompt,
  LuminaDrawn,
} from '../../../ui';
import { drawnSet } from '../../../things/things';
import { usePrimitiveEvaluation, type PrimitiveEvaluationResult } from '../../../evaluation';
import type { YouAndMeMetrics } from '../../../evaluation/types';
import { phaseResultsFromSummary, practiceScore } from '../../../hooks/usePhaseResults';
import PhaseSummaryPanel from '../../../components/PhaseSummaryPanel';
import type { TeachingWorkspace } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import { withWorkspaceOnly } from '../../../components/live-activity/runtime/withTeachingWorkspace';
import { useWorkspaceRunner, type TeachingEvaluationResult }
  from '../../../components/live-activity/runtime/useWorkspaceRunner';
import { leverScene } from '../../../components/live-activity/bossLevers';
import { PipDock, PipWorkspace } from '../../../pip/WorkspacePip';
import type { SupportTier } from '../../../service/generation/generationContext';
import { supportFor, type YouAndMeSupportScaffold } from './youAndMeSupport';
import { hearSceneRequest, sceneStatement, taskPrompt, youAndMeScene } from './youAndMeDomain';
import { aidsOnScreen, YOU_AND_ME_LEVERS } from './youAndMeLevers';
import { youAndMeBoss } from './youAndMe.boss';

export type YouAndMeMode = 'describe_action' | 'describe_independent_action';

export interface YouAndMeChallenge {
  id: string;
  /** Both turns in a pair retain this scene, actor and object. */
  sceneId: string;
  type: YouAndMeMode;
  participants: [{ name: string; emoji: string }, { name: string; emoji: string }];
  actor: 0 | 1;
  speaker: 0 | 1;
  object: string;
  objectEmoji: string;
  /** Past-tense action without a subject: "packed the bag". */
  action: string;
  supportTier?: SupportTier;
  support?: YouAndMeSupportScaffold;
}

export interface YouAndMeData {
  title: string;
  description: string;
  gradeLevel: string;
  challengeType: YouAndMeMode | 'mixed';
  challenges: YouAndMeChallenge[];
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<YouAndMeMetrics>) => void;
}

interface YouAndMeProps {
  data: YouAndMeData;
  className?: string;
  runtimePlanItemId?: string;
  /** The RESOLVED plan mode, kept exactly as mounted. */
  runtimeEvalMode?: string;
}

/** A new payload remounts the session so an old verdict cannot score regenerated scenes. */
function YouAndMeSurface(props: YouAndMeProps) {
  return <YouAndMeSession key={JSON.stringify([props.data.instanceId, props.data.challenges])} {...props} />;
}

function YouAndMeSession({ data, className, runtimePlanItemId }: YouAndMeProps) {
  const instanceId = useRef(data.instanceId ?? `you-and-me-${crypto.randomUUID()}`).current;
  const workspace = useRef<TeachingWorkspace | null>(null);
  const [correctedId, setCorrectedId] = useState<string | null>(null);
  // In-item levers (`youAndMeLevers.ts`), keyed by the item they were pulled on.
  const [leverState, setLeverState] = useState<{ item: string; pulled: string[] }>({ item: '', pulled: [] });
  const items = data.challenges;
  const evaluation = usePrimitiveEvaluation<YouAndMeMetrics>({
    primitiveType: 'you-and-me', instanceId, skillId: data.skillId,
    subskillId: data.subskillId, objectiveId: data.objectiveId, exhibitId: data.exhibitId,
    onSubmit: data.onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  const finish = (summary: TeachingEvaluationResult) => {
    const modes = Array.from(new Set(items.map(item => item.type)));
    const metrics: YouAndMeMetrics = {
      type: 'you-and-me', challengeType: modes.length === 1 ? modes[0] : 'mixed', totalChallenges: items.length,
      correctCount: summary.solvedCount, attemptsCount: summary.attemptsCount,
      firstTryCount: summary.firstTryCount, hintsViewed: 0,
      overallAccuracy: summary.accuracy, averageAttemptsPerChallenge: summary.attemptsCount / items.length,
      modeResults: modes.map(mode => {
        const ids = new Set(items.filter(item => item.type === mode).map(item => item.id));
        const outcomes = summary.outcomes.filter(outcome => ids.has(outcome.id));
        return { mode, total: ids.size, correct: outcomes.filter(outcome => outcome.solved).length,
          accuracy: outcomes.reduce((sum, outcome) => sum + outcome.score, 0) / ids.size };
      }),
    };
    evaluation.submitResult(summary.passed, summary.accuracy, metrics,
      { outcomes: summary.outcomes, learningResponses: summary.learningResponses,
        perspectives: items.map(({ id, sceneId, type, actor, speaker }) => ({ id, sceneId, type, actor, speaker })),
        ...(summary.teachingAttempts ? { teachingAttempts: summary.teachingAttempts, assistanceProvenance: summary.assistanceProvenance } : {}) },
      undefined, summary.diagnosisEvidence);
  };

  const run = useWorkspaceRunner<YouAndMeChallenge>({
    primitiveId: 'you-and-me',
    assignment: youAndMeBoss.assignment,
    items,
    workspace,
    objectiveId: data.objectiveId,
    planItemId: runtimePlanItemId,
    // The SESSION's mode, from the mount: a mount's identity must not change while the workspace owns it.
    instanceId,
    onFinished: finish,
    onItemOpened: () => setCorrectedId(null),
    // After a checked miss the roles are restated on screen.
    onCorrectionRetry: item => setCorrectedId(item.id),
  });
  const item = run.currentItem;
  const showSummary = evaluation.hasSubmitted || !!run.practiceSummary;
  const pulledLevers = leverState.item === item?.id ? leverState.pulled : [];

  // What the tutor and the observer are shown, republished every render.
  // W1 offers no demonstration targets and no presentation.
  useLayoutEffect(() => {
    if (!item) return;
    const levers = YOU_AND_ME_LEVERS.declare(item, undefined, pulledLevers);
    workspace.current = {
      ...leverScene(youAndMeScene(item), {
        support: YOU_AND_ME_LEVERS.support(item, undefined),
        onScreen: YOU_AND_ME_LEVERS.onScreen(item, undefined, pulledLevers) }),
      levers,
      // A synchronous commit (the workspace runs it inside flushSync): the screen changes before this returns.
      pullLever: id => {
        const lever = levers.find(l => l.id === id);
        if (!lever) return `No lever ${id} on this item.`;
        if (lever.pulled) return `${id} is already pulled.`;
        setLeverState({ item: item.id, pulled: [...pulledLevers, id] });
        return true;
      },
    };
  });

  const phases = useMemo(() => phaseResultsFromSummary(items, run.practiceSummary, ch => ({
    label: `${ch.participants[ch.speaker].name} speaking`, icon: ch.objectEmoji,
  })), [items, run.practiceSummary]);

  if (!item) return <LuminaCard><LuminaCardContent>No scenes available. Generate a new activity.</LuminaCardContent></LuminaCard>;
  if (showSummary) return <PhaseSummaryPanel phases={phases}
    overallScore={practiceScore(run.practiceSummary) ?? (evaluation.submittedResult?.score ?? run.teachingResult?.accuracy)} heading="You & Me"
    celebrationMessage="Both partners had a turn." />;

  const speaker = item.participants[item.speaker];
  const actor = item.participants[item.actor];
  const support = supportFor(item);
  const aids = aidsOnScreen(item, pulledLevers);
  const sceneArt = drawnSet([...item.participants.map(p => p.emoji), item.objectEmoji]);
  const swapped = run.currentIndex > 0 && items[run.currentIndex - 1]?.sceneId === item.sceneId;
  return <LuminaCard className={className}>
    <LuminaCardHeader>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LuminaCardTitle>{data.title}</LuminaCardTitle>
        <LuminaChallengeCounter current={run.currentIndex + 1} total={items.length} />
      </div>
      <p className="text-sm text-slate-400">{data.description}</p>
    </LuminaCardHeader>
    <LuminaCardContent className="space-y-6">
      <div className="flex justify-center"><LuminaBadge accent="pink">
        {swapped ? 'Trade roles · same action, new speaker' : 'Meet the partners'}
      </LuminaBadge></div>
      {/* Pip outlines the scene as a whole: the speaker highlight and actor marker are aids the tiers withdraw. */}
      <PipDock />
      <PipWorkspace>
      <div data-pip-object="scene" className="relative grid grid-cols-2 gap-4 rounded-3xl bg-gradient-to-br from-rose-950/20 to-teal-950/25 p-4 sm:p-8">
        {item.participants.map((person, index) => <div key={person.name}
          className={`relative flex min-h-52 flex-col items-center justify-center gap-3 rounded-3xl border-2 p-4 transition-all duration-500 ${aids.speaker && index === item.speaker ?'border-pink-300 bg-pink-300/10 shadow-lg shadow-pink-300/10' : 'border-slate-600/40 bg-slate-800/20'}`}>
          <span className="text-6xl sm:text-7xl" role="img" aria-label={person.name}><LuminaDrawn set={sceneArt} emoji={person.emoji} grow={1.25} /></span>
          <span className="text-lg font-semibold text-slate-100">{person.name}</span>
          <span className="text-sm text-slate-300">{index === item.speaker ? 'Speaking now' : 'Listening partner'}</span>
          {aids.actor && index === item.actor && <span data-lever="actor-marker" className="flex items-center gap-2 text-sm text-slate-200">
            <span className="text-3xl" role="img" aria-label={item.object}><LuminaDrawn set={sceneArt} emoji={item.objectEmoji} grow={1.25} /></span> Did the action
          </span>}
        </div>)}
        <div className="col-span-2 text-center text-lg text-slate-100">{sceneStatement(item)}</div>
      </div>
      </PipWorkspace>
      <LuminaPrompt>{taskPrompt(item)}</LuminaPrompt>
      {support.preparation && <LuminaPanel><p className="text-center text-slate-200">{support.preparation}</p></LuminaPanel>}
      {correctedId === item.id && <LuminaPanel>
        <p className="text-center text-slate-200">{speaker.name} is speaking. {actor.name} did the action.</p>
      </LuminaPanel>}
      <div className="text-center"><LuminaButton tone="ghost"
        onClick={() => run.requestHear(hearSceneRequest(item))}>
        Hear the scene again
      </LuminaButton></div>
    </LuminaCardContent>
  </LuminaCard>;
}

// The teaching workspace is the only path: an unbound mount shows the "needs the tutor" card.
const YouAndMe = withWorkspaceOnly<YouAndMeProps>('you-and-me', YouAndMeSurface, props => props.data.title);

export default YouAndMe;
