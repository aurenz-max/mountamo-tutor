import { drawPicture } from '../service/lessonApi';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useCheckWhenDone } from '../hooks/useCheckWhenDone';
import { Check, Play, RotateCcw } from 'lucide-react';
import { MediaPlayerData } from '../types';
import { usePrimitiveEvaluation, type MediaPlayerMetrics, type PrimitiveEvaluationResult } from '../evaluation';
import { useLuminaAI } from '../hooks/useLuminaAI';
import PhaseSummaryPanel, { type PhaseResult } from '../components/PhaseSummaryPanel';
import { SoundManager } from '../utils/SoundManager';
import { isPreReaderGrade } from '../utils/kindergartenMode';
import { useHelpOff } from '../utils/useHelpOff';
import { plainShots, rewardShot, withoutSecrets } from '../things/film';
import { PreReaderSelfCheck, buildSelfCheckReadAloud } from './shared/PreReaderSelfCheck';
import { useNarration } from './media-player/useNarration';
import { LuminaActionButton, LuminaAnswerChoice, LuminaBadge, LuminaButton, LuminaCallout, LuminaFilm, LuminaReadAloud, loadFilm } from '../ui';

interface MediaPlayerProps {
  data: MediaPlayerData;
  className?: string;
}

/**
 * MediaPlayer: a narrated story told as short films, with one question after each.
 *
 * Each segment goes film, question, reward (contract: docs/contracts/media-player.md):
 * - the FILM plays while the live tutor reads the script. Its shots change sentence by sentence (`useNarration`), made of
 *   Lumina's own moving drawings (`things/film.ts`, `ui/LuminaFilm.tsx`). A segment nothing in the library fits shows one
 *   picture from the image model, asked for only when the child gets near it (R7).
 * - the QUESTION covers the film, so it is answered from what was heard (R3). "Watch again" plays the film once more. A thing
 *   whose sight would be the answer is kept out of the film until then (`secrets`).
 * - the REWARD is the film's own picture, moving, with the kept-back thing in it.
 * PRE (K, `isPreReaderGrade(data.gradeLevel)`): the question comes by itself when the tutor is done, is voiced in one
 * [MEDIA_CHECK_READ_ALOUD] beat and answered by tapping a picture until right; first try = mastery.
 * Readers (1+): the script is on the screen with the spoken sentence lit; 3 attempts, then the answer is told (R1/R4/R5).
 *
 * All audio is the live tutor via tagged sendText beats (R2). With no tutor the film runs by the clock, with its words shown.
 * One submission with MediaPlayerMetrics at completion (R6).
 */

const MAX_ATTEMPTS_PER_SEGMENT = 3;
const NOTHING_SAID: never[] = [];

type SegmentPhase = 'reading' | 'answering' | 'completed' | 'max-attempts-reached';

/** Compute a phase score from attempt count */
function computeSegmentScore(attempts: number, correct: boolean): number {
  if (!correct) return 0;
  if (attempts <= 1) return 100;
  return Math.max(40, 100 - (attempts - 1) * 25);
}

const MediaPlayer: React.FC<MediaPlayerProps> = ({ data, className = '' }) => {
  // PRE band gate — generator stamps gradeLevel; absent (legacy data) = reader path.
  const isPre = isPreReaderGrade(data.gradeLevel);

  // Navigation state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);

  // Knowledge check state
  const [segmentPhases, setSegmentPhases] = useState<SegmentPhase[]>(
    data.segments.map(() => 'reading')
  );
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [segmentAttempts, setSegmentAttempts] = useState<Record<number, number>>({});
  const [segmentAnswered, setSegmentAnswered] = useState<Record<number, boolean>>({});
  const [segmentCorrect, setSegmentCorrect] = useState<Record<number, boolean>>({});
  const [segmentStartTimes, setSegmentStartTimes] = useState<Record<number, number>>({});
  const [feedback, setFeedback] = useState<Record<number, string>>({});

  // Lesson completion state
  const [lessonComplete, setLessonComplete] = useState(false);

  /** The film is on, not the question. It is on at first, and whenever the child watches again. */
  const [watching, setWatching] = useState(true);
  /** Counts the times a film was started, so that each one begins anew. */
  const [showing, setShowing] = useState(0);
  /** Segments whose question has been opened. It stays mounted from then on, so watching again never forgives a wrong tap. */
  const [asked, setAsked] = useState<Record<number, boolean>>({});

  // The image model's pictures, for segments with a `drawn` shot. null: it did not come.
  const [pictures, setPictures] = useState<Record<number, string | null>>({});
  const picturesAsked = useRef(new Set<number>());

  // Submit evaluation via useEffect so all state (segmentCorrect, segmentAttempts, etc.)
  // is current — avoids stale closure when called from setTimeout in handleAnswerSubmit
  useEffect(() => {
    if (lessonComplete && !hasSubmittedEvaluation) {
      submitFinalEvaluation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonComplete]);

  const currentSegment = data.segments[currentIndex];
  const phase = segmentPhases[currentIndex];
  const films = useMemo(() => data.segments.map(s => (s.shots?.length ? s.shots : plainShots(s.script))), [data.segments]);
  const answered = !!segmentAnswered[currentIndex];
  /** What the film may show now: everything, once the question is behind the child. */
  const shots = useMemo(() => (answered ? films[currentIndex] : withoutSecrets(films[currentIndex], data.segments[currentIndex].secrets ?? [])),
    [films, currentIndex, answered, data.segments]);

  // Refs to prevent duplicate AI triggers
  const readAloudFor = useRef('');
  const hasTriggeredKnowledgeCheckRef = useRef<Set<number>>(new Set());
  const hasTriggeredLessonCompleteRef = useRef(false);

  // ── AI Tutoring Hook ───────────────────────────────────────────────────────
  const [ownId] = useState(() => `media-player-${Date.now()}`);
  const resolvedInstanceId = data.instanceId || ownId;

  const aiPrimitiveData = useMemo(() => ({
    title: data.title || 'Interactive Lesson',
    currentSegmentIndex: currentIndex + 1,
    totalSegments: data.segments.length,
    currentSegmentTitle: currentSegment.title,
    currentSegmentScript: currentSegment.script,
    segmentPhase: segmentPhases[currentIndex],
    hasKnowledgeCheck: !!currentSegment.knowledgeCheck,
    knowledgeCheckQuestion: currentSegment.knowledgeCheck?.question || '',
    knowledgeCheckOptions: currentSegment.knowledgeCheck?.options?.join(' | ') || '',
  }), [data.title, data.segments.length, currentIndex, currentSegment, segmentPhases]);

  const { sendText, isConnected, conversation, isAudioPlaying } = useLuminaAI({
    primitiveType: 'media-player',
    instanceId: resolvedInstanceId,
    primitiveData: aiPrimitiveData,
    exhibitId: data.exhibitId,
  });

  // ── Evaluation hook ────────────────────────────────────────────────────────
  const {
    submitResult,
    hasSubmitted: hasSubmittedEvaluation,
    submittedResult,
    elapsedMs,
    resetAttempt,
  } = usePrimitiveEvaluation<MediaPlayerMetrics>({
    primitiveType: 'media-player',
    instanceId: resolvedInstanceId,
    skillId: data.skillId,
    subskillId: data.subskillId,
    objectiveId: data.objectiveId,
    exhibitId: data.exhibitId,
    onSubmit: data.onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  // ── Phase summary data (for PhaseSummaryPanel) ─────────────────────────────
  const phaseSummaryData = useMemo((): PhaseResult[] => {
    if (!lessonComplete) return [];

    const results: PhaseResult[] = [];
    for (let index = 0; index < data.segments.length; index++) {
      const segment = data.segments[index];
      if (!segment.knowledgeCheck) continue;
      const attempts = segmentAttempts[index] || 0;
      const correct = segmentCorrect[index] || false;
      const score = computeSegmentScore(attempts, correct);

      results.push({
        label: segment.title,
        score,
        attempts: Math.max(attempts, 1),
        firstTry: correct && attempts === 1,
        icon: correct ? '⭐' : '🎬',
        accentColor: correct ? 'emerald' : 'amber',
      });
    }
    return results;
  }, [lessonComplete, data.segments, segmentAttempts, segmentCorrect]);

  // ── The film and the voice that reads it ───────────────────────────────────
  const help = useHelpOff(), tutorThere = isConnected && !help.tutor && !help.lost;
  const run = `${currentIndex}|${showing}`;
  const playing = hasStarted && watching && phase !== 'max-attempts-reached';
  const film = useNarration({ shots, run, playing: playing && !(answered && asked[currentIndex]), tutor: tutorThere, conversation: conversation ?? NOTHING_SAID, audible: !!isAudioPlaying });

  useEffect(() => {
    if (!playing || !isConnected || answered || readAloudFor.current === run) return;
    readAloudFor.current = run;
    sendText(
      `[READ_ALOUD] A film is playing for the student: part ${currentIndex + 1} of ${data.segments.length}, "${currentSegment.title}". ` +
      `Read these words aloud now, exactly as written, in a warm storyteller voice, and say nothing else:\n\n` +
      `"${currentSegment.script}"`,
      // The child pressed something and waits for this film, so it does not wait for the end of some praise.
      { silent: true, interrupt: true, scripted: true }
    );
  }, [playing, isConnected, answered, run, currentIndex, data.segments.length, currentSegment.title, currentSegment.script, sendText]);

  /** One picture for a segment the library cannot show, asked for once and only when the child is about to see it. */
  const askForPicture = async (index: number) => {
    const segment = data.segments[index];
    if (!segment?.imagePrompt || segment.imageUrl || picturesAsked.current.has(index) || !films[index].some(s => s.view === 'drawn')) return;
    picturesAsked.current.add(index);
    const url = await drawPicture({ show: segment.imagePrompt, view: segment.pictureView }).catch(() => null);
    setPictures(prev => ({ ...prev, [index]: url || null }));
  };

  // The first picture is asked for when the poster comes into view, so that it is there when the story starts.
  const root = useRef<HTMLDivElement>(null), askFirst = useRef(() => {});
  askFirst.current = () => { void askForPicture(0); };
  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === 'undefined') return;
    const seen = new IntersectionObserver(all => { if (all.some(e => e.isIntersecting)) { askFirst.current(); seen.disconnect(); } }, { threshold: 0.5 });
    seen.observe(root.current);
    return () => seen.disconnect();
  }, []);

  // ── Handlers ───────────────────────────────────────────────────────────────

  const handleBeginLesson = () => {
    SoundManager.tap();
    setHasStarted(true);
    void askForPicture(0);
    loadFilm(films[0]);
    setSegmentStartTimes({ 0: Date.now() });
  };

  const questionMessage = () => {
    const kc = currentSegment.knowledgeCheck!;
    return `[READ_KNOWLEDGE_CHECK] The question about "${currentSegment.title}" is on the screen. ` +
      `Read the question aloud, then read each answer option:\n\n` +
      `Question: "${kc.question}"\n` +
      `Options: ${kc.options.map((opt, i) => `${String.fromCharCode(65 + i)}: ${opt}`).join('. ')}\n\n` +
      `Read these clearly and encourage the student to choose an answer. Do NOT hint at the correct answer.`;
  };

  const handleShowKnowledgeCheck = () => {
    if (!currentSegment.knowledgeCheck) { advanceToNextSegment(currentIndex); return; }
    SoundManager.pop();           // ← knowledge check appears
    setWatching(false);
    setAsked(prev => ({ ...prev, [currentIndex]: true }));
    loadFilm(films[currentIndex + 1] ?? []);
    void askForPicture(currentIndex + 1);
    setSegmentPhases(prev => {
      const updated = [...prev];
      updated[currentIndex] = 'answering';
      return updated;
    });
    if (!segmentStartTimes[currentIndex]) {
      setSegmentStartTimes(prev => ({ ...prev, [currentIndex]: Date.now() }));
    }

    // At PRE the picture check reads itself aloud when it comes into view.
    if (!isPre && !hasTriggeredKnowledgeCheckRef.current.has(currentIndex)) {
      hasTriggeredKnowledgeCheckRef.current.add(currentIndex);
      sendText(questionMessage(), { silent: true, interrupt: true });
    }
  };

  /** Plays the film again, from the question or after it. */
  const handleWatchAgain = () => {
    SoundManager.tap();
    setWatching(true);
    setShowing(n => n + 1);
  };

  // A child who cannot read is not asked to press "ready": the question comes when the tutor has finished.
  const showCheck = useRef(handleShowKnowledgeCheck);
  showCheck.current = handleShowKnowledgeCheck;
  useEffect(() => {
    if (isPre && playing && film.over && !answered) showCheck.current();
  }, [isPre, playing, film.over, answered]);

  const handleAnswerSubmit = (segmentIndex: number) => {
    const segment = data.segments[segmentIndex];
    const knowledgeCheck = segment.knowledgeCheck;
    if (!knowledgeCheck) return;

    const selectedIndex = selectedAnswers[segmentIndex];
    if (selectedIndex === undefined) return;

    const isCorrect = selectedIndex === knowledgeCheck.correctOptionIndex;
    const attempts = (segmentAttempts[segmentIndex] || 0) + 1;
    setSegmentAttempts(prev => ({ ...prev, [segmentIndex]: attempts }));

    if (isCorrect) {
      SoundManager.playCorrect();
      setSegmentAnswered(prev => ({ ...prev, [segmentIndex]: true }));
      setSegmentCorrect(prev => ({ ...prev, [segmentIndex]: true }));
      setSegmentPhases(prev => {
        const updated = [...prev];
        updated[segmentIndex] = 'completed';
        return updated;
      });
      setFeedback(prev => ({ ...prev, [segmentIndex]: '' }));

      sendText(
        `[ANSWER_CORRECT] The student answered correctly on attempt ${attempts} ` +
        `for segment "${segment.title}". Briefly congratulate them!`,
        { silent: true }
      );

      setWatching(true);
    } else {
      SoundManager.playIncorrect();
      if (attempts >= MAX_ATTEMPTS_PER_SEGMENT) {
        setSegmentPhases(prev => {
          const updated = [...prev];
          updated[segmentIndex] = 'max-attempts-reached';
          return updated;
        });
        setFeedback(prev => ({ ...prev, [segmentIndex]: '' }));

        const correctAnswer = knowledgeCheck.options[knowledgeCheck.correctOptionIndex];
        sendText(
          `[MAX_ATTEMPTS] The student used all ${MAX_ATTEMPTS_PER_SEGMENT} attempts on segment "${segment.title}". ` +
          `The correct answer was "${correctAnswer}". ` +
          (knowledgeCheck.explanation ? `Explanation: ${knowledgeCheck.explanation}. ` : '') +
          `Read the correct answer aloud and reassure them.`,
          { silent: true }
        );
      } else {
        setFeedback(prev => ({
          ...prev,
          [segmentIndex]: 'Not that one. Watch again if you like, then try once more.'
        }));
        setSelectedAnswers(({ [segmentIndex]: _wrong, ...rest }) => rest);

        const studentAnswer = knowledgeCheck.options[selectedIndex];
        sendText(
          `[ANSWER_INCORRECT] The student chose "${studentAnswer}" but that's not correct. ` +
          `Attempt ${attempts} of ${MAX_ATTEMPTS_PER_SEGMENT} for segment "${segment.title}". ` +
          `Give a brief, encouraging hint without revealing the answer.`,
          { silent: true }
        );
      }
    }
  };
  // A tapped answer checks itself, for readers as for pre-readers (PRINCIPLES.md 2).
  useCheckWhenDone({ work: selectedAnswers[currentIndex] ?? null, finished: !isPre && selectedAnswers[currentIndex] !== undefined, judgeWrong: true, closed: answered || phase === 'max-attempts-reached', check: () => handleAnswerSubmit(currentIndex) });

  // ── PRE: PreReaderSelfCheck resolution (eliminate-until-correct; onResult
  //    fires once, correct, per check — first-try is the mastery signal,
  //    mirroring fact-file's handlePreCheckPass semantics). ────────────────────
  const handlePreCheckPass = (segmentIndex: number, attempts: number) => {
    const segment = data.segments[segmentIndex];
    const firstTry = attempts <= 1;
    setSegmentAttempts(prev => ({ ...prev, [segmentIndex]: attempts }));
    setSegmentAnswered(prev => ({ ...prev, [segmentIndex]: true }));
    setSegmentCorrect(prev => ({ ...prev, [segmentIndex]: firstTry }));
    setSegmentPhases(prev => {
      const updated = [...prev];
      updated[segmentIndex] = 'completed';
      return updated;
    });

    sendText(
      `[ANSWER_CORRECT] The pre-reader answered the picture check for segment "${segment.title}" ` +
      `correctly${firstTry ? ' on the first try' : ''}. Celebrate warmly in ONE short sentence.`,
      { silent: true }
    );

    // A moment with the tapped picture first, then the film comes back with the answer in it.
    setTimeout(() => setWatching(true), 1200);
  };

  const handleSkipAfterMaxAttempts = (segmentIndex: number) => {
    setSegmentAnswered(prev => ({ ...prev, [segmentIndex]: true }));
    setSegmentCorrect(prev => ({ ...prev, [segmentIndex]: false }));
    advanceToNextSegment(segmentIndex);
  };

  const advanceToNextSegment = (currentSegmentIndex: number) => {
    if (currentSegmentIndex === data.segments.length - 1) {
      if (!hasTriggeredLessonCompleteRef.current) {
        hasTriggeredLessonCompleteRef.current = true;
        const correctCount = Object.values(segmentCorrect).filter(Boolean).length;
        sendText(
          `[LESSON_COMPLETE] The student finished all ${data.segments.length} segments of "${data.title || 'the lesson'}"! ` +
          `They got ${correctCount} knowledge checks correct. ` +
          `Celebrate their accomplishment and summarize what they learned.`,
          { silent: true }
        );
      }
      setLessonComplete(true);
    } else {
      const nextIndex = currentSegmentIndex + 1;
      setCurrentIndex(nextIndex);
      setWatching(true);
      setShowing(n => n + 1);
      setSegmentStartTimes(prev => (prev[nextIndex] ? prev : { ...prev, [nextIndex]: Date.now() }));
      void askForPicture(nextIndex);
    }
  };

  const submitFinalEvaluation = () => {
    const segmentResults = data.segments.map((segment, index) => {
      const knowledgeCheck = segment.knowledgeCheck;
      const studentAnswerIndex = selectedAnswers[index];
      const isCorrect = segmentCorrect[index] || false;
      const attempts = segmentAttempts[index] || 0;
      const maxAttemptsReached = !isPre && attempts >= MAX_ATTEMPTS_PER_SEGMENT && !isCorrect;

      return {
        segmentIndex: index,
        segmentTitle: segment.title,
        audioPlayed: true,
        questionAnswered: segmentAnswered[index] || false,
        question: knowledgeCheck?.question || '',
        correctAnswer: knowledgeCheck?.options[knowledgeCheck.correctOptionIndex] || '',
        studentAnswer: studentAnswerIndex !== undefined
          ? knowledgeCheck?.options[studentAnswerIndex] || null
          : null,
        isCorrect,
        attempts,
        maxAttemptsReached,
        skippedAfterMaxAttempts: maxAttemptsReached,
        timeToAnswer: segmentStartTimes[index]
          ? Date.now() - segmentStartTimes[index]
          : undefined,
      };
    });

    const totalQuestions = data.segments.filter(s => s.knowledgeCheck).length;
    const correctAnswers = segmentResults.filter(r => r.isCorrect).length;
    const totalAttempts = Object.values(segmentAttempts).reduce((sum, a) => sum + a, 0);
    const firstAttemptCorrect = segmentResults.filter(r => r.isCorrect && r.attempts === 1).length;
    const skippedCount = segmentResults.filter(r => r.skippedAfterMaxAttempts).length;

    const metrics: MediaPlayerMetrics = {
      type: 'media-player',
      totalSegments: data.segments.length,
      segmentsCompleted: segmentResults.filter(r => r.questionAnswered).length,
      allSegmentsCompleted: segmentResults.every(r => !r.question || r.questionAnswered),

      totalQuestions,
      correctAnswers,
      incorrectAnswers: totalQuestions - correctAnswers,
      knowledgeCheckAccuracy: totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0,

      segmentResults,

      totalAttempts,
      firstAttemptSuccessRate: totalQuestions > 0
        ? (firstAttemptCorrect / totalQuestions) * 100
        : 0,
      averageAttemptsPerQuestion: totalQuestions > 0
        ? totalAttempts / totalQuestions
        : 0,

      passedWithoutErrors: firstAttemptCorrect === totalQuestions,
      skippedSegments: skippedCount,
    };

    const success = metrics.allSegmentsCompleted && correctAnswers === totalQuestions;
    const score = metrics.knowledgeCheckAccuracy;

    submitResult(success, score, metrics, {
      studentWork: { segmentResults, selectedAnswers },
    });
  };

  const handleReset = () => {
    setCurrentIndex(0);
    setHasStarted(false);
    setLessonComplete(false);
    setSegmentPhases(data.segments.map(() => 'reading'));
    setWatching(true);
    setShowing(n => n + 1);
    setAsked({});
    setSelectedAnswers({});
    setSegmentAttempts({});
    setSegmentAnswered({});
    setSegmentCorrect({});
    setSegmentStartTimes({});
    setFeedback({});

    hasTriggeredKnowledgeCheckRef.current = new Set();
    hasTriggeredLessonCompleteRef.current = false;
    resetAttempt();
  };

  // ── PRE: the question and its choices in one read-aloud beat ──────────────
  const preReadAloudMessage = useMemo(() => {
    const kc = currentSegment.knowledgeCheck;
    if (!isPre || !kc) return '';
    return buildSelfCheckReadAloud({
      question: kc.question,
      options: kc.options,
      label: currentSegment.title,
      tag: '[MEDIA_CHECK_READ_ALOUD]',
    });
  }, [isPre, currentSegment]);

  // ── Render: the ending ─────────────────────────────────────────────────────
  // It does not wait for the record to be saved: a slow connection would leave the child looking at "Finish".
  if (lessonComplete) {
    const totalQuestions = data.segments.filter(s => s.knowledgeCheck).length;
    const correctCount = Object.values(segmentCorrect).filter(Boolean).length;

    return (
      <div className={`mx-auto w-full max-w-3xl space-y-6 ${className}`}>
        <PhaseSummaryPanel
          phases={phaseSummaryData}
          overallScore={submittedResult?.score}
          durationMs={elapsedMs}
          heading="The End!"
          celebrationMessage={
            correctCount === totalQuestions
              ? `You listened so well. You got all ${totalQuestions}!`
              : `You watched all ${data.segments.length} parts and got ${correctCount} of ${totalQuestions}.`
          }
        />
        <div className="flex justify-center">
          <LuminaButton disabled={!hasSubmittedEvaluation} onClick={handleReset} className="min-h-12 gap-2 rounded-xl"><RotateCcw className="h-4 w-4" />Watch it all again</LuminaButton>
        </div>
      </div>
    );
  }

  const check = currentSegment.knowledgeCheck, last = currentIndex === data.segments.length - 1;
  const told = phase === 'max-attempts-reached';
  /** The question is behind the child: the picture stays, moving, with the answer in it. */
  const rewarded = answered && watching;
  const shot = !hasStarted ? shots[0] : rewarded || told ? rewardShot(films[currentIndex], currentSegment.secrets ?? []) ?? shots[0] : shots[Math.min(film.index, shots.length - 1)];
  const picture = currentSegment.imageUrl ?? pictures[currentIndex];
  const onScreen = !hasStarted || watching || told;
  // At PRE the words are heard, not read. With no tutor to read them they are shown, for a grown-up.
  const showWords = hasStarted && onScreen && !rewarded && !told && (!isPre || !tutorThere);

  return (
    <div ref={root} className={`mx-auto w-full max-w-4xl ${className}`}>
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 p-3 backdrop-blur-xl sm:p-4">
        {/* Which part this is. A part that has been answered can be watched again from here. */}
        <div className="mb-3 flex items-center gap-3 px-1">
          <h2 className="min-w-0 flex-1 truncate text-lg font-semibold text-slate-100">{hasStarted ? currentSegment.title : 'Story time'}</h2>
          <ol className="flex items-center gap-1.5" aria-label={`Part ${currentIndex + 1} of ${data.segments.length}`}>
            {data.segments.map((seg, i) => (
              <li key={i} aria-current={i === currentIndex ? 'step' : undefined}
                className={`flex h-7 min-w-7 items-center justify-center rounded-full border px-1 text-xs font-bold transition-colors ${
                  segmentAnswered[i] ? (segmentCorrect[i] ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200' : 'border-amber-400/50 bg-amber-500/15 text-amber-200')
                    : i === currentIndex ? 'border-cyan-300/70 bg-cyan-500/20 text-cyan-100' : 'border-white/10 bg-white/5 text-slate-500'}`}>
                {segmentAnswered[i] && segmentCorrect[i] ? <Check className="h-4 w-4" aria-label={`${seg.title}: right`} /> : i + 1}
              </li>
            ))}
          </ol>
        </div>

        {onScreen && (
          <LuminaFilm shot={shot} at={rewarded || told ? 'reward' : `${run}|${film.index}`} picture={picture} moves={hasStarted} names={!isPre}>
            {!hasStarted && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/55 p-4 text-center sm:gap-6 sm:p-6">
                <p className="line-clamp-2 shrink-0 text-xl font-bold leading-tight text-white drop-shadow-lg sm:text-4xl">{data.title || 'Story time'}</p>
                <button type="button" onClick={handleBeginLesson} aria-label="Start the story"
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-cyan-200/70 bg-cyan-500/30 text-white shadow-lg sm:h-24 sm:w-24 shadow-cyan-500/30 backdrop-blur transition-transform hover:scale-105 active:scale-95">
                  <Play className="ml-1 h-8 w-8 fill-current sm:h-11 sm:w-11" />
                </button>
              </div>
            )}
          </LuminaFilm>
        )}

        {/* The film's words, with the sentence that is being said lit. */}
        {showWords && (
          <p className="mt-4 px-2 text-xl leading-relaxed sm:text-2xl">
            {shots.map((s, i) => (
              <span key={i} data-now={i === film.index && !film.over} className={`transition-colors duration-500 ${film.over || i === film.index ? 'text-slate-50' : 'text-slate-500'}`}>{s.line} </span>
            ))}
          </p>
        )}

        {hasStarted && watching && !answered && !told && (
          <div className="mt-4 flex flex-wrap items-center justify-end gap-3 px-1">
            <LuminaButton onClick={handleWatchAgain} className="min-h-12 gap-2 rounded-full px-5"><RotateCcw className="h-4 w-4" />Watch again</LuminaButton>
            <LuminaActionButton action="next" onClick={handleShowKnowledgeCheck} className={`min-h-12 ${film.over ? 'ring-2 ring-cyan-300/70' : ''}`}>
              {!check ? 'Next →' : asked[currentIndex] ? 'Back to the question →' : "I'm ready for the question →"}
            </LuminaActionButton>
          </div>
        )}

        {/* The question. The film is away while the child thinks. */}
        {check && asked[currentIndex] && (
          <div key={`check-${currentIndex}`} hidden={onScreen} className="px-1 pb-2 pt-1 sm:px-4">
            {isPre ? (
              <PreReaderSelfCheck
                key={currentIndex}
                question={check.question}
                options={check.options}
                optionEmojis={check.optionEmojis}
                correctIndex={check.correctOptionIndex}
                mastered={answered}
                accent="cyan"
                readAloudMessage={preReadAloudMessage}
                retryTag="[MEDIA_CHECK_RETRY]"
                onAskTutor={(msg) => sendText(msg)}
                onResult={(correct, attempts) => { if (correct) handlePreCheckPass(currentIndex, attempts); }}
              />
            ) : (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <p id={`question-${resolvedInstanceId}`} className="flex-1 text-xl font-medium leading-relaxed text-slate-50 sm:text-2xl">{check.question}</p>
                  <LuminaReadAloud iconOnly size="md" accent="cyan" aria-label="Hear the question again" onClick={() => { SoundManager.tap(); sendText(questionMessage(), { silent: true }); }} />
                </div>
                <div role="radiogroup" aria-labelledby={`question-${resolvedInstanceId}`} className={`grid gap-3 ${check.options.some(o => o.length > 28) ? '' : check.options.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
                  {check.options.map((option, i) => {
                    const chosen = selectedAnswers[currentIndex] === i;
                    return (
                      <LuminaAnswerChoice key={i} role="radio" aria-checked={chosen} state={chosen ? 'selected' : 'idle'} className="flex min-h-16 items-center gap-3 p-4 text-lg"
                        onClick={() => { SoundManager.select(); setSelectedAnswers(prev => ({ ...prev, [currentIndex]: i })); }}>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/5 text-sm font-bold">{String.fromCharCode(65 + i)}</span>
                        <span>{option}</span>
                      </LuminaAnswerChoice>
                    );
                  })}
                </div>
                {feedback[currentIndex] && (
                  <div role="status" className="flex flex-wrap items-center gap-3 text-lg text-amber-200">
                    {feedback[currentIndex]}
                    <LuminaBadge accent="amber">Try {segmentAttempts[currentIndex] || 0} of {MAX_ATTEMPTS_PER_SEGMENT}</LuminaBadge>
                  </div>
                )}
              </div>
            )}
            {!answered && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <LuminaButton onClick={handleWatchAgain} className="min-h-12 gap-2 rounded-full px-5"><RotateCcw className="h-4 w-4" />Watch again</LuminaButton>
              </div>
            )}
          </div>
        )}

        {(rewarded || told) && check && (
          <div className="mt-4 flex flex-wrap items-center gap-4 px-1">
            <LuminaCallout accent={told ? 'amber' : 'emerald'} label={told ? "Here's the answer" : 'You got it!'} className="min-w-0 flex-1 basis-72 p-4">
              <p className="text-lg text-slate-100">
                {told && <strong>{check.options[check.correctOptionIndex].replace(/[.!?]$/, '')}. </strong>}{check.explanation}
              </p>
            </LuminaCallout>
            <LuminaActionButton action="next" className="min-h-14 text-lg" onClick={() => { SoundManager.tap(); if (told && !answered) handleSkipAfterMaxAttempts(currentIndex); else advanceToNextSegment(currentIndex); }}>
              {last ? 'Finish' : 'Next →'}
            </LuminaActionButton>
          </div>
        )}
      </div>
    </div>
  );
};

export default MediaPlayer;
