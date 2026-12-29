'use client';

import React from 'react';
import type { ExhibitData, ManifestItem, OrderedComponent } from '../types';
import type { GradeLevel } from './GradeLevelSelector';
import type { CurriculumContext } from './CurriculumBrowser';
import type { LessonBlock } from '@/lib/sessionPlanAPI';
import type { GenerateOptions } from '../hooks/useExhibitSession';
import { ManifestOrderRenderer, OrderedSection } from './ManifestOrderRenderer';
import { KindergartenStage } from './KindergartenStage';
import { TutorSession, directorWanted } from './director/TutorSession';
import { BetaTutorSession } from './director/BetaTutorSession';
import { resolveKindergartenStage, useKindergartenOverride } from '../utils/kindergartenMode';
import { CuratorCompanion } from './CuratorCompanion';
import { EvaluationProvider } from '../evaluation';
import type { CompetencyUpdateSuggestion } from '../evaluation';
import { EvaluationResultsIndicator } from './EvaluationResultsIndicator';
import { ExhibitProvider } from '../contexts/ExhibitContext';
import { useLuminaAIContext } from '@/contexts/LuminaAIContext';
import type { LessonConnectionInfo } from '@/contexts/LuminaAIContext';
import ExhibitCompleteFooter from './ExhibitCompleteFooter';
import { LessonEnding } from './LessonEnding';
import { LessonSummary } from './LessonSummary';
import { LessonExitConfirmModal } from './LessonExitConfirmModal';
import { useLessonExitGuard } from '../hooks/useLessonExitGuard';
import { getRemediationLabels } from '../service/manifest/remediationTrace';

import { LessonWorkspaceProvider, useLessonWorkspace, workspaceConnectionInfo } from './live-activity/LessonWorkspace';

// Bootstraps the lesson-mode AI session when the exhibit mounts.
// Must be rendered inside LuminaAIProvider + ExhibitProvider.
const LessonAIBootstrap: React.FC<{
  exhibit: ExhibitData;
  gradeLevel: string;
  /** The lesson director runs the lesson: Pip only says its lines. */
  director: boolean;
}> = ({ exhibit, gradeLevel, director }) => {
  const aiContext = useLuminaAIContext();
  const workspace = useLessonWorkspace();
  const hasBootstrappedRef = React.useRef(false);

  React.useEffect(() => {
    if (hasBootstrappedRef.current) return;

    const orderedComponents = exhibit.orderedComponents || [];
    if (orderedComponents.length === 0) return;

    const first = orderedComponents[0];
    const info: LessonConnectionInfo = {
      exhibit_id: exhibit.topic || 'unknown',
      topic: exhibit.topic || 'Learning Activity',
      grade_level: gradeLevel,
      firstPrimitive: {
        primitive_type: first.componentId,
        instance_id: first.instanceId,
        primitive_data: first.data || {},
        exhibit_id: exhibit.topic || 'unknown',
        topic: exhibit.topic,
        grade_level: gradeLevel,
      },
      ...(director ? { director: true } : {}),
    };

    hasBootstrappedRef.current = true;
    aiContext.connectLesson(workspaceConnectionInfo(info, workspace));

    return () => {
      aiContext.disconnect();
      hasBootstrappedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
};

interface LessonScreenProps {
  exhibit: ExhibitData;
  /** The child who is playing: a play canvas's result is saved under them. */
  studentId?: string;
  gradeLevel: GradeLevel;
  curriculumContext: CurriculumContext | null;
  sessionReturn: string | null;
  sessionCurrentBlock: LessonBlock | null;
  sessionEvalCount: number;
  onCompetencyUpdate: (updates: CompetencyUpdateSuggestion[]) => void;
  onDetailItemClick: (item: string) => void;
  onExhibitComplete: () => void;
  /** The child rode the stage past its last section. */
  onStageFinished?: () => void;
  /** Shown under the stage once the child has finished, for the grown-up. */
  stageEnd?: React.ReactNode;
  onGenerateRelated: (options: GenerateOptions) => void;
  onExitLesson: () => void;
}

export const LessonScreen: React.FC<LessonScreenProps> = ({
  exhibit: launchedExhibit,
  studentId,
  gradeLevel,
  curriculumContext,
  sessionReturn,
  sessionCurrentBlock,
  sessionEvalCount,
  onCompetencyUpdate,
  onDetailItemClick,
  onExhibitComplete,
  onStageFinished,
  stageEnd,
  onGenerateRelated,
  onExitLesson,
}) => {
  const { showExitModal, confirmExit, cancelExit } = useLessonExitGuard(true, onExitLesson);

  // The beta tutor session grows the lesson while it runs: each piece the tutor builds joins the exhibit, so the
  // evaluation, workspace and tutor context know it. Every other lesson is the exhibit it launched with.
  const beta = Boolean(launchedExhibit.tutorBeta);
  const [grown, setGrown] = React.useState(launchedExhibit);
  React.useEffect(() => setGrown(launchedExhibit), [launchedExhibit]);
  const exhibit = beta && grown.topic === launchedExhibit.topic ? grown : launchedExhibit;
  const addPiece = React.useCallback((section: OrderedComponent, item: ManifestItem) => setGrown(prev => ({
    ...prev,
    orderedComponents: [...(prev.orderedComponents ?? []), section],
    manifest: prev.manifest ? { ...prev.manifest, layout: [...(prev.manifest.layout ?? []), item] } : prev.manifest,
  })), []);

  // One evaluation session per exhibit. Computed once per exhibit instance so
  // EvaluationProvider's sessionId doesn't churn on every render — downstream
  // attribution/memoization keyed on it would otherwise fragment.
  const sessionId = React.useMemo(() => `exhibit-${Date.now()}`, [launchedExhibit]);
  const remediationLabels = React.useMemo(
    () => getRemediationLabels(exhibit),
    [exhibit],
  );

  // Kindergarten stage mode: pre-reader lessons render on-rails (one section
  // at a time) instead of the scroll layout. The canonical objectiveGrade on
  // the manifest is authoritative over the band selector (which defaults to
  // 'elementary' on the home screen).
  const kOverride = useKindergartenOverride();
  const stageActive = React.useMemo(() => {
    const objectiveGrades = [
      ...(exhibit.manifest?.layout ?? []).map(
        (m) => (m.config as Record<string, unknown> | undefined)?.objectiveGrade as string | undefined,
      ),
      ...(exhibit.introBriefing?.objectives ?? []).map((o) => (o as { grade?: string }).grade),
    ];
    return resolveKindergartenStage(kOverride, gradeLevel, objectiveGrades);
  }, [kOverride, gradeLevel, exhibit]);
  // End-of-lesson chrome (summary / footer / related topics) stays hidden in
  // stage mode until the student rides the rails past the final section.
  const [stageFinished, setStageFinished] = React.useState(false);

  // Parent cards (caregiver blocks, item 12) ride BEHIND the rails on the K
  // stage: the stage skips them and they appear here once the child finishes.
  // The scroll layout renders them inline — assembly already put them last.
  // The lesson director runs every lesson, in either layout, unless switched off (decided once, as the session opens).
  // It used to need the one-at-a-time stage, and the stage was not yet known on the first render, so a lesson ran without it (12-28).
  const [directed] = React.useState(() => beta || directorWanted());
  const lessonTailVisible = !(stageActive || directed) || stageFinished;

  const parentCards = React.useMemo(
    () => (exhibit.orderedComponents || []).filter((c) => c.audience === 'caregiver'),
    [exhibit],
  );

  return (
    <EvaluationProvider
      sessionId={sessionId}
      exhibitId={exhibit.topic || 'unknown'}
      playStudentId={studentId}
      topic={exhibit.topic}
      gradeLevel={gradeLevel}
      curriculumSubject={curriculumContext?.subject ?? exhibit.manifest?.subject}
      curriculumSkillId={curriculumContext?.skillId}
      curriculumSubskillId={curriculumContext?.subskillId}
      localOnly={false}
      onCompetencyUpdate={onCompetencyUpdate}
    >
      <ExhibitProvider
        topic={exhibit.topic}
        objectives={exhibit.introBriefing?.objectives || []}
        manifestItems={exhibit.manifest?.layout || []}
        sections={exhibit.orderedComponents}
      >
        <LessonWorkspaceProvider key={sessionId} exhibit={exhibit} growing={beta}>
          <LessonAIBootstrap exhibit={exhibit} gradeLevel={gradeLevel} director={directed} />
          <div className="w-full animate-fade-in-up">
            {/* Stage mode drops the title block: it's adult chrome a pre-reader
                can't decode — the tutor greeting carries the orientation. */}
            {!stageActive && !directed && (
              <div className="mb-8 text-center">
                <h2 className="text-5xl font-bold text-white tracking-tight">{exhibit.topic}</h2>
                {remediationLabels.length > 0 && (
                  <div className="mt-4 inline-flex max-w-3xl items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-2 text-sm text-cyan-100 backdrop-blur-xl">
                    <span aria-hidden="true">🎯</span>
                    <span>
                      Working on: {remediationLabels.join(' · ')}
                    </span>
                  </div>
                )}
              </div>
            )}

            {beta && exhibit.introBriefing ? (
              // The beta: the tutor builds the lesson a piece at a time as it teaches.
              <BetaTutorSession
                sections={exhibit.orderedComponents || []}
                topic={exhibit.topic || 'Learning Activity'}
                gradeLevel={gradeLevel}
                subject={exhibit.manifest?.subject}
                brief={exhibit.introBriefing}
                objectives={launchedExhibit.tutorBeta?.objectives ?? []}
                plan={launchedExhibit.tutorBeta?.plan}
                learningObservations={launchedExhibit.tutorBeta?.learningObservations}
                learner={launchedExhibit.tutorBeta?.learner}
                onPiece={addPiece}
                onDetailItemClick={onDetailItemClick}
                onFinished={() => { setStageFinished(true); onStageFinished?.(); }}
              />
            ) : directed ? (
              // A sit-down session with Pip: one board that shows what she is talking about, no scrolling page.
              <TutorSession
                sections={exhibit.orderedComponents || []}
                topic={exhibit.topic || 'Learning Activity'}
                gradeLevel={gradeLevel}
                onDetailItemClick={onDetailItemClick}
                onFinished={() => { setStageFinished(true); onStageFinished?.(); }}
              />
            ) : stageActive ? (
              <KindergartenStage
                orderedComponents={exhibit.orderedComponents || []}
                onDetailItemClick={onDetailItemClick}
                onTermClick={onDetailItemClick}
                onFinished={() => { setStageFinished(true); onStageFinished?.(); }}
              />
            ) : (
              <ManifestOrderRenderer
                orderedComponents={exhibit.orderedComponents || []}
                onDetailItemClick={onDetailItemClick}
                onTermClick={onDetailItemClick}
              />
            )}

            {!stageActive && !directed && <EvaluationResultsIndicator />}

            {/* A daily-session block ends on ExhibitCompleteFooter instead, which has its own way on. */}
            {(stageActive || directed) && stageFinished && !(sessionReturn === 'daily-session' && sessionCurrentBlock) && (
              <LessonEnding onwardLabel={sessionReturn ? 'Go back' : 'Pick something new'} onOnward={onExitLesson} />
            )}

            {(stageActive || directed) && stageFinished && stageEnd}

            {(stageActive || directed) && stageFinished && parentCards.length > 0 && (
              <div className="mt-12">
                {parentCards.map((item, i) => (
                  <OrderedSection
                    key={item.instanceId}
                    item={item}
                    index={i}
                    onDetailItemClick={onDetailItemClick}
                    onTermClick={onDetailItemClick}
                  />
                ))}
              </div>
            )}

            {/* Standalone Learn lessons: end-of-lesson "skills you demonstrated"
                summary, built from the backend's resolved curriculum mapping.
                Session blocks get the ExhibitCompleteFooter flow instead. */}
            {!sessionReturn && lessonTailVisible && <LessonSummary />}

            {lessonTailVisible && sessionReturn === 'daily-session' && sessionCurrentBlock && (
              <ExhibitCompleteFooter
                block={sessionCurrentBlock}
                evalCount={sessionEvalCount}
                onContinue={onExhibitComplete}
              />
            )}

            {!sessionReturn && lessonTailVisible && exhibit.relatedTopics && exhibit.relatedTopics.length > 0 && (
              <div className="mt-24 mb-12 max-w-5xl mx-auto">
                <div className="flex items-center gap-4 mb-8">
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent to-slate-700"></div>
                  <span className="text-slate-400 text-sm font-mono uppercase tracking-widest">
                    Related Exhibits
                  </span>
                  <div className="h-px flex-1 bg-gradient-to-l from-transparent to-slate-700"></div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {exhibit.relatedTopics.map((item, i) => (
                    <button
                      key={i}
                      onClick={() => onGenerateRelated({ topic: item.topic, gradeLevel })}
                      className="group relative p-6 flex flex-col h-full rounded-2xl bg-gradient-to-b from-slate-800/50 to-slate-900/50 border border-white/5 hover:border-blue-500/30 transition-all duration-500 hover:-translate-y-2 overflow-hidden text-left"
                    >
                      <div className="absolute inset-0 bg-blue-500/0 group-hover:bg-blue-500/5 transition-colors duration-500"></div>
                      <div className="relative z-10 flex-1">
                        <div className="flex justify-between items-start mb-3">
                          <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded bg-white/5 text-slate-400 group-hover:text-white group-hover:bg-white/10 transition-colors">
                            {item.category}
                          </span>
                          <span className="text-xs text-slate-600 font-mono group-hover:text-blue-400 transition-colors">
                            0{i + 1}
                          </span>
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2 group-hover:text-blue-200 transition-colors">
                          {item.title}
                        </h3>
                        <p className="text-sm text-slate-400 leading-relaxed">{item.teaser}</p>
                      </div>
                      <div className="relative z-10 mt-4 flex items-center text-xs font-bold text-blue-500/70 uppercase tracking-wider group-hover:text-blue-400 transition-colors">
                        <span>Enter Portal</span>
                        <svg
                          className="w-4 h-4 ml-2 transform group-hover:translate-x-1 transition-transform"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M17 8l4 4m0 0l-4 4m4-4H3"
                          />
                        </svg>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {showExitModal && (
            <LessonExitConfirmModal onCancel={cancelExit} onConfirm={confirmExit} />
          )}

          {/* Live generative-UI tutor. Binds to the lesson session opened by
              LessonAIBootstrap; surfaces primitive-aware next-step buttons.
              CuratorCompanion is the K-5-native embodied face (Pip); CuratorConsole
              remains the chat-panel variant for reference/older-grade fallback. */}
          <CuratorCompanion barOnly={directed} />
        </LessonWorkspaceProvider>
      </ExhibitProvider>
    </EvaluationProvider>
  );
};
