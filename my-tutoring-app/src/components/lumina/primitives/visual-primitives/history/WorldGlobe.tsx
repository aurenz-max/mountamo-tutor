'use client';

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  LuminaActionButton, LuminaBadge, LuminaButton, LuminaCallout, LuminaCard, LuminaCardContent, LuminaCardDescription, LuminaCardHeader,
  LuminaCardTitle, LuminaChallengeCounter, LuminaPrompt,
} from '../../../ui';
import { usePrimitiveEvaluation, type PrimitiveEvaluationResult } from '../../../evaluation';
import type { WorldGlobeMetrics } from '../../../evaluation/types';
import type { TeachingWorkspace } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import { POSE_TASK, poseTask } from '../../../components/live-activity/runtime/contract';
import { withWorkspaceOnly } from '../../../components/live-activity/runtime/withTeachingWorkspace';
import { useWorkspaceProgressFor } from '../../../components/live-activity/runtime/useWorkspaceProgress';
import { usePhaseResults, type PhaseConfig, practiceScore } from '../../../hooks/usePhaseResults';
import PhaseSummaryPanel from '../../../components/PhaseSummaryPanel';
import { SoundManager } from '../../../utils/SoundManager';
import { useCheckWhenDone } from '../../../hooks/useCheckWhenDone';
import { leverScene } from '../../../components/live-activity/bossLevers';
import { PipDock, PipWorkspace } from '../../../pip/WorkspacePip';
import { GlobeView, WallMap, type GlobeFrame } from './globe/GlobeView';
import { degreesApart, inWords, kindWord, nameOf, placeOf, whereFacts, type GlobeScope } from './globe/atlas';
import {
  choicesOf, describeGlobeAnswer, globeFeedback, globeMatches, globeMiss, stepScope, stepTarget, threePlaces,
  type GlobeAnswer, type GlobeChallenge, type GlobeTask, type TourStop,
} from './globe/globeModel';
import { globeScene } from './worldGlobeWorkspace';
import { worldGlobeBoss } from './worldGlobe.boss';
import { GLOBE_LEVERS, LEVER, howMany, nameStart } from './worldGlobeLevers';

export type { GlobeChallenge, GlobeTask, TourStop } from './globe/globeModel';

export interface WorldGlobeData {
  title: string;
  description: string;
  /** The asks, in ladder order. Built by code from the atlas; each carries its own task (`type`). */
  challenges: GlobeChallenge[];
  /** The session's first task (a mixed or blended session runs several). */
  challengeType: GlobeTask;
  /** Places met before the first ask: the camera flies to each and shows its name and one checked fact. */
  tour?: TourStop[];
  /** Where the levers start (`config.difficulty`). */
  supportTier?: 'easy' | 'medium' | 'hard';

  // Evaluation props (auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<WorldGlobeMetrics>) => void;
}

interface WorldGlobeProps {
  data: WorldGlobeData;
  className?: string;
  runtimeEvalMode?: string;
  runtimePlanItemId?: string;
}

const PHASES: Record<GlobeTask, PhaseConfig> = {
  find_place: { label: 'Find it', icon: '🌍', accentColor: 'emerald' },
  true_size: { label: 'Which is really bigger?', icon: '⚖️', accentColor: 'amber' },
  place_piece: { label: 'Put it home', icon: '🧩', accentColor: 'cyan' },
  name_place: { label: 'Name it', icon: '🗣️', accentColor: 'purple' },
  mystery_place: { label: 'Mystery place', icon: '🔎', accentColor: 'pink' },
  fly_in: { label: 'Fly in from space', icon: '🚀', accentColor: 'blue' },
  neighbors: { label: 'Who is next door?', icon: '🤝', accentColor: 'orange' },
};
/** The two places being compared. Neither is the feedback green or red. */
const PAIR_COLORS = ['#f59e0b', '#38bdf8'] as const;

const useGlobeProgress = useWorkspaceProgressFor('world-globe');

const close = (id: string, k = 1.9): Pick<GlobeFrame, 'at' | 'r'> => { const p = placeOf(id)!; return { at: p.c, r: Math.min(80, Math.max(6, p.r * k)) }; };

/** The view a scope opens on: the whole of what is being worked on, never pointed at the answer. */
function openView(scope: GlobeScope, away?: string): Pick<GlobeFrame, 'at' | 'r'> {
  const up = placeOf(scope.parent);
  if (up) return { at: up.c, r: Math.min(80, up.r * 1.12) };
  // The whole world: a third of a turn away from the place asked for, so finding it takes a spin.
  const c = placeOf(away)?.c;
  return { at: [c ? ((c[0] + 100 + 540) % 360) - 180 : 0, 12], r: 90 };
}

function openFrame(c: GlobeChallenge, step: number): Pick<GlobeFrame, 'at' | 'r'> {
  const target = placeOf(c.targetId)!;
  switch (c.type) {
    case 'true_size': return close(c.pair![1], 1.9 * Math.max(1, placeOf(c.pair![0])!.r / placeOf(c.pair![1])!.r));
    case 'name_place': return target.kind === 'continent' ? { at: target.c, r: 80 } : close(target.id, target.r < 4 ? 5 : 3.4);
    case 'neighbors': return close(target.id, 2.8);
    default: return openView(stepScope(c, step), stepTarget(c, step));
  }
}

type Feedback = { text: string; status: 'correct' | 'incorrect' };

const WorldGlobeSurface: React.FC<WorldGlobeProps> = ({ data, className, runtimePlanItemId }) => {
  const { title, description, challenges = [], challengeType, instanceId, skillId, subskillId, objectiveId, exhibitId, onEvaluationSubmit } = data;
  const tour = data.tour ?? [];
  const workspace = useRef<TeachingWorkspace | null>(null);
  const stableInstanceId = useRef(instanceId || `world-globe-${Date.now()}`);
  const resolvedInstanceId = instanceId || stableInstanceId.current;

  const [met, setMet] = useState(0);
  const [found, setFound] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const [laid, setLaid] = useState<Record<string, [number, number]>>({});
  const [flash, setFlash] = useState<{ id: string; correct: boolean; key: string } | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [solved, setSolved] = useState(false);
  const [checks, setChecks] = useState(0);
  // In-item levers (`GLOBE_LEVERS`), keyed by the ask and the stop they were pulled on.
  const [leverState, setLeverState] = useState<{ at: string; pulled: string[] }>({ at: '', pulled: [] });

  const latestProgress = useRef<{ mergeResult: (r: { challengeId: string; correct: boolean; attempts: number; score?: number }) => void; currentAttempts: number } | null>(null);
  const progress = useGlobeProgress<GlobeChallenge>({
    challenges, getChallengeId: c => c.id, instanceId: resolvedInstanceId, objectiveId, planItemId: runtimePlanItemId,
    workspace, assignment: worldGlobeBoss.assignment,
    // Try again keeps what the learner already got right: the stops flown and the neighbors that do touch.
    onItemOpened: (index, retry) => {
      setFlash(null); setFeedback(null); setSolved(false); setLaid({});
      if (retry) { const near = placeOf(challenges[index]?.targetId)?.near ?? []; setChosen(ids => ids.filter(id => near.includes(id))); return; }
      setChecks(0); setStep(0); setChosen([]);
    },
    // A name said out loud and credited by the observer.
    onSolved: index => {
      const c = challenges[index];
      if (c?.type !== 'name_place' && c?.type !== 'true_size') return;
      celebrate(c, c.type === 'true_size' ? globeFeedback(c, { kind: 'tap', id: c.targetId }) : `Yes! It is ${inWords(c.targetId)}.`);
      latestProgress.current?.mergeResult({ challengeId: c.id, correct: true, attempts: (latestProgress.current?.currentAttempts ?? 0) + 1, score: 100 });
    },
  });
  latestProgress.current = progress;
  const { currentIndex, results, isComplete } = progress;
  const done = isComplete || !!progress.practiceSummary;
  const current = challenges[currentIndex] ?? null;
  const stop = !done && met < tour.length ? tour[met] : null;
  const blocked = progress.canAttempt === false || solved || !!stop || done;

  function celebrate(c: GlobeChallenge, text: string) {
    SoundManager.playCorrect();
    setSolved(true);
    setFeedback({ text, status: 'correct' });
    if (c.type !== 'true_size') setFlash({ id: c.targetId, correct: true, key: `f-${Date.now()}` });
    if (c.type !== 'true_size') setFound(ids => (ids.includes(c.targetId) ? ids : [...ids, c.targetId]));
    // True size is shown, not told: the first place lies on the second.
    if (c.type === 'true_size') setLaid({ [c.pair![0]]: placeOf(c.pair![1])!.c });
  }

  const phaseResults = usePhaseResults({ challenges, results, isComplete: done, getChallengeType: c => c.type, phaseConfig: PHASES,
    getScore: rs => Math.round(rs.reduce((s, r) => s + (typeof r.score === 'number' ? r.score : r.correct ? 100 : 0), 0) / Math.max(rs.length, 1)) });
  const { submitResult, hasSubmitted, submittedResult, elapsedMs } = usePrimitiveEvaluation<WorldGlobeMetrics>({
    primitiveType: 'world-globe', instanceId: resolvedInstanceId, skillId, subskillId, objectiveId, exhibitId,
    onSubmit: onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  // ── The check: every answer goes through here ─────────────────────────────
  const commit = useCallback((c: GlobeChallenge, answer: GlobeAnswer) => {
    // A right tap on the way down is a stop, not the answer: the camera flies in and the next tap is asked for.
    if (c.type === 'fly_in' && step < c.path!.length - 1 && globeMatches(c, answer, step)) {
      SoundManager.select(); setFeedback(null); setFlash(null); setStep(step + 1); return;
    }
    const correct = globeMatches(c, answer, step);
    const text = globeFeedback(c, answer, step);
    setChecks(n => n + 1);
    if (correct) celebrate(c, text);
    else {
      SoundManager.playIncorrect();
      setFeedback({ text, status: 'incorrect' });
      if (answer.kind === 'tap' && answer.id) setFlash({ id: answer.id, correct: false, key: `f-${Date.now()}` });
    }
    progress.commitCheck(describeGlobeAnswer(c, answer, step), correct, globeMiss(c, answer, step));
    if (correct) {
      const attempts = progress.currentAttempts + 1;
      progress.mergeResult({ challengeId: c.id, correct: true, attempts, score: Math.max(20, 100 - 25 * (attempts - 1)) });
    }
  }, [progress, step]);

  const onTap = useCallback((id: string | null, at: [number, number]) => {
    if (!current || blocked || current.type === 'true_size' || current.type === 'name_place') return;
    if (current.type === 'neighbors') {
      if (!id || id === current.targetId || !choicesOf(current).some(p => p.id === id)) return;
      SoundManager.select(); setFeedback(null);
      setChosen(ids => (ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]));
      return;
    }
    // A tap puts the piece down too, for a hand that cannot hold a drag.
    if (current.type === 'place_piece') { setLaid({ [current.targetId]: at }); commit(current, { kind: 'drop', at }); return; }
    commit(current, { kind: 'tap', id });
  }, [current, blocked, commit]);

  const onDrop = useCallback((id: string, at: [number, number]) => {
    if (!current || blocked) return;
    setLaid({ [id]: at });
    if (current.type === 'place_piece') commit(current, { kind: 'drop', at }); else SoundManager.select();
  }, [current, blocked, commit]);

  // neighbors: a right set checks itself after a short hold; a wrong one waits for Check (the child may still be choosing).
  // Every other ask is one tap or drop, which commits at once.
  const checkSet = useCallback(() => { if (current?.type === 'neighbors' && !blocked) commit(current, { kind: 'set', ids: chosen }); },
    [current, blocked, commit, chosen]);
  useCheckWhenDone({
    work: chosen,
    finished: current?.type === 'neighbors' && chosen.length > 0,
    right: current?.type === 'neighbors' && globeMatches(current, { kind: 'set', ids: chosen }, step),
    closed: current?.type !== 'neighbors' || blocked,
    check: checkSet,
  });

  useEffect(() => {
    if (!done || hasSubmitted || !challenges.length || !progress.recordsEvaluation) return;
    const total = challenges.length, correctCount = results.filter(r => r.correct).length;
    const attemptsCount = results.reduce((s, r) => s + r.attempts, 0);
    const accuracy = Math.round(results.reduce((s, r) => s + (typeof r.score === 'number' ? r.score : r.correct ? 100 : 0), 0) / total);
    const metrics: WorldGlobeMetrics = { type: 'world-globe', challengeType, totalChallenges: total, correctCount, attemptsCount,
      firstTryCount: results.filter(r => r.correct && r.attempts === 1).length, placesMet: tour.length, overallAccuracy: accuracy,
      averageAttemptsPerChallenge: Math.round((attemptsCount / total) * 10) / 10 };
    submitResult(correctCount === total, accuracy, metrics, { challengeResults: results });
  }, [done, hasSubmitted, challenges, challengeType, results, submitResult, progress.recordsEvaluation, tour.length]);

  // ── Levers: the set declares them; the component only draws a pulled one ──
  const leverAt = current ? `${current.id}:${step}` : '';
  const pulled = leverState.at === leverAt ? leverState.pulled : [];
  const levers = current ? GLOBE_LEVERS.declare(current, { step }, pulled) : [];
  const on = (id: string) => levers.some(l => l.id === id && l.pulled);
  const clue = !current ? null : on(LEVER.where) ? whereFacts(placeOf(current.targetId)!)[0] : on(LEVER.sound) ? nameStart(current)
    : on(LEVER.count) ? howMany(current) : null;

  // ── The picture ───────────────────────────────────────────────────────────
  const scope: GlobeScope = stop ? { kind: placeOf(stop.id)!.kind, parent: placeOf(stop.id)!.parent ?? null }
    : current ? stepScope(current, step) : challenges[challenges.length - 1]?.scope ?? { kind: 'continent', parent: null };
  const frame: GlobeFrame = useMemo(() => {
    if (stop) return { ...close(stop.id, placeOf(stop.id)!.kind === 'continent' ? 1.7 : 2.6), key: `tour-${met}` };
    if (!current || done) return { at: [0, 15], r: 90, key: 'end' };
    if (solved && current.type !== 'true_size') return { ...close(current.targetId, 2.2), key: `solved-${current.id}` };
    return { ...openFrame(current, step), key: `${current.id}-${step}` };
  }, [stop, met, current, step, solved, done]);
  const colors = useMemo(() => (current?.type === 'true_size' && !stop ? { [current.pair![0]]: PAIR_COLORS[0], [current.pair![1]]: PAIR_COLORS[1] } : undefined), [current, stop]);
  const piecesLeft = challenges.filter(c => c.type === 'place_piece').map(c => c.targetId).filter(id => !found.includes(id));
  const type = stop ? null : current?.type;
  const hidden = current && !solved && type === 'name_place' ? current.targetId : null;
  const labels = stop ? [stop.id] : type === 'true_size' ? (laid[current!.pair![0]] ? [] : current!.pair!) : type === 'neighbors' ? [current!.targetId, ...chosen]
    : [...found.filter(id => id !== hidden && id !== (current && !solved ? stepTarget(current, step) : null))];
  // Dark gaps for the pieces, with two more so the last piece still has a choice.
  const slots = type === 'place_piece' && current!.lines === 'slots' ? Array.from(new Set([...piecesLeft, ...threePlaces(current!)])).filter(id => !found.includes(id)) : [];
  const instruction = !current ? '' : current.type === 'fly_in' && step > 0
    ? `You are over ${inWords(current.path![step - 1])}. Now tap ${step === current.path!.length - 1 ? inWords(current.targetId) : `the ${kindWord(placeOf(current.path![step])!)} ${inWords(current.targetId)} is in`}.`
    : current.instruction;

  // What the tutor and the observer see, republished every render.
  useLayoutEffect(() => {
    if (!current) return;
    const scene = globeScene(current, { tour: stop ? { stop, left: tour.length - met } : null, step, chosen, named: labels, checks,
      lastFeedback: feedback?.text ?? null, wonder: solved ? current.wonder : null });
    // A tour stop is taught, and the tutor moves on as the learner's Next does (the runtime's `next_section`).
    if (stop) { workspace.current = { ...scene, teaching: true, nextSection: () => setMet(m => m + 1) }; return; }
    workspace.current = {
      ...leverScene(scene, { support: GLOBE_LEVERS.support(current, { step }), onScreen: GLOBE_LEVERS.onScreen(current, { step }, pulled) }),
      levers,
      pullLever: (id: string) => {
        const lever = levers.find(l => l.id === id);
        if (!lever) return `No lever ${id} on this ask.`;
        if (lever.pulled) return `${id} is already on screen.`;
        setLeverState({ at: leverAt, pulled: [...pulled, id] });
        if (id === LEVER.onTop) setLaid({ [current.pair![0]]: placeOf(current.pair![1])!.c });
        return true as const;
      },
    };
  });

  // Next on the tour: the tutor moves with the learner, after the publish above.
  const cued = useRef(0);
  useEffect(() => {
    if (met === cued.current) return;
    cued.current = met;
    progress.requestHear?.(stop ? `The learner tapped Next. The globe has flown to a new place. ${POSE_TASK}`
      : `The learner tapped Next. The tour is over and the first task is on screen. ${current ? poseTask({ task: worldGlobeBoss.assignment(current).task }) : ''}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [met]);

  if (!challenges.length) return <LuminaCard className={className}><LuminaCardContent className="p-6 text-slate-400">No globe to explore.</LuminaCardContent></LuminaCard>;

  const localScore = phaseResults.length ? Math.round(phaseResults.reduce((s, p) => s + p.score, 0) / phaseResults.length) : 0;

  return (
    <LuminaCard className={className}>
      <LuminaCardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <LuminaCardTitle>{title}</LuminaCardTitle>
          <div className="flex items-center gap-2">
            <LuminaBadge accent="cyan">{stop ? 'Meet the places' : PHASES[current?.type ?? challengeType].label}</LuminaBadge>
            {!stop && <LuminaChallengeCounter current={Math.min(currentIndex + 1, challenges.length)} total={challenges.length} />}
          </div>
        </div>
        {(stop || done) && <LuminaCardDescription>{description}</LuminaCardDescription>}
      </LuminaCardHeader>

      <LuminaCardContent className="space-y-4">
        {done && phaseResults.length > 0 && (
          <PhaseSummaryPanel phases={phaseResults} overallScore={practiceScore(progress.practiceSummary) ?? (submittedResult?.score ?? localScore)}
            durationMs={elapsedMs} heading="World explorer!" celebrationMessage="Every place you found is still lit on your globe. Give it a spin." className="mb-2" />
        )}
        {!done && current && !stop && <LuminaPrompt accent="cyan"><div className="text-lg">{instruction}</div></LuminaPrompt>}

        <PipDock />
        <PipWorkspace className="space-y-3">
          <GlobeView className={`${type === 'true_size' ? 'h-[min(48vh,520px)]' : 'h-[min(58vh,600px)]'} min-h-[320px] w-full`} scope={scope} frame={frame}
            tint={type === 'place_piece' || type === 'true_size' ? 0 : stop || type === 'name_place' ? 0.28 : 0.55}
            lines={type === 'place_piece' && !on(LEVER.lines) ? current!.lines : 'borders'}
            slots={slots} colors={colors}
            lit={stop ? [stop.id] : type === 'name_place' && !solved || type === 'neighbors' ? [current!.targetId] : []}
            chosen={type === 'neighbors' ? chosen : []} found={found.filter(id => id !== hidden)} labels={labels}
            rings={!stop && !solved && current && on(LEVER.three) ? threePlaces(current, step) : []}
            flash={flash} disabled={blocked}
            pieces={type === 'place_piece' && !solved ? [{ id: current!.targetId, color: '#f8fafc' }] : type === 'true_size' ? [{ id: current!.pair![0], color: PAIR_COLORS[0] }] : []}
            laid={laid} onTap={onTap} onDrop={onDrop}
            proxies={!current || stop || type === 'true_size' || type === 'name_place' ? [] : choicesOf(current, step).map(p => p.id)}>
            {stop && (
              <div className="absolute inset-x-3 bottom-3 mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-white/15 bg-slate-900/90 p-4">
                <div className="min-w-0 flex-1">
                  <div className="text-xl font-bold text-slate-50">{nameOf(stop.id)}</div>
                  <p className="text-base text-slate-200">{stop.fact}</p>
                </div>
                <LuminaButton onClick={() => { SoundManager.select(); setMet(met + 1); }}>Next</LuminaButton>
              </div>
            )}
            {type === 'mystery_place' && current?.clues && (
              <ol aria-label="Clues" className="pointer-events-none absolute left-3 top-3 max-w-[62%] space-y-2 sm:max-w-[250px]">
                {current.clues.slice(0, on(LEVER.clue) || solved ? 3 : 2).map((text, i) => (
                  <li key={i} className="flex gap-2 rounded-xl border border-white/15 bg-slate-900/85 p-2.5 text-base leading-snug text-slate-50">
                    <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-pink-400/25 text-sm font-bold text-pink-100">{i + 1}</span>{text}
                  </li>
                ))}
              </ol>
            )}
            {/* On the picture, not under it: the answer shows where the child is looking. */}
            {!done && !stop && feedback && (
              <div role="status" className={`pointer-events-none absolute inset-x-3 bottom-3 mx-auto max-w-xl rounded-2xl border-2 bg-slate-900/90 px-4 py-3
                ${feedback.status === 'correct' ? 'border-emerald-400/70' : 'border-rose-400/60'}`}>
                <p className="text-lg font-semibold text-slate-50">{feedback.text}</p>
                {solved && current?.wonder && <p className="mt-1 text-base text-slate-200">{current.wonder}</p>}
              </div>
            )}
          </GlobeView>

          {type === 'true_size' && current && (
            <div className="grid items-center gap-3 sm:grid-cols-[1fr_240px]">
              <div className="space-y-2">
                <p className="text-sm text-slate-300">Drag {inWords(current.pair![0])} onto {inWords(current.pair![1])} to compare. Then say or tap the one that is really bigger.</p>
                <div className="grid grid-cols-2 gap-3">
                  {current.pair!.map((id, i) => (
                    <button key={id} type="button" data-pip-object={`place-${id}`} disabled={blocked} onClick={() => commit(current, { kind: 'tap', id })}
                      className={`min-h-[56px] rounded-2xl border-2 bg-slate-900/70 px-4 py-3 text-lg font-bold text-slate-50 transition hover:bg-slate-800 disabled:cursor-default
                        ${solved && id === current.targetId ? 'ring-4 ring-emerald-400' : flash?.id === id && !flash.correct ? 'ring-4 ring-rose-400' : ''}`}
                      style={{ borderColor: PAIR_COLORS[i] }}>{nameOf(id)}</button>
                  ))}
                </div>
              </div>
              <figure className="space-y-1">
                <WallMap ids={current.pair!} colors={PAIR_COLORS} className="w-full rounded-xl border border-white/10" />
                <figcaption className="text-center text-xs text-slate-400">A flat wall map stretches places near the poles.</figcaption>
              </figure>
            </div>
          )}

          {type === 'neighbors' && !solved && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-300">{chosen.length ? `Chosen: ${chosen.map(nameOf).join(', ')}` : 'Tap a place to choose it. Tap again to take it back.'}</p>
              <LuminaActionButton action="check" onClick={checkSet} disabled={blocked || !chosen.length}>Check</LuminaActionButton>
            </div>
          )}

          {clue && !solved && <LuminaCallout accent="amber" icon="💡" label="Clue">{clue}</LuminaCallout>}
        </PipWorkspace>
      </LuminaCardContent>
    </LuminaCard>
  );
};

const WorldGlobe = withWorkspaceOnly<WorldGlobeProps>('world-globe', WorldGlobeSurface, props => props.data.title);

/** The globe runs only on the teaching workspace: the tutor is present, and the learner's tap, drop or spoken name is the answer. */
export default WorldGlobe;
