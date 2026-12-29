'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { GenerativeBackground } from './primitives/GenerativeBackground';
import { DetailDrawer } from './primitives/DetailDrawer';
import { GameState } from './types';
import { useExhibitSession, type GenerateOptions } from './hooks/useExhibitSession';
import { GradeLevelSelector, type GradeLevel } from './components/GradeLevelSelector';
import type { CurriculumContext } from './components/CurriculumBrowser';
import { IdleScreen } from './components/IdleScreen';
import { LessonScreen } from './components/LessonScreen';
import { DevPanelRouter } from './components/DevPanelRouter';
import { LessonBenchRail } from './components/LessonBenchRail';
import type { LessonPackage } from './service/qa/lessonBench/lessonPackage';
import { GeneratingScreen } from './components/GeneratingScreen';
import { GenerationErrorScreen } from './components/GenerationErrorScreen';
import { DailyLessonPlan } from './DailyLessonPlan';
import { SessionRibbon } from './components/SessionRibbon';
import { fetchDailySessionPlan, localPlanDate, markSessionBlockComplete, markSessionBlockStarted, prettySubject, type DailySessionPlan, type LessonBlock } from '@/lib/sessionPlanAPI';
import SessionBreakScreen from './components/SessionBreakScreen';
import { recordPlayDay } from './service/manifest/preschool-play/playDayProgress';
import { StudentProvider, useStudent } from './contexts/StudentContext';
import { EndOfPlayNote } from './components/PlayNoteCard';
import { finishPlayNote } from './service/manifest/preschool-play/playNotes';
import StudentBadge from './components/StudentBadge';
import { SaveProgressPrompt } from './components/SaveProgressPrompt';
import { LuminaMark } from './ui';


export interface AppProps {
  /** Topic handed in from the landing page (`/lumina?topic=…`) — auto-starts a lesson on mount. */
  initialTopic?: string;
  /** Grade band handed in alongside the topic. */
  initialGrade?: GradeLevel;
}

export default function App({ initialTopic, initialGrade }: AppProps = {}) {
  return (
    <StudentProvider>
      <ChildsApp initialTopic={initialTopic} initialGrade={initialGrade} />
    </StudentProvider>
  );
}

/** A grown-up switching to another child starts the app fresh: no lesson, plan or score of the last child stays. */
function ChildsApp({ initialTopic, initialGrade }: AppProps) {
  const { switches } = useStudent();
  return <LuminaApp key={switches} {...(switches === 0 ? { initialTopic, initialGrade } : {})} />;
}

function LuminaApp({ initialTopic, initialGrade }: AppProps) {
  // Student identity — resolved once by StudentProvider, never a literal.
  // `ready` gates student-scoped data surfaces so they never fetch (and cache)
  // the fallback student's data while the profile is still in flight.
  const { studentId, isAnonymous, ready: studentReady, child } = useStudent();

  // Core lesson pipeline (brief → manifest → exhibit), personalized per student
  const { phase, brief, exhibit, progress, generate, reset: resetSession } = useExhibitSession(studentId, child?.reads);

  const [topic, setTopic] = useState(initialTopic ?? '');
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>(initialGrade ?? 'elementary');

  // A child with a play level opens on their play days. Once: after that the grade is the grown-up's to change.
  const gradeSetRef = useRef(!!initialGrade || !!initialTopic);
  const playStart = child?.play_start;
  useEffect(() => {
    if (!playStart || gradeSetRef.current) return;
    gradeSetRef.current = true;
    setGradeLevel('preschool');
  }, [playStart]);
  const handleGradeChange = useCallback((grade: GradeLevel) => { gradeSetRef.current = true; setGradeLevel(grade); }, []);

  // Single panel state replaces 17 individual booleans
  const [activePanel, setActivePanel] = useState<string | null>(null);

  // The home screen's Practice mode opens a Pulse session.
  const handleStartPractice = useCallback(() => setActivePanel('pulse'), []);

  // Last generate request — lets the error screen retry without losing
  // session or curriculum state.
  const lastGenerateRef = useRef<GenerateOptions | null>(null);
  const startGenerate = useCallback((options: GenerateOptions) => {
    lastGenerateRef.current = options;
    void generate(options);
  }, [generate]);

  // Lesson Bench: a dropped package replays through the same launch verb.
  const handleReplayPackage = useCallback((pkg: LessonPackage) => {
    startGenerate({ topic: pkg.manifest.topic, gradeLevel, replay: pkg });
  }, [startGenerate, gradeLevel]);

  // Topic handed in from the landing page (`/lumina?topic=…`) → start the
  // lesson straight away, exactly once, skipping the home screen.
  const handoffStarted = useRef(false);
  useEffect(() => {
    if (handoffStarted.current) return;
    const handoff = initialTopic?.trim();
    if (!handoff) return;
    handoffStarted.current = true;
    startGenerate({ topic: handoff, gradeLevel: initialGrade ?? gradeLevel });
  }, [initialTopic, initialGrade, gradeLevel, startGenerate]);

  // Every phase change lands at the top. This used to fire only on GENERATING,
  // which is the one phase that doesn't need it — the generating screen GROWS
  // as it works (objectives, per-primitive build rows, thinking log), so by the
  // time the exhibit mounts the window is usually scrolled well down, and the
  // lesson rendered underneath it. 'auto', not 'smooth': a smooth scroll is an
  // interruptible animation that any wheel/touch input cancels mid-flight.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [phase]);

  // Drawer State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedDetailItem, setSelectedDetailItem] = useState<string | null>(null);

  // "Sign up to save" on-ramp — shown once to anonymous visitors at the first
  // real signal of progress (a competency update), then suppressed for the
  // rest of the browser session once resolved so it never nags.
  const [showSavePrompt, setShowSavePrompt] = useState(false);
  const savePromptResolvedRef = useRef(false);

  const maybeOfferSaveProgress = useCallback(() => {
    if (!isAnonymous || savePromptResolvedRef.current) return;
    const dismissed =
      typeof window !== 'undefined' &&
      window.sessionStorage.getItem('lumina:savePromptDismissed') === '1';
    if (dismissed) {
      savePromptResolvedRef.current = true;
      return;
    }
    savePromptResolvedRef.current = true;
    setShowSavePrompt(true);
  }, [isAnonymous]);

  const handleDismissSavePrompt = useCallback(() => {
    setShowSavePrompt(false);
    savePromptResolvedRef.current = true;
    try {
      window.sessionStorage.setItem('lumina:savePromptDismissed', '1');
    } catch {
      /* sessionStorage unavailable (private mode) — dismiss for this mount only */
    }
  }, []);

  // Curriculum context (set when lesson initiated from CurriculumBrowser)
  const [curriculumContext, setCurriculumContext] = useState<CurriculumContext | null>(null);

  // Daily session driver state
  const [sessionStats, setSessionStats] = useState<{ total: number; completed: number } | null>(null);
  // Panel to return to after an exhibit launched from a session block
  const [sessionReturn, setSessionReturn] = useState<string | null>(null);
  // Completed block IDs — lifted out of DailyLessonPlan to persist across remounts
  const [sessionCompletedBlocks, setSessionCompletedBlocks] = useState<Set<string>>(new Set());
  // Block currently being exhibited (for header tracker)
  const [sessionCurrentBlock, setSessionCurrentBlock] = useState<LessonBlock | null>(null);
  // Count of evaluation results received during current exhibit block
  const [sessionEvalCount, setSessionEvalCount] = useState(0);
  // When the current block was launched — the "since" for the break screen's
  // evidence recap (before/after IRT deltas are derived server-side from it)
  const [sessionBlockStartedAt, setSessionBlockStartedAt] = useState<string | null>(null);
  // Per-block results: block_id → { evalCount, scoreSum } (for showing results on completed blocks)
  const [sessionBlockResults, setSessionBlockResults] = useState<
    Record<string, { evalCount: number; scoreSum: number }>
  >({});
  // Full session plan — lifted to App to prevent re-fetch from clobbering block IDs
  const [sessionPlan, setSessionPlan] = useState<DailySessionPlan | null>(null);
  const [sessionPlanLoading, setSessionPlanLoading] = useState(false);
  // Convenience: block list derived from plan
  const sessionBlocks = sessionPlan?.blocks ?? [];
  // Session sub-phase: null = normal, 'break' = showing break/transition screen
  const [sessionPhase, setSessionPhase] = useState<'break' | null>(null);
  // Free-form hero lessons that produced evidence today ("detours") — their
  // submissions already attribute server-side; the ribbon just says so.
  const [detourTopics, setDetourTopics] = useState<Set<string>>(new Set());

  // Adopt a fetched plan: seed completion from the server-persisted set
  // (merged with any optimistic completions from this visit) and derive the
  // header stats. Shared by the home-screen fetch and the drawer's refresh.
  const adoptPlan = useCallback((plan: DailySessionPlan) => {
    setSessionPlan(plan);
    const merged = new Set(plan.completed_block_ids ?? []);
    sessionCompletedBlocks.forEach(id => merged.add(id));
    setSessionCompletedBlocks(merged);
    const inPlan = new Set(plan.blocks.map(b => b.block_id));
    setSessionStats({
      total: plan.blocks.length,
      completed: Array.from(merged).filter(id => inPlan.has(id)).length,
    });
  }, [sessionCompletedBlocks]);

  // Today's Session is ambient home state: fetch the plan once the student
  // identity is real (never for the anonymous fallback), so the ribbon under
  // the hero is live without any navigation.
  const planFetchStartedRef = useRef(false);
  useEffect(() => {
    if (!studentReady || isAnonymous || planFetchStartedRef.current) return;
    planFetchStartedRef.current = true;
    setSessionPlanLoading(true);
    fetchDailySessionPlan(studentId)
      .then(adoptPlan)
      .catch(err => console.warn('[Session] Home plan fetch failed:', err))
      .finally(() => setSessionPlanLoading(false));
  }, [studentReady, isAnonymous, studentId, adoptPlan]);

  // A tab left open overnight still holds yesterday's plan. When the page
  // comes back into view on a new day, fetch the new day's plan.
  const planDate = sessionPlan?.date;
  useEffect(() => {
    if (!planDate) return;
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || localPlanDate() === planDate) return;
      fetchDailySessionPlan(studentId)
        .then(plan => {
          setSessionCompletedBlocks(new Set(plan.completed_block_ids ?? []));
          setSessionPlan(plan);
          const inPlan = new Set(plan.blocks.map(b => b.block_id));
          setSessionStats({
            total: plan.blocks.length,
            completed: (plan.completed_block_ids ?? []).filter(id => inPlan.has(id)).length,
          });
        })
        .catch(err => console.warn('[Session] New-day plan fetch failed:', err));
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [planDate, studentId]);

  // Handle curriculum browser selection
  const handleCurriculumSelect = useCallback((topicString: string, grade?: GradeLevel, curriculum?: CurriculumContext) => {
    if (grade) {
      setGradeLevel(grade);
    }
    setCurriculumContext(curriculum ?? null);
    setTopic(topicString);
    // Single known subskill → the personalization step keys straight into β,
    // skipping the embedding sweep that would otherwise re-derive it.
    startGenerate({ topic: topicString, gradeLevel: grade || gradeLevel, curriculumContext: curriculum });
  }, [startGenerate, gradeLevel]);

  // Handle lesson group launch from IdleScreen
  const handleLaunchGroupLesson = useCallback((params: {
    topic: string;
    gradeLevel: GradeLevel;
    preBuiltObjectives: Array<{
      id: string; text: string; verb: string; icon: string;
      subskillId?: string; skillId?: string; grade?: string;
    }>;
    curriculum: CurriculumContext;
  }) => {
    setTopic(params.topic);
    setGradeLevel(params.gradeLevel);
    setCurriculumContext(params.curriculum);
    startGenerate({ topic: params.topic, gradeLevel: params.gradeLevel, preBuiltObjectives: params.preBuiltObjectives });
  }, [startGenerate]);

  const reset = () => {
    resetSession();
    setTopic('');
    setCurriculumContext(null);
    setSessionPhase(null);
    const returnPanel = sessionReturn;
    setSessionReturn(null);
    setSessionCurrentBlock(null);
    setSessionEvalCount(0);
    // Session plan state is ambient home state now (the ribbon) — it is
    // never cleared by navigation, only replaced by a fresh fetch. A block
    // launched from the ribbon "returns to session" = returns home.
    setActivePanel(returnPanel === 'daily-session' ? null : returnPanel);
  };

  const handleBackFromPanel = useCallback(() => {
    setActivePanel(null);
  }, []);

  const handleBlockStart = useCallback((block: LessonBlock) => {
    setSessionCurrentBlock(block);
    setSessionEvalCount(0);
    setSessionBlockStartedAt(new Date().toISOString());
    setSessionReturn('daily-session');

    // Time ledger: stamp the launch so completed_at − start yields an
    // OBSERVED block duration. Fire-and-forget — never block the launch.
    void markSessionBlockStarted(studentId, block.block_id, sessionPlan?.date)
      .catch(err => console.warn('[Session] Failed to persist block start:', err));

    // Set curriculum context from block data so EvaluationProvider passes real
    // subskill IDs to the backend instead of falling back to primitive-type defaults.
    // Uses the first subskill; per-primitive attribution (DL-010) is a later enhancement.
    const firstSubskill = block.subskills[0];
    if (firstSubskill) {
      const subskillId = firstSubskill.subskill_id;
      // Prefer the curriculum-resolved parent skill carried on the block;
      // dot-trimming remains only as a fallback for plans fetched before
      // skill_id was added to the payload.
      const lastDot = subskillId.lastIndexOf('.');
      const skillId = firstSubskill.skill_id
        || (lastDot > 0 ? subskillId.substring(0, lastDot) : subskillId);
      setCurriculumContext({ subject: block.subject, skillId, subskillId });
    } else {
      setCurriculumContext(null);
    }

    // Grade of record from the plan doc ('K'|'1'..'12') — the generation
    // grade comes from HERE, not the home screen's band selector (which
    // defaults to 'elementary' and was serving grade 1-5 briefs/manifests
    // to a K student). Plans persisted before the field existed carry none;
    // the UI band remains the fallback.
    const planGrade = sessionPlan?.grade_level || undefined;
    const bandFromGrade = (g?: string): GradeLevel => {
      if (!g) return gradeLevel;
      const s = g.toLowerCase().trim();
      if (s.includes('pre')) return 'preschool';
      if (s === 'k' || s.includes('kinder')) return 'kindergarten';
      const n = parseInt(s, 10);
      if (!isNaN(n)) return n <= 5 ? 'elementary' : n <= 8 ? 'middle-school' : 'high-school';
      return gradeLevel;
    };

    // Generate against the block's own subskills, not just a topic string —
    // they ride the existing preBuiltObjectives path so the manifest targets
    // what the block actually teaches.
    const preBuiltObjectives = block.subskills.length > 0
      ? block.subskills.map(ss => ({
          id: ss.subskill_id,
          text: ss.subskill_name,
          label: ss.parent_label || undefined,
          verb: ss.bloom_phase.charAt(0).toUpperCase() + ss.bloom_phase.slice(1),
          icon: '🎯',
          // Carry the real IDs so personalization keys into β per subskill
          // instead of re-deriving each via embedding retrieval.
          subskillId: ss.subskill_id,
          skillId: ss.skill_id
            || (ss.subskill_id.lastIndexOf('.') > 0
                ? ss.subskill_id.substring(0, ss.subskill_id.lastIndexOf('.'))
                : ss.subskill_id),
          // Canonical curriculum grade → generators read it as ctx.grade
          // (the ONLY grade parser is normalizeObjectiveGrade downstream).
          grade: planGrade,
        }))
      : undefined;

    // Mid-session continuity for the curator brief: hand off from the block
    // the student JUST finished, not from yesterday's persona facts. In the
    // break→continue flow the closure's sessionCurrentBlock is still the
    // just-finished block; after a mid-day return it's null, so fall back to
    // the nearest preceding completed block in plan order.
    const typeNoun: Record<string, string> = {
      lesson: 'lesson',
      practice: 'practice block',
      pulse: 'Daily Pulse check',
    };
    const blockIdx = sessionBlocks.findIndex(b => b.block_id === block.block_id);
    const justFinished =
      (sessionCurrentBlock
        && sessionCurrentBlock.block_id !== block.block_id
        && sessionCompletedBlocks.has(sessionCurrentBlock.block_id))
        ? sessionCurrentBlock
        : [...sessionBlocks.slice(0, Math.max(blockIdx, 0))]
            .reverse()
            .find(b => sessionCompletedBlocks.has(b.block_id)) ?? null;
    const sessionHandoff = justFinished
      ? `finished a ${prettySubject(justFinished.subject)} ${typeNoun[justFinished.type] ?? 'block'}`
        + (justFinished.type === 'pulse' ? '' : ` on "${justFinished.title}"`)
        + (blockIdx >= 0 ? ` (now starting block ${blockIdx + 1} of ${sessionBlocks.length} today)` : '')
      : undefined;

    // Pulse blocks are measurement, not lessons: sessionShape 'pulse' skips
    // the narrative brief + manifest LLM entirely (code-built quick check).
    // Their topic stays subject-neutral — a pulse beat can span subjects, and
    // the subskill scope rides on the objectives, not the topic string.
    // The topic string reaches the student (exhibit title) AND the model
    // prompts — always the pretty subject name, never a raw graph key like
    // "SOCIAL_STUDIES". curriculumContext keeps the raw spelling: it is an
    // attribution key, not display text.
    const isPulse = block.type === 'pulse';
    startGenerate({
      topic: isPulse
        ? 'Daily Pulse — quick skill check'
        : `${prettySubject(block.subject)}: ${block.title}`,
      gradeLevel: bandFromGrade(planGrade),
      preBuiltObjectives,
      sessionShape: isPulse ? 'pulse' : 'lesson',
      sessionHandoff,
    });
  }, [startGenerate, gradeLevel, studentId, sessionPlan, sessionBlocks, sessionCurrentBlock, sessionCompletedBlocks]);

  // Derived: next block in session (for break screen preview)
  const currentBlockIndex = sessionCurrentBlock
    ? sessionBlocks.findIndex(b => b.block_id === sessionCurrentBlock.block_id)
    : -1;
  const nextSessionBlock = currentBlockIndex >= 0 && currentBlockIndex < sessionBlocks.length - 1
    ? sessionBlocks[currentBlockIndex + 1]
    : null;

  // Transition from exhibit completion → break screen
  const handleExhibitComplete = useCallback(() => {
    // Completion is recorded here — when the student finishes the exhibit —
    // not at block launch. Abandoned blocks stay incomplete.
    if (sessionCurrentBlock && !sessionCompletedBlocks.has(sessionCurrentBlock.block_id)) {
      setSessionCompletedBlocks(prev => new Set(prev).add(sessionCurrentBlock.block_id));
      setSessionStats(prev => prev ? { ...prev, completed: prev.completed + 1 } : prev);
      // Persist onto today's plan doc so progress survives backing out,
      // reloads, and device switches. Local state is already optimistic.
      void markSessionBlockComplete(studentId, sessionCurrentBlock.block_id, sessionPlan?.date)
        .catch(err => console.warn('[Session] Failed to persist block completion:', err));
    }
    resetSession();
    setTopic('');
    setCurriculumContext(null);
    setSessionPhase('break');
    // Session tracking state preserved: sessionReturn, sessionCurrentBlock, sessionEvalCount, sessionStats, sessionCompletedBlocks
  }, [resetSession, sessionCurrentBlock, sessionCompletedBlocks, studentId, sessionPlan]);

  // Break screen → start next block
  const handleBreakContinue = useCallback(() => {
    setSessionPhase(null);
    if (nextSessionBlock) {
      handleBlockStart(nextSessionBlock);
    }
  }, [nextSessionBlock, handleBlockStart]);

  // Break screen → finish session (last block). Lands back on home, where
  // the ribbon's done-state celebrates INTO exploration under the hero.
  const handleSessionFinish = useCallback(() => {
    setSessionPhase(null);
    setSessionReturn(null);
    setSessionCurrentBlock(null);
    setSessionEvalCount(0);
    setActivePanel(null);
  }, []);

  const handleDetailItemClick = (item: string) => {
      setSelectedDetailItem(item);
      setIsDrawerOpen(true);
  };


  return (
    <div className="relative min-h-screen overflow-x-hidden selection:bg-blue-500/30">

      {/* Detail Drawer for Table Items & Feature Terms */}
      <DetailDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        contextTopic={exhibit?.topic || ''}
        itemName={selectedDetailItem}
      />

      {/* Dynamic Background */}
      <GenerativeBackground
        color={exhibit?.cards[0]?.themeColor || '#475569'}
        intensity={0.3}
      />

      {/* Header */}
      <header className="fixed top-0 left-0 w-full px-6 py-4 z-50 flex justify-between items-center bg-slate-900/80 backdrop-blur-md border-b border-white/5">
        <div className="flex items-center gap-2.5 cursor-pointer" onClick={reset}>
             {/* Aurora Core brand mark — fills as the daily session progresses */}
             <LuminaMark
               size={32}
               progress={
                 sessionStats && sessionStats.total > 0
                   ? Math.round((sessionStats.completed / sessionStats.total) * 100)
                   : undefined
               }
             />
             <span className="text-xl font-bold tracking-tight text-white">Lumina <span className="text-slate-500 font-light">Exhibits</span></span>
        </div>
        <div className="flex items-center gap-4 text-xs md:text-sm font-mono text-slate-400">
            {phase === GameState.IDLE && activePanel === null && !sessionPhase && (
              <GradeLevelSelector
                value={gradeLevel}
                onChange={handleGradeChange}
                variant="compact"
              />
            )}
            {/* Signed-in student identity + user menu (progress, sign out) */}
            <StudentBadge onOpenActivity={() => setActivePanel('my-activity')} />
            {/* Exhibit tracker — shown during an exhibit launched from a session block.
                completed excludes the in-flight block, so the dot at index
                `completed` is the one currently being worked. */}
            {phase === GameState.PLAYING && sessionReturn === 'daily-session' && sessionCurrentBlock && (
              <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
                {sessionStats && sessionStats.total > 0 && (
                  <div className="flex items-center gap-1">
                    {Array.from({ length: sessionStats.total }).map((_, i) => (
                      <div
                        key={i}
                        className={`rounded-full transition-all duration-300 ${
                          i < sessionStats.completed
                            ? 'w-2 h-2 bg-cyan-400'
                            : i === sessionStats.completed
                            ? 'w-2.5 h-2.5 bg-cyan-400/50 animate-pulse'
                            : 'w-2 h-2 bg-white/15'
                        }`}
                      />
                    ))}
                  </div>
                )}
                <span className="text-xs text-slate-300 font-medium max-w-[160px] truncate">
                  {sessionCurrentBlock.title}
                </span>
                {sessionEvalCount > 0 && (
                  <span className="text-xs font-semibold text-emerald-400">{sessionEvalCount} ✓</span>
                )}
              </div>
            )}
            {phase === GameState.PLAYING && (
                <button onClick={reset} className="hover:text-white transition-colors">
                   {sessionReturn ? '← Return to Session' : '← New Topic'}
                </button>
            )}
            {activePanel && (
                <button onClick={handleBackFromPanel} className="hover:text-white transition-colors">
                   ← Back
                </button>
            )}
        </div>
      </header>

      <main className="relative z-10 container mx-auto px-4 min-h-screen flex flex-col pt-24 pb-12">

        {/* IDLE STATE — Home Screen. Today's Session rides along as the
            ribbon under the hero (ambient state, one tap to launch). */}
        {phase === GameState.IDLE && activePanel === null && !sessionPhase && (
          <IdleScreen
            topic={topic}
            onTopicChange={setTopic}
            gradeLevel={gradeLevel}
            onGenerate={startGenerate}
            onStartPractice={handleStartPractice}
            onCurriculumSelect={handleCurriculumSelect}
            onLaunchGroupLesson={handleLaunchGroupLesson}
            onNavigate={setActivePanel}
            sessionRibbon={
              studentReady && !isAnonymous ? (
                <SessionRibbon
                  plan={sessionPlan}
                  loading={sessionPlanLoading}
                  completedBlockIds={sessionCompletedBlocks}
                  detourCount={detourTopics.size}
                  onContinue={handleBlockStart}
                >
                  <DailyLessonPlan
                    studentId={studentId}
                    completedBlockIds={sessionCompletedBlocks}
                    blockResults={sessionBlockResults}
                    initialPlan={sessionPlan}
                    onPlanLoaded={adoptPlan}
                    onBlockStart={handleBlockStart}
                    embedded
                  />
                </SessionRibbon>
              ) : null
            }
          />
        )}

        {/* DEV PANELS — testers, dashboards, labs (everything except the student flow) */}
        {phase === GameState.IDLE && activePanel !== null && (
          <DevPanelRouter
            activePanel={activePanel}
            gradeLevel={gradeLevel}
            onBack={handleBackFromPanel}
            onNavigate={setActivePanel}
            onReplay={handleReplayPackage}
          />
        )}

        {/* SESSION BREAK SCREEN — between blocks */}
        {phase === GameState.IDLE && sessionPhase === 'break' && sessionCurrentBlock && (
          <SessionBreakScreen
            completedBlock={sessionCurrentBlock}
            nextBlock={nextSessionBlock}
            stats={sessionStats}
            blocks={sessionBlocks}
            completedBlockIds={sessionCompletedBlocks}
            evalCount={sessionEvalCount}
            studentId={studentId}
            blockStartedAt={sessionBlockStartedAt}
            onContinue={handleBreakContinue}
            onFinish={handleSessionFinish}
          />
        )}

        {/* GENERATING STATE */}
        {phase === GameState.GENERATING && (
          <GeneratingScreen progress={progress} brief={brief} gradeLevel={gradeLevel} />
        )}

        {/* ERROR STATE — retry preserves session/curriculum state */}
        {phase === GameState.ERROR && (
          <GenerationErrorScreen
            topic={lastGenerateRef.current?.topic ?? topic}
            canRetry={lastGenerateRef.current !== null}
            backLabel={sessionReturn ? 'Return to Session' : 'Back to Home'}
            onRetry={() => {
              if (lastGenerateRef.current) {
                void generate(lastGenerateRef.current);
              }
            }}
            onBack={reset}
          />
        )}

        {/* LESSON BENCH RAIL — renders nothing unless a package is being replayed */}
        {phase === GameState.PLAYING && exhibit && <LessonBenchRail />}

        {/* EXHIBIT STATE */}
        {phase === GameState.PLAYING && exhibit && (
          <LessonScreen
            exhibit={exhibit}
            studentId={studentId}
            gradeLevel={gradeLevel}
            curriculumContext={curriculumContext}
            sessionReturn={sessionReturn}
            sessionCurrentBlock={sessionCurrentBlock}
            sessionEvalCount={sessionEvalCount}
            onCompetencyUpdate={(updates) => {
              console.log('Competency updates:', updates);
              // Anonymous visitor just earned real progress that's being
              // attributed to the shared fallback student — invite them to
              // claim it with a free account before it's lost.
              maybeOfferSaveProgress();
              if (sessionReturn) {
                setSessionEvalCount(prev => prev + 1);
                if (sessionCurrentBlock && updates.length > 0) {
                  const avgScore = updates.reduce((sum, u) => sum + u.averageScore, 0) / updates.length;
                  setSessionBlockResults(prev => {
                    const blockId = sessionCurrentBlock!.block_id;
                    const existing = prev[blockId] ?? { evalCount: 0, scoreSum: 0 };
                    return {
                      ...prev,
                      [blockId]: {
                        evalCount: existing.evalCount + 1,
                        scoreSum: existing.scoreSum + avgScore,
                      },
                    };
                  });
                }
              } else if (sessionPlan && exhibit?.topic) {
                // Evidence from a free-form hero lesson while today's session
                // exists = a detour. It already attributes server-side; the
                // ribbon celebrates it ("detour · counted") instead of
                // treating curiosity as off-plan.
                setDetourTopics(prev =>
                  prev.has(exhibit.topic) ? prev : new Set(prev).add(exhibit.topic),
                );
              }
            }}
            onDetailItemClick={handleDetailItemClick}
            onExhibitComplete={handleExhibitComplete}
            onStageFinished={() => {
              const played = lastGenerateRef.current;
              if (played?.sessionShape === 'play' && played.playDayId) {
                void recordPlayDay(studentId, played.playDayId, 'finished');
                finishPlayNote();
              }
            }}
            stageEnd={<EndOfPlayNote studentId={studentId} />}
            onGenerateRelated={startGenerate}
            onExitLesson={reset}
          />
        )}

      </main>

      {/* Anonymous → account on-ramp. Carries the live topic + grade into signup
          so the visitor resumes this exact lesson, now personalized. */}
      {showSavePrompt && (
        <SaveProgressPrompt
          topic={exhibit?.topic || topic}
          gradeLevel={gradeLevel}
          onDismiss={handleDismissSavePrompt}
        />
      )}

      {/* The Curator now lives inside LessonScreen (CuratorConsole), bound to the
          scaffold-aware lesson session rather than a separate browser-direct one. */}
    </div>
  );
}
