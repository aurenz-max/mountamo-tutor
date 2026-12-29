'use client';

/**
 * MediaPlayer: a story told as short films, with one question after each part (contract: docs/contracts/media-player.md).
 *
 * On the shared tutor runtime (its boss: `mediaPlayer.boss.ts`). Each part is one item:
 * - first it is TOLD: the film plays (Lumina's own moving drawings, `things/film.ts`) while Pip tells the part. Telling it is the
 *   runtime's (`teachLine`), and so is moving on to the question once it is said (`nextSection`); a learner's Next does the same.
 *   A thing whose sight would be the answer stays out of the film until then (`secrets`).
 * - then its QUESTION: the child says a choice (the tutor judges it, when every choice can be said) or taps one (a pre-reader, a picture), judged here in code. A right tap shows the film's reward
 *   picture with the kept-back thing and the reason; a wrong one marks that choice only. Moving on, and Try again, are the tutor's.
 * Nothing here speaks on its own: "Watch again" replays the film and asks the tutor to tell the part again.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import type { MediaPlayerData } from '../types';
import { drawPicture } from '../service/lessonApi';
import { usePrimitiveEvaluation, type MediaPlayerMetrics, type PrimitiveEvaluationResult } from '../evaluation';
import { SoundManager } from '../utils/SoundManager';
import { isPreReaderGrade } from '../utils/kindergartenMode';
import { plainShots, rewardShot, withoutSecrets } from '../things/film';
import { drawnSet } from '../things/things';
import { useNarration } from './media-player/useNarration';
import { LuminaAnswerChoice, LuminaButton, LuminaCallout, LuminaDrawn, LuminaFilm, LuminaPrompt, LuminaReadAloud, loadFilm } from '../ui';
import type { TeachingWorkspace } from '../components/live-activity/runtime/useTeachingWorkspace';
import type { TeachingEvaluationResult } from '../components/live-activity/runtime/useWorkspaceRunner';
import { useWorkspaceProgressFor } from '../components/live-activity/runtime/useWorkspaceProgress';
import { withWorkspaceOnly } from '../components/live-activity/runtime/withTeachingWorkspace';
import { PipDock, PipWorkspace } from '../pip/WorkspacePip';
import { mediaPlayerBoss } from './mediaPlayer.boss';
import { describeMediaPick, mediaItems, mediaScene, mediaTarget, mediaTeachLine } from './media-player/mediaPlayerWorkspace';

interface MediaPlayerProps {
  data: MediaPlayerData;
  className?: string;
  runtimePlanItemId?: string;
}

const NOTHING_SAID: never[] = [];
const useMediaProgress = useWorkspaceProgressFor('media-player');

const MediaPlayerSurface: React.FC<MediaPlayerProps> = ({ data, className = '', runtimePlanItemId }) => {
  const isPre = isPreReaderGrade(data.gradeLevel);
  const items = useMemo(() => mediaItems(data), [data]);
  const instanceId = useMemo(() => data.instanceId || `media-player-${Date.now()}`, [data.instanceId]);
  const workspace = useRef<TeachingWorkspace | null>(null);
  /** Parts already told: a question opens only after its part. */
  const [told, setTold] = useState<ReadonlySet<string>>(() => new Set());
  const [picked, setPicked] = useState<number | null>(null);
  /** Counts the times a film was started, so that each one begins anew. */
  const [showing, setShowing] = useState(0);
  /** The film is on again over the question ("Watch again"). */
  const [replaying, setReplaying] = useState(false);
  const firstPicks = useRef<Record<number, number>>({});
  const tries = useRef<Record<number, number>>({});
  const finish = useRef<(r: TeachingEvaluationResult) => void>(() => {});
  const solvedAloud = useRef<(index: number) => void>(() => {});
  const progress = useMediaProgress({
    challenges: items, getChallengeId: item => item.id,
    instanceId, objectiveId: data.objectiveId, planItemId: runtimePlanItemId, workspace,
    // While a part is told there is nothing to answer: no key.
    assignment: item => (told.has(item.id) ? mediaPlayerBoss.assignment(item)
      : { id: item.id, task: `Tell part ${item.index + 1} of the story while its film plays.`, response: 'gesture' }),
    onItemOpened: () => { setPicked(null); setReplaying(false); },
    onFinished: r => finish.current(r),
    onSolved: index => solvedAloud.current(index),
  });
  const item = items[progress.currentIndex] ?? null;
  const stage: 'teach' | 'check' = item && !told.has(item.id) ? 'teach' : 'check';
  const done = progress.isComplete && !!progress.sessionFinished;
  const solved = !!item && picked === item.check.correctOptionIndex;
  const open = !!item && stage === 'check' && progress.canAttempt !== false && picked === null;

  const { submitResult, hasSubmitted } = usePrimitiveEvaluation<MediaPlayerMetrics>({
    primitiveType: 'media-player', instanceId, skillId: data.skillId, subskillId: data.subskillId,
    objectiveId: data.objectiveId, exhibitId: data.exhibitId,
    onSubmit: data.onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });
  finish.current = result => {
    if (hasSubmitted || progress.recordsEvaluation === false) return;
    const right = new Set(result.outcomes.filter(o => o.solved).map(o => o.id));
    const segmentResults = items.map(it => {
      const first = firstPicks.current[it.index];
      return {
        segmentIndex: it.index, segmentTitle: it.segment.title, audioPlayed: true, questionAnswered: first !== undefined,
        question: it.check.question, correctAnswer: it.check.options[it.check.correctOptionIndex] ?? '',
        studentAnswer: first !== undefined ? it.check.options[first] ?? null : null,
        isCorrect: right.has(it.id), attempts: tries.current[it.index] ?? 0, maxAttemptsReached: false, skippedAfterMaxAttempts: false,
      };
    });
    const total = items.length, correct = segmentResults.filter(r => r.isCorrect).length;
    const totalAttempts = segmentResults.reduce((n, r) => n + r.attempts, 0);
    const firstTry = segmentResults.filter(r => r.isCorrect && r.attempts === 1).length;
    const metrics: MediaPlayerMetrics = {
      type: 'media-player', totalSegments: data.segments.length,
      segmentsCompleted: segmentResults.filter(r => r.questionAnswered).length,
      allSegmentsCompleted: segmentResults.every(r => r.questionAnswered),
      totalQuestions: total, correctAnswers: correct, incorrectAnswers: total - correct,
      knowledgeCheckAccuracy: total ? (correct / total) * 100 : 0, segmentResults, totalAttempts,
      firstAttemptSuccessRate: total ? (firstTry / total) * 100 : 0, averageAttemptsPerQuestion: total ? totalAttempts / total : 0,
      passedWithoutErrors: firstTry === total, skippedSegments: 0,
    };
    submitResult(result.passed, result.accuracy, metrics, { studentWork: { segmentResults }, challengeResults: result.outcomes,
      learningResponses: result.learningResponses, teachingAttempts: result.teachingAttempts, assistanceProvenance: result.assistanceProvenance },
    undefined, result.diagnosisEvidence);
  };

  // ── The film ───────────────────────────────────────────────────────────────
  const films = useMemo(() => data.segments.map(s => (s.shots?.length ? s.shots : plainShots(s.script))), [data.segments]);
  const index = item?.index ?? 0;
  const segment = data.segments[index];
  const shots = useMemo(() => (solved ? films[index] : withoutSecrets(films[index] ?? [], segment?.secrets ?? [])), [films, index, solved, segment]);
  const filmOn = !done && (stage === 'teach' || replaying);
  const run = `${index}|${showing}`;
  // Pip's voice is not followed here: the film keeps a storyteller's pace by the clock while the runtime has her tell it.
  const film = useNarration({ shots, run, playing: filmOn, tutor: false, conversation: NOTHING_SAID, audible: false });
  useEffect(() => { if (film.over && replaying) setReplaying(false); }, [film.over, replaying]);

  // The image model's picture, for a part no library drawing fits: asked for once, when the part opens.
  const [pictures, setPictures] = useState<Record<number, string | null>>({});
  const picturesAsked = useRef(new Set<number>());
  useEffect(() => {
    if (!segment) return;
    loadFilm(films[index] ?? []);
    if (!segment.imagePrompt || segment.imageUrl || picturesAsked.current.has(index) || !films[index]?.some(s => s.view === 'drawn')) return;
    picturesAsked.current.add(index);
    drawPicture({ show: segment.imagePrompt, view: segment.pictureView }).then(url => setPictures(p => ({ ...p, [index]: url || null })), () => setPictures(p => ({ ...p, [index]: null })));
  }, [index, segment, films]);

  // A choice credited from the learner's words: the right choice shows as chosen.
  solvedAloud.current = i => {
    const solvedItem = items[i];
    if (!solvedItem || picked !== null) return;
    progress.mergeResult({ challengeId: solvedItem.id, correct: true, attempts: progress.currentAttempts + 1 });
    tries.current[solvedItem.index] = (tries.current[solvedItem.index] ?? 0) + 1;
    if (firstPicks.current[solvedItem.index] === undefined) firstPicks.current[solvedItem.index] = solvedItem.check.correctOptionIndex;
    setPicked(solvedItem.check.correctOptionIndex);
  };

  const toldNext = () => { if (item) { setTold(prev => new Set(prev).add(item.id)); setShowing(n => n + 1); } };
  const choose = (option: number) => {
    if (!open || !item) return;
    const correct = option === item.check.correctOptionIndex;
    tries.current[item.index] = (tries.current[item.index] ?? 0) + 1;
    if (firstPicks.current[item.index] === undefined) firstPicks.current[item.index] = option;
    setPicked(option);
    setReplaying(false);
    if (correct) SoundManager.playCorrect(); else SoundManager.playIncorrect();
    progress.commitCheck(describeMediaPick(item, option), correct, correct ? undefined : 'wrong_choice');
  };
  const watchAgain = () => {
    if (!item) return;
    SoundManager.tap();
    setReplaying(true);
    setShowing(n => n + 1);
    progress.requestHear?.(`The learner tapped to hear this part again. Say only this, once, warmly: "${mediaTeachLine(item)}"`);
  };

  // What the tutor is shown, republished every render. A part's telling is the runtime's to say, and it moves on once said.
  useLayoutEffect(() => {
    if (!item) return;
    workspace.current = stage === 'teach'
      ? { ...mediaScene(data, item, 'teach', null, isPre), teaching: true, teachLine: mediaTeachLine(item), nextSection: toldNext }
      : { ...mediaScene(data, item, 'check', picked, isPre) };
  });

  const check = item?.check ?? null;
  const hasPictures = !!check?.optionEmojis?.length && check.optionEmojis.length === check.options.length;
  // Our drawings of the choices where the library has them; the generator's pictures otherwise. A pre-reader never reads a choice.
  const pictureSet = useMemo(() => (hasPictures && check?.optionEmojis ? drawnSet(check.optionEmojis, check.options) : null), [check, hasPictures]);
  const stateOf = (i: number) => (picked !== i ? (solved ? 'dimmed' : 'idle') : solved ? 'correct' : 'incorrect');
  const shot = solved && !replaying ? rewardShot(films[index] ?? [], segment?.secrets ?? []) ?? shots[0] : shots[Math.min(film.index, Math.max(shots.length - 1, 0))];
  const picture = segment?.imageUrl ?? pictures[index];
  // At PRE the words are heard, not read. Readers see the part's words with the sentence being told lit.
  const showWords = filmOn && !isPre;

  return (
    <div className={`mx-auto w-full max-w-4xl ${className}`} data-media-surface={done ? 'done' : `${item?.id ?? ''}:${stage}`}>
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 p-3 backdrop-blur-xl sm:p-4">
        {/* Which part this is: a picture of progress, not a menu. */}
        <div className="mb-3 flex items-center gap-3 px-1">
          <h2 className="min-w-0 flex-1 truncate text-lg font-semibold text-slate-100">{isPre ? '' : segment?.title ?? data.title}</h2>
          <ol className="flex items-center gap-1.5" aria-label={`Part ${index + 1} of ${data.segments.length}`}>
            {items.map((it, i) => {
              const got = progress.results.some(r => r.challengeId === it.id && r.correct);
              return (
                <li key={it.id} aria-current={it.index === index ? 'step' : undefined}
                  className={`flex h-7 min-w-7 items-center justify-center rounded-full border px-1 text-xs font-bold ${got ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                    : it.index === index ? 'border-cyan-300/70 bg-cyan-500/20 text-cyan-100' : 'border-white/10 bg-white/5 text-slate-500'}`}>
                  {got ? <Check className="h-4 w-4" aria-label={`${it.segment.title}: right`} /> : i + 1}
                </li>
              );
            })}
          </ol>
        </div>

        {segment && shot && (filmOn || solved) && (
          <LuminaFilm shot={shot} at={solved && !replaying ? 'reward' : `${run}|${film.index}`} picture={picture} names={!isPre} />
        )}

        {showWords && (
          <p className="mt-4 px-2 text-xl leading-relaxed sm:text-2xl">
            {shots.map((s, i) => (
              <span key={i} data-now={i === film.index && !film.over} className={`transition-colors duration-500 ${film.over || i === film.index ? 'text-slate-50' : 'text-slate-500'}`}>{s.line} </span>
            ))}
          </p>
        )}

        <PipDock />
        <PipWorkspace className="w-full">
          {item && !done && stage === 'teach' && (
            <div className="mt-4 flex justify-end px-1">
              <LuminaButton tone="primary" onClick={toldNext} className="min-h-12 rounded-full px-6">Next</LuminaButton>
            </div>
          )}

          {check && !done && stage === 'check' && !replaying && (
            <div className="space-y-4 px-1 pb-2 pt-3 sm:px-4">
              <div className="flex items-start gap-3">
                {!isPre && <LuminaPrompt className="flex-1">{check.question}</LuminaPrompt>}
                <LuminaReadAloud iconOnly size="md" accent="cyan" aria-label="Hear the question again"
                  onClick={() => { SoundManager.tap(); progress.requestHear?.(`The learner tapped to hear the question again. Say only this, once: "${check.question}"`); }} />
              </div>
              <div role="group" aria-label="The choices" className={`grid gap-3 ${hasPictures ? 'grid-cols-2 sm:grid-cols-3' : check.options.some(o => o.length > 28) ? '' : 'sm:grid-cols-2'}`}>
                {check.options.map((option, i) => {
                  const pic = hasPictures ? check.optionEmojis?.[i] : undefined;
                  return (
                    <LuminaAnswerChoice key={i} data-pip-object={mediaTarget(i)} state={stateOf(i)} disabled={!open && picked !== i} onClick={() => choose(i)}
                      aria-label={isPre && pic ? `Picture ${i + 1}` : option} className="flex min-h-16 flex-col items-center justify-center gap-2 p-4 text-lg">
                      {pic && <span className="text-7xl leading-none" aria-hidden="true"><LuminaDrawn set={pictureSet} emoji={pic} grow={1.3} /></span>}
                      {(!isPre || !pic) && <span className="text-slate-100">{option}</span>}
                    </LuminaAnswerChoice>
                  );
                })}
              </div>
              {solved && check.explanation && !isPre && (
                <LuminaCallout accent="emerald" label="You got it!" className="p-4"><p className="text-lg text-slate-100">{check.explanation}</p></LuminaCallout>
              )}
              {!solved && (
                <div className="flex justify-start">
                  <LuminaButton onClick={watchAgain} className="min-h-12 gap-2 rounded-full px-5"><RotateCcw className="h-4 w-4" />Watch again</LuminaButton>
                </div>
              )}
            </div>
          )}
        </PipWorkspace>
      </div>
    </div>
  );
};

/** Taught only on the shared tutor workspace (its boss: `mediaPlayer.boss.ts`). */
const MediaPlayer = withWorkspaceOnly<MediaPlayerProps>('media-player', MediaPlayerSurface, props => props.data.title ?? 'Story time');
export default MediaPlayer;
