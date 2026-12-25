'use client';

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  type ReactNode,
} from 'react';
import type {
  PrimitiveEvaluationResult,
  SessionEvaluationSummary,
  QueuedEvaluation,
  EvaluationStatus,
  CompetencyUpdateSuggestion,
  DemonstratedSkill,
  SessionEngagement,
} from '../types';
import { childKey } from '@/lib/activeChild';
import { submitEvaluationToBackend } from '../api/evaluationApi';
import { notePlayCanvasResult } from '../../service/manifest/preschool-play/playDayProgress';
import { captureMisconception } from '../diagnosis/captureMisconception';
import { captureLearningObservation } from '../diagnosis/captureLearningObservation';
import { captureAttemptNote } from '../diagnosis/captureAttemptNote';
import type { CaptureStatus } from '../diagnosis/captureMisconception';

// =============================================================================
// Context Types
// =============================================================================

export interface EvaluationContextType {
  captureStatuses?: Record<string, CaptureStatus>;
  learningCaptureStatuses?: Record<string, CaptureStatus>;
  // Session info
  sessionId: string;
  exhibitId?: string;
  studentId?: string;

  // Lesson context for curriculum mapping
  topic?: string;
  gradeLevel?: string;

  // Direct curriculum IDs (when lesson initiated from CurriculumBrowser)
  curriculumSubject?: string;
  curriculumSkillId?: string;
  curriculumSubskillId?: string;

  // Submission
  submitEvaluation: (result: PrimitiveEvaluationResult) => Promise<void>;

  // State
  pendingSubmissions: QueuedEvaluation[];
  /** Results the server has saved. */
  submittedResults: PrimitiveEvaluationResult[];
  /** Every result of this lesson, saved or not. What the child sees goes by this, so a failed save never holds them up. */
  finishedResults: PrimitiveEvaluationResult[];
  failedSubmissions: QueuedEvaluation[];

  // Status
  isOnline: boolean;
  isSyncing: boolean;

  // Batch operations
  getSessionSummary: () => SessionEvaluationSummary;
  flushToBackend: () => Promise<void>;
  retryFailed: () => Promise<void>;

  // Competency suggestions (populated after backend response)
  competencyUpdates: CompetencyUpdateSuggestion[];

  // Curriculum skills the student demonstrated this lesson (one per resolved
  // subskill, best attempt kept). Backs the per-primitive "See what you
  // demonstrated" accordion.
  demonstratedSkills: DemonstratedSkill[];

  // Append-only record of every confident skill resolution (one per submission,
  // never deduped). Preserves the multiplicity demonstratedSkills collapses, so
  // the lesson summary can show "3 activities contributed to this skill".
  demonstratedSkillLog: DemonstratedSkill[];

  // Running XP / level / streak for this session — backs the summary banner.
  sessionEngagement: SessionEngagement;
}

const EvaluationContext = createContext<EvaluationContextType | null>(null);

// =============================================================================
// Local Storage Keys
// =============================================================================

const STORAGE_KEY_PENDING = 'lumina_evaluation_pending';
const STORAGE_KEY_FAILED = 'lumina_evaluation_failed';

// =============================================================================
// Provider Props
// =============================================================================

export interface EvaluationProviderProps {
  children: ReactNode;
  sessionId?: string;
  exhibitId?: string;
  studentId?: string;

  /**
   * The child whose play results are kept (`notePlayCanvasResult`). Apart from `studentId`, which also turns on the
   * learning-observation capture (a model call) and the summary's progress.
   */
  playStudentId?: string;

  /** Lesson topic for curriculum mapping */
  topic?: string;

  /** Grade level for curriculum mapping */
  gradeLevel?: string;

  /** Direct curriculum subject (e.g. "Reading") — skips AI mapping when set */
  curriculumSubject?: string;

  /** Direct curriculum skill ID (e.g. "RF.K.2") */
  curriculumSkillId?: string;

  /** Direct curriculum subskill ID (e.g. "RF.K.2.C") */
  curriculumSubskillId?: string;

  /** Maximum retries for failed submissions */
  maxRetries?: number;

  /** Delay between retry attempts (ms) */
  retryDelay?: number;

  /** Auto-flush interval (ms). Set to 0 to disable. */
  autoFlushInterval?: number;

  /** Whether to persist pending evaluations to localStorage */
  persistToStorage?: boolean;

  /** Callback when competency updates are received */
  onCompetencyUpdate?: (updates: CompetencyUpdateSuggestion[]) => void;

  /** If true, skip backend submission and keep results local only */
  localOnly?: boolean;
}

// =============================================================================
// Provider Implementation
// =============================================================================

export function EvaluationProvider({
  children,
  sessionId: providedSessionId,
  exhibitId,
  studentId,
  playStudentId,
  topic,
  gradeLevel,
  curriculumSubject,
  curriculumSkillId,
  curriculumSubskillId,
  maxRetries = 3,
  retryDelay = 2000,
  autoFlushInterval = 30000, // 30 seconds
  persistToStorage = true,
  onCompetencyUpdate,
  localOnly = false,
}: EvaluationProviderProps) {
  const [captureStatuses, setCaptureStatuses] = useState<Record<string, CaptureStatus>>({});
  const [learningCaptureStatuses, setLearningCaptureStatuses] = useState<Record<string, CaptureStatus>>({});
  // Generate session ID if not provided
  const [sessionId] = useState(() => {
    if (providedSessionId) return providedSessionId;
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return `session-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  });

  // State
  const [pendingSubmissions, setPendingSubmissions] = useState<QueuedEvaluation[]>([]);
  const [submittedResults, setSubmittedResults] = useState<PrimitiveEvaluationResult[]>([]);
  const [finishedResults, setFinishedResults] = useState<PrimitiveEvaluationResult[]>([]);
  const [failedSubmissions, setFailedSubmissions] = useState<QueuedEvaluation[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [competencyUpdates, setCompetencyUpdates] = useState<CompetencyUpdateSuggestion[]>([]);
  const [demonstratedSkills, setDemonstratedSkills] = useState<DemonstratedSkill[]>([]);
  const [demonstratedSkillLog, setDemonstratedSkillLog] = useState<DemonstratedSkill[]>([]);
  const [sessionEngagement, setSessionEngagement] = useState<SessionEngagement>({
    xpEarned: 0,
    level: 0,
    leveledUp: false,
    streak: 0,
  });

  // Refs
  const flushTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const sessionStartRef = useRef<string>(new Date().toISOString());

  // =============================================================================
  // Online/Offline Detection
  // =============================================================================

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      setIsOnline(navigator.onLine);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      }
    };
  }, []);

  // =============================================================================
  // Local Storage Persistence
  // =============================================================================

  // Load from storage on mount
  useEffect(() => {
    if (!persistToStorage || typeof window === 'undefined') return;

    try {
      const pendingData = localStorage.getItem(childKey(STORAGE_KEY_PENDING));
      const failedData = localStorage.getItem(childKey(STORAGE_KEY_FAILED));

      if (pendingData) {
        const parsed = JSON.parse(pendingData) as QueuedEvaluation[];
        setPendingSubmissions(parsed);
      }

      if (failedData) {
        const parsed = JSON.parse(failedData) as QueuedEvaluation[];
        setFailedSubmissions(parsed);
      }
    } catch (error) {
      console.error('[EvaluationContext] Failed to load from storage:', error);
    }
  }, [persistToStorage]);

  // Save to storage on change
  useEffect(() => {
    if (!persistToStorage || typeof window === 'undefined') return;

    try {
      localStorage.setItem(childKey(STORAGE_KEY_PENDING), JSON.stringify(pendingSubmissions));
      localStorage.setItem(childKey(STORAGE_KEY_FAILED), JSON.stringify(failedSubmissions));
    } catch (error) {
      console.error('[EvaluationContext] Failed to save to storage:', error);
    }
  }, [pendingSubmissions, failedSubmissions, persistToStorage]);

  // =============================================================================
  // Submit Single Evaluation
  // =============================================================================

  const submitEvaluation = useCallback(async (result: PrimitiveEvaluationResult): Promise<void> => {
    // A preschool play canvas also keeps its latest result, so the next play day can pick its run (`playSets.ts`).
    notePlayCanvasResult(playStudentId ?? studentId, result);
    setFinishedResults(prev => prev.some(r => r.attemptId === result.attemptId) ? prev : [...prev, result]);
    // LOCAL-ONLY MODE: Skip backend and immediately add to submitted results
    if (localOnly) {
      console.log('[EvaluationContext] Local-only mode - adding result directly to submitted');
      setSubmittedResults(prev => [...prev, result]);
      return;
    }

    const queuedEval: QueuedEvaluation = {
      result,
      status: 'pending',
      retryCount: 0,
      queuedAt: new Date().toISOString(),
    };

    // Add to pending queue
    setPendingSubmissions(prev => [...prev, queuedEval]);

    // If offline, just queue it
    if (!isOnline) {
      console.log('[EvaluationContext] Offline - queued evaluation for later');
      return;
    }

    // Attempt immediate submission
    try {
      setPendingSubmissions(prev =>
        prev.map(e =>
          e.result.attemptId === result.attemptId
            ? { ...e, status: 'submitting' as EvaluationStatus }
            : e
        )
      );

      const response = await submitEvaluationToBackend(result, studentId);

      // Success - move to submitted
      setPendingSubmissions(prev =>
        prev.filter(e => e.result.attemptId !== result.attemptId)
      );
      setSubmittedResults(prev => [...prev, result]);

      // Handle competency updates from backend
      const updates = response?.competencyUpdates;
      if (updates && updates.length > 0) {
        setCompetencyUpdates(prev => [...prev, ...updates]);
        onCompetencyUpdate?.(updates);
      }

      // Accumulate the curriculum skill the backend resolved (free-form lessons),
      // deduped by subskill keeping the best attempt — backs the lesson summary.
      const skill = response?.demonstratedSkill;
      if (skill) {
        setDemonstratedSkills(prev => {
          const existing = prev.find(s => s.subskillId === skill.subskillId);
          if (!existing) return [...prev, skill];
          if (skill.score <= existing.score) return prev;
          return prev.map(s => (s.subskillId === skill.subskillId ? skill : s));
        });
        // Append-only log keeps every contributing attempt (guard against a
        // duplicate submit re-appending the same attemptId).
        setDemonstratedSkillLog(prev =>
          prev.some(s => s.attemptId === skill.attemptId) ? prev : [...prev, skill]
        );
      }

      // Accumulate the session's XP / level / streak from this submission's award.
      const eng = response?.engagement;
      if (eng) {
        setSessionEngagement(prev => ({
          xpEarned: prev.xpEarned + (eng.xpEarned || 0),
          level: eng.newLevel || prev.level,
          leveledUp: prev.leveledUp || eng.levelUp,
          streak: eng.currentStreak || prev.streak,
        }));
      }

      // Misconception Loop S2 — fires AFTER the submit round-trip resolved, so
      // diagnosis never blocks XP or challenge advance. All gating (failure,
      // evidence tier, once-per-subskill-per-session) lives in the capture
      // module; results without an evidence packet are invisible to the loop.
      // Subskill precedence: the result's authoritative ID, else the backend's
      // resolved mapping from this very submission — no ID, no write.
      void captureMisconception(result, {
        sessionId,
        subskillId: result.subskillId || skill?.subskillId,
        gradeLevel,
        onStatus: status => setCaptureStatuses(previous => ({ ...previous, [result.instanceId]: status })),
      });
      void captureLearningObservation(result, {
        studentId, subskillId: result.subskillId || skill?.subskillId, gradeLevel,
        onStatus: status => setLearningCaptureStatuses(previous => ({ ...previous, [result.instanceId]: status })),
      });
      // Attempt note: what the child was asked and gave, filed by unit / skill / subskill for later lessons.
      void captureAttemptNote(result, {
        subskillId: result.subskillId || skill?.subskillId, subject: skill?.subject, gradeLevel,
        unit: skill?.unitTitle, skill: skill?.skillDescription, subskill: skill?.subskillDescription,
      });
    } catch (error) {
      console.error('[EvaluationContext] Submission failed:', error);

      // Move to failed if max retries exceeded
      setPendingSubmissions(prev => {
        const updated = prev.map(e => {
          if (e.result.attemptId !== result.attemptId) return e;

          const newRetryCount = e.retryCount + 1;
          if (newRetryCount >= maxRetries) {
            // Will be moved to failed
            return { ...e, status: 'failed' as EvaluationStatus, retryCount: newRetryCount };
          }
          return {
            ...e,
            status: 'pending' as EvaluationStatus,
            retryCount: newRetryCount,
            lastError: error instanceof Error ? error.message : 'Unknown error',
          };
        });

        // Separate failed from pending
        const failed = updated.filter(e => e.status === 'failed');
        const stillPending = updated.filter(e => e.status !== 'failed');

        if (failed.length > 0) {
          setFailedSubmissions(prev => [...prev, ...failed]);
        }

        return stillPending;
      });

      throw error;
    }
  }, [localOnly, isOnline, studentId, playStudentId, maxRetries, onCompetencyUpdate, sessionId, gradeLevel]);

  // =============================================================================
  // Flush All Pending to Backend
  // =============================================================================

  // No-op: every eval is already submitted by submitEvaluation via the live
  // per-item route (/api/problems/submit). There is no second backend sync.
  // The old batch flush hit the deferred /api/evaluations/submit-batch route
  // (404 spam), and re-submitting per-item here just double-counted attempts
  // (duplicate XP / competency / calibration). The immediate path is the single
  // source of truth, so flush does nothing.
  const flushToBackend = useCallback(async (): Promise<void> => {
    return;
  }, []);

  // =============================================================================
  // Retry Failed Submissions
  // =============================================================================

  const retryFailed = useCallback(async (): Promise<void> => {
    if (failedSubmissions.length === 0 || !isOnline) {
      return;
    }

    // Reset retry counts and move back to pending
    const toRetry = failedSubmissions.map(e => ({
      ...e,
      status: 'pending' as EvaluationStatus,
      retryCount: 0,
      lastError: undefined,
    }));

    setFailedSubmissions([]);
    setPendingSubmissions(prev => [...prev, ...toRetry]);

    // Trigger flush
    await flushToBackend();
  }, [failedSubmissions, isOnline, flushToBackend]);

  // =============================================================================
  // Auto-Flush Timer
  // =============================================================================

  useEffect(() => {
    if (autoFlushInterval <= 0) return;

    flushTimeoutRef.current = setInterval(() => {
      if (pendingSubmissions.length > 0 && isOnline && !isSyncing) {
        flushToBackend();
      }
    }, autoFlushInterval);

    return () => {
      if (flushTimeoutRef.current) {
        clearInterval(flushTimeoutRef.current);
      }
    };
  }, [autoFlushInterval, pendingSubmissions.length, isOnline, isSyncing, flushToBackend]);

  // Flush on online reconnection
  useEffect(() => {
    if (isOnline && pendingSubmissions.length > 0) {
      // Delay slightly to ensure connection is stable
      const timeout = setTimeout(() => {
        flushToBackend();
      }, 1000);

      return () => clearTimeout(timeout);
    }
  }, [isOnline, pendingSubmissions.length, flushToBackend]);

  // =============================================================================
  // Session Summary
  // =============================================================================

  const getSessionSummary = useCallback((): SessionEvaluationSummary => {
    const allEvaluations = [...submittedResults, ...pendingSubmissions.map(e => e.result)];

    const successfulAttempts = allEvaluations.filter(e => e.success).length;
    const totalScore = allEvaluations.reduce((sum, e) => sum + e.score, 0);

    // Group by primitive type
    const byPrimitiveType: Record<string, { attempts: number; successes: number; averageScore: number }> = {};
    allEvaluations.forEach(e => {
      const type = e.primitiveType;
      if (!byPrimitiveType[type]) {
        byPrimitiveType[type] = { attempts: 0, successes: 0, averageScore: 0 };
      }
      byPrimitiveType[type].attempts++;
      if (e.success) byPrimitiveType[type].successes++;
      byPrimitiveType[type].averageScore += e.score;
    });
    // Calculate averages
    Object.keys(byPrimitiveType).forEach(type => {
      const group = byPrimitiveType[type];
      group.averageScore = group.attempts > 0 ? group.averageScore / group.attempts : 0;
    });

    // Group by skill
    const bySkill: Record<string, { attempts: number; successes: number; averageScore: number }> = {};
    allEvaluations.forEach(e => {
      if (!e.skillId) return;
      if (!bySkill[e.skillId]) {
        bySkill[e.skillId] = { attempts: 0, successes: 0, averageScore: 0 };
      }
      bySkill[e.skillId].attempts++;
      if (e.success) bySkill[e.skillId].successes++;
      bySkill[e.skillId].averageScore += e.score;
    });
    Object.keys(bySkill).forEach(skillId => {
      const group = bySkill[skillId];
      group.averageScore = group.attempts > 0 ? group.averageScore / group.attempts : 0;
    });

    return {
      sessionId,
      exhibitId,
      studentId,
      startedAt: sessionStartRef.current,
      completedAt: allEvaluations.length > 0 ? new Date().toISOString() : undefined,
      totalDurationMs: Date.now() - new Date(sessionStartRef.current).getTime(),
      totalAttempts: allEvaluations.length,
      successfulAttempts,
      averageScore: allEvaluations.length > 0 ? totalScore / allEvaluations.length : 0,
      byPrimitiveType,
      bySkill,
      evaluations: allEvaluations,
    };
  }, [sessionId, exhibitId, studentId, submittedResults, pendingSubmissions]);

  // =============================================================================
  // Context Value
  // =============================================================================

  // Memoize so consumers (and their effects) see a stable value reference. An
  // unmemoized object literal here gave every render a fresh `submitEvaluation`
  // identity, which destabilized primitives' auto-submit effects and helped
  // drive the duplicate-submission storm.
  const contextValue: EvaluationContextType = React.useMemo(() => ({
    sessionId,
    exhibitId,
    studentId,
    topic,
    gradeLevel,
    curriculumSubject,
    curriculumSkillId,
    curriculumSubskillId,
    submitEvaluation,
    pendingSubmissions,
    submittedResults,
    finishedResults,
    failedSubmissions,
    isOnline,
    isSyncing,
    getSessionSummary,
    flushToBackend,
    retryFailed,
    competencyUpdates,
    demonstratedSkills,
    demonstratedSkillLog,
    sessionEngagement,
    captureStatuses,
    learningCaptureStatuses,
  }), [
    sessionId, exhibitId, studentId, topic, gradeLevel,
    curriculumSubject, curriculumSkillId, curriculumSubskillId,
    submitEvaluation, pendingSubmissions, submittedResults, finishedResults, failedSubmissions,
    isOnline, isSyncing, getSessionSummary, flushToBackend, retryFailed,
    competencyUpdates, demonstratedSkills, demonstratedSkillLog, sessionEngagement, captureStatuses, learningCaptureStatuses,
  ]);

  return (
    <EvaluationContext.Provider value={contextValue}>
      {children}
    </EvaluationContext.Provider>
  );
}

// =============================================================================
// Hook
// =============================================================================

/**
 * Access the EvaluationContext.
 * Returns null if used outside of an EvaluationProvider.
 */
export function useEvaluationContext(): EvaluationContextType | null {
  return useContext(EvaluationContext);
}

/**
 * Access the EvaluationContext, throwing if not available.
 * Use this when the context is required.
 */
export function useRequiredEvaluationContext(): EvaluationContextType {
  const context = useContext(EvaluationContext);
  if (!context) {
    throw new Error('useRequiredEvaluationContext must be used within an EvaluationProvider');
  }
  return context;
}

export default EvaluationContext;
