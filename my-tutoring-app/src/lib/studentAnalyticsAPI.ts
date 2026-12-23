// src/lib/studentAnalyticsAPI.ts - FIXED VERSION WITH AUTHENTICATION
import { authApi } from './authApiClient';

// SCALE NOTE — getStudentMetrics (hierarchical): mastery / proficiency /
// avg_score are all 0–1 (avg_score is the competency current_score/10, a
// credibility-blended proficiency). This DIFFERS from getStudentProfile
// totals.avg_score and score-trends avg_score, which are raw 0–10.
export interface StudentMetrics {
  student_id: number;
  subject?: string;
  date_range?: {
    start_date: string;
    end_date: string;
  };
  summary: {
    mastery: number;
    proficiency: number;
    avg_score: number;
    completion: number;
    ready_items: number;
    recommended_items: number;
    total_items: number;
    attempted_items: number;
    attempt_count: number;
    raw_attempt_count?: number;
  };
  hierarchical_data: Array<UnitData>;
}

export interface UnitData {
  unit_id: string;
  unit_title: string;
  mastery: number;
  proficiency: number;
  avg_score: number;
  completion: number;
  attempted_skills: number;
  total_skills: number;
  attempt_count: number;
  attempted?: number;
  total?: number;
  skills: Array<SkillData>;
}

export interface SkillData {
  skill_id: string;
  skill_description: string;
  mastery: number;
  proficiency: number;
  avg_score: number;
  completion: number;
  attempted_subskills: number;
  total_subskills: number;
  attempt_count: number;
  attempted?: number;
  total?: number;
  subskills: Array<SubskillData>;
}

export interface SubskillData {
  subskill_id: string;
  subskill_description: string;
  mastery: number;
  avg_score: number;
  proficiency: number;
  completion: number;
  is_attempted: boolean;
  readiness_status: string;
  priority_level: string;
  priority_order: number;
  next_subskill: string | null;
  recommended_next: string | null;
  attempt_count: number;
  individual_attempts?: Array<{
    timestamp: string;
    score: string;
  }>;
  // Mastery lifecycle fields
  current_gate?: number;
  completion_pct?: number;
  passes?: number;
  fails?: number;
  lesson_eval_count?: number;
  estimated_remaining_attempts?: number;
}

export interface TimeSeriesMetrics {
  mastery: number;
  proficiency: number;
  avg_score: number;
  completion: number;
  attempts: number;
  attempt_count: number;
  unique_subskills: number;
  attempted_items: number;
  total_items: number;
  ready_items: number;
  total_curriculum_items?: number;
  total_ready_items?: number;
}

export interface TimeSeriesInterval {
  interval_date: string;
  summary: {
    mastery: number;
    proficiency: number;
    avg_score: number;
    completion: number;
    attempted_items: number;
    total_items: number;
    attempt_count: number;
    ready_items: number;
    recommended_items: number;
  };
  hierarchical_data?: any[];
}

export interface TimeSeriesData {
  student_id: number;
  subject?: string;
  date_range?: {
    start_date: string | null;
    end_date: string | null;
  };
  level: string;
  interval: string;
  intervals?: TimeSeriesInterval[];
  data?: Array<{
    interval_date: string;
    metrics: TimeSeriesMetrics;
    subject?: string;
    unit_id?: string;
    unit_title?: string;
    skill_id?: string;
    skill_description?: string;
    subskill_id?: string;
    subskill_description?: string;
  }>;
}

// IRT session-scope selector picks (Lesson Entry Contract fill mode #3).
// preBuiltObjectives-shaped: feed straight into the Lesson Builder tray /
// useExhibitSession.generate.
export interface SessionTargetObjective {
  id: string;
  text: string;
  verb: 'identify' | 'explain' | 'apply';
  subskillId: string;
  skillId: string;
  skillDescription: string;
  unitId: string;
  unitTitle: string;
  kind: 'confirm' | 'learn' | 'cold_start';
  reason: string;
  pCorrect: number | null;
  currentGate: number;
}

export interface SessionTargetsResponse {
  student_id: number;
  subject: string;
  grade: string | null;
  objectives: SessionTargetObjective[];
  pool_sizes: { confirm: number; learn: number; cold_start: number };
}

// Before/after IRT state for the subskills a lesson exercised — powers the
// lesson-review close-out. "Before" is derived server-side from timestamped
// theta_history / gate_history, so no client-side snapshot is needed.
export interface SessionProgressTarget {
  subskillId: string;
  skillId: string;
  description: string;
  gateBefore: number;
  gateAfter: number;
  gateAdvanced: boolean;
  pBefore: number | null;
  pAfter: number | null;
  /** True when this session produced the skill's first θ evidence. */
  firstMeasurement: boolean;
}

export interface SessionProgressResponse {
  student_id: number;
  subject: string;
  grade: string | null;
  since: string;
  targets: SessionProgressTarget[];
}

export interface VelocityMetric {
  subject: string;
  actual_progress: number;
  expected_progress: number;
  total_subskills: number;
  velocity_percentage: number;
  days_ahead_behind: number;
  velocity_status: string;
  last_updated: string;
}

export interface VelocityMetricsResponse {
  student_id: number;
  student_name: string;
  subject?: string;
  metrics: VelocityMetric[];
  last_updated: string;
  generated_at: string;
  cached?: boolean;
}

// Score Trends types
export interface TrendPeriod {
  period_key: string;
  period_label: string;
  start_date: string;
  end_date: string;
  avg_score: number;
  avg_score_pct: number;
  total_reviews: number;
  score_sum: number;
}

export interface SubjectTrend {
  subject: string;
  periods: TrendPeriod[];
}

export interface ScoreTrendsResponse {
  student_id: number;
  granularity: string;
  date_range: { start_date: string; end_date: string };
  trends: SubjectTrend[];
  cached?: boolean;
  generated_at?: string;
}

// Engagement Metrics types
export interface DailyBreakdown {
  date: string;
  attempts: number;
  avg_score: number;
  subjects: string[];
}

export interface EngagementSummary {
  total_active_days: number;
  avg_daily_attempts: number;
  streak_current: number;
  streak_longest: number;
  total_attempts: number;
}

export interface EngagementMetricsResponse {
  student_id: number;
  subject_filter: string | null;
  days_analyzed: number;
  summary: EngagementSummary;
  daily_breakdown: DailyBreakdown[];
  generated_at?: string;
}

// Canonical student profile (GET /api/analytics/student/{id}/profile)
export interface ProfileSubjectTotals {
  key: string;
  /** Normalized grade code the row belongs to ("K", "1".."12"); null for legacy grade-less rows. */
  grade: string | null;
  name: string;
  attempts: number;
  avg_score: number;
  last_activity_at: string | null;
}

export interface ProfileSkillState {
  key: string;
  /** Normalized grade code this per-subject skill bucket belongs to. */
  grade: string | null;
  subskills: number;
  /** Count of subskills at each mastery-lifecycle gate, keyed by gate number as string. */
  gates: Record<string, number>;
  /** Count of subskills by retention state (not_started / active / mastered / ...). */
  states: Record<string, number>;
}

// ── Learner model (two-layer graph model, shadow — WORKSTREAMS 7.4d) ─────────

export interface LearnerModelRow {
  key: string;
  subskill_id: string;
  grade: string;
  skill_id: string;
  /** Published parent-facing sentence, else the first line of the author text. */
  label: string;
  unit: string;
  p_mastered: number;
  p_right: number;
  /** P(not mastered and every prerequisite mastered). */
  p_ready: number;
  seen: boolean;
  answers: number;
}

export interface LearnerModelSubject {
  subject: string;
  graph_version: string;
  validation: { status?: string; [k: string]: unknown };
  observations: number;
  updated_at?: string;
  general_ability?: { mean: number | null; sd: number | null };
  counts: { subskills?: number; seen?: number; mastered?: number; mastered_seen?: number; ready?: number;
    /** Mastered on the child's own evidence: practised, or a required step of a practised skill. */
    shown?: number; shown_practised?: number; shown_mastered?: number };
  ready: LearnerModelRow[];
  working_on: LearnerModelRow[];
  mastered: LearnerModelRow[];
  /** Grades grown past (60% of the grade shown), each opening the next. */
  grown_past?: Array<{ grade: string; at: string | null }>;
  /** Highest grade the child may be taught now. */
  reach_grade?: string | null;
}

export interface LearnerModelResponse {
  student_id: number;
  subjects: LearnerModelSubject[];
}

export interface LearnerInfluenceRow {
  subject: string;
  key: string;
  label: string;
  unit: string;
  grade: string;
  /** [before, after] */
  pm: [number, number];
  pc: [number, number];
  d_pc: number;
  d_pm: number;
  caused_by: string[];
  relations: string[];
}

export interface LearnerInfluenceResponse {
  since: string;
  until: string | null;
  answers: number;
  practised: LearnerInfluenceRow[];
  upstream: LearnerInfluenceRow[];
  downstream: LearnerInfluenceRow[];
  per_answer: Array<{
    ts: string;
    subject: string;
    source: string;
    cause: { key: string; label: string; primitive_type: string | null; eval_mode: string | null; x: number; p_right_predicted: number };
    moved: Array<{ key: string; rel: string; hops: number; pm: [number, number]; pc: [number, number]; label?: string }>;
    general_shift: number;
  }>;
  /** Per practised subskill, what its answers did along the prerequisite graph. */
  by_cause?: LearnerCause[];
  /** Subskills that became ready to learn during the window. */
  unlocked?: Array<{ key: string; label: string; grade: string; ready: [number, number] }>;
  /** Grades grown past during the window. */
  milestones?: Array<{ ts: string; subject: string; grown_past: string[]; reach_grade: string }>;
}

/** A graph neighbour a practised subskill moved. */
export interface LearnerCauseLink {
  key: string;
  label: string;
  grade: string;
  rel: 'prerequisite' | 'unlocks';
  hops: number | null;
  /** [before, after] chance of getting it right */
  pc: [number, number];
  pm: [number, number];
  /** raw move in pc */
  d_pc: number;
  /** move beyond the general-ability shift every subskill took */
  d_own: number;
  became_ready: boolean;
}

export interface LearnerCause {
  key: string;
  subject: string;
  label: string;
  grade: string;
  answers: number;
  /** mean first-try fraction over the window's answers */
  first_try: number;
  /** [before, after] chance of getting it right; null if not recorded */
  pc: [number, number] | null;
  /** prerequisites the answers made more likely */
  foundations: LearnerCauseLink[];
  /** prerequisites the answers made less likely */
  check: LearnerCauseLink[];
  /** next skills brought within reach */
  next: LearnerCauseLink[];
  /** next skills pushed further away */
  further: LearnerCauseLink[];
}

export interface ComponentMasteryResponse {
  kind: string;
  components: Record<string, { attempts: number; correct: number; last_at?: string; mixed?: Record<string, number> }>;
  updated_at?: string | null;
}

/** One attempt that says what its problems were about (`FirestoreService.get_part_tries`). */
export interface PartTriesAttempt {
  id: string;
  at: string;
  game?: string | null;
  game_id?: string | null;
  primitive_type?: string | null;
  subject?: string | null;
  subskill_id?: string | null;
  /** The first answer to each problem, as the activity saved it (`agent-canvas/problemTries.ts`). */
  tries: Array<{ about?: string[]; asked?: string; ask?: string; letter?: string; word?: string; by?: string; right: boolean; picked?: string; gave?: string;
    helped?: boolean; seconds?: number; outOf?: number; told?: boolean; moves?: number; needed?: number }>;
  evidence: Array<{ kind: string; id: string; attempts: number; correct: number; mixed?: Record<string, number> }>;
  /** Only when asked for, and only on an attempt with no tries: its first answers, from its review. */
  responses?: Array<{ item: string; asked: string; wanted: string; gave: string; by: 'said' | 'picked'; right: boolean; helped?: boolean }>;
}
export interface PartTriesResponse { attempts: PartTriesAttempt[]; more: boolean }

export interface StudentProfileResponse {
  student_id: number;
  /** The student's grade of record — the Snapshot's default grade filter. Null if unset. */
  student_grade: string | null;
  /** Stored Cosmos XP/level/streak — the single source. Null when viewing another student. */
  engagement: {
    total_xp: number;
    current_level: number;
    xp_for_next_level: number | null;
    current_streak: number;
    longest_streak: number;
    badges: string[];
  } | null;
  totals: {
    total_attempts: number;
    avg_score: number;
    last_activity_at: string | null;
    last_subject: string | null;
    last_subskill_id: string | null;
    subjects: ProfileSubjectTotals[];
  };
  /** Streak fields intentionally absent here — `engagement` is the single streak source. */
  recent: Omit<EngagementSummary, 'streak_current' | 'streak_longest'> & {
    days: number;
    daily_breakdown: DailyBreakdown[];
  };
  skill_state: { subjects: ProfileSkillState[] };
  generated_at: string;
}

// Knowledge Graph types (Pulse-native)
export interface KnowledgeGraphNode {
  subskill_id: string;
  skill_id: string;
  description: string;
  depth: number;
  status: 'mastered' | 'inferred' | 'in_review' | 'in_progress' | 'frontier' | 'not_started' | 'locked';
  current_gate: number;
  theta?: number;
  /** θ uncertainty — the engine only trusts θ when σ is below gate thresholds. */
  sigma?: number;
  /** How many items the θ estimate is based on. */
  ability_observations?: number;
  /** P(correct) at the subskill's hardest curriculum-assigned mode β —
   *  the continuous signal mastery-gate thresholds check against. */
  p_correct?: number;
  earned_level?: number;
  inferred_from?: string;
  prerequisite_ids: string[];
  dependent_ids: string[];
}

export interface KnowledgeGraphProgressResponse {
  student_id: number;
  subject: string;
  generated_at: string;
  total_nodes: number;
  mastered_direct: number;
  mastered_inferred: number;
  in_progress: number;
  in_review: number;
  not_started: number;
  locked: number;
  frontier_node_ids: string[];
  frontier_depth: number;
  max_depth: number;
  total_leapfrogs: number;
  total_skills_inferred: number;
  leapfrog_retest_pass_rate: number | null;
  nodes?: KnowledgeGraphNode[];
  cached?: boolean;
}

// Pulse Session History types
export interface PulseSessionBandBreakdown {
  frontier_items: number;
  current_items: number;
  review_items: number;
  frontier_success_rate: number | null;
  current_success_rate: number | null;
  review_success_rate: number | null;
}

export interface PulseSessionLeapfrogSummary {
  lesson_group_id: string;
  probed_skills: string[];
  inferred_skills: string[];
  aggregate_score: number;
}

export interface PulseSessionHistoryItem {
  session_id: string;
  subject: string;
  status: string;
  is_cold_start: boolean;
  items_completed: number;
  items_total: number;
  band_breakdown: PulseSessionBandBreakdown;
  leapfrogs: PulseSessionLeapfrogSummary[];
  skills_inferred: number;
  avg_score: number | null;
  duration_ms: number | null;
  created_at: string;
  completed_at: string | null;
}

export interface PulseSessionThetaPoint {
  session_id: string;
  skill_id: string;
  theta_before: number;
  theta_after: number;
  delta: number;
  timestamp: string;
}

export interface PulseSessionHistoryResponse {
  student_id: number;
  subject: string | null;
  generated_at: string;
  total_sessions: number;
  completed_sessions: number;
  total_items_completed: number;
  total_leapfrogs: number;
  total_skills_inferred: number;
  overall_frontier_success_rate: number | null;
  avg_session_score: number | null;
  sessions: PulseSessionHistoryItem[];
  theta_trajectory: PulseSessionThetaPoint[];
  cached?: boolean;
}


// ---------------------------------------------------------------------------
// Progress report — GET /api/analytics/student/{id}/report
// The facts behind "how is my child doing?" (backend app/services/progress_report.py).
// Mastery = lifecycle gate 4; gates are 0-4, null = never started.
// ---------------------------------------------------------------------------

export interface ProgressReportSkillRow {
  subskill_id: string;
  description: string | null;
  /** Published parent-facing sentence, when the curriculum has one. */
  parent_summary?: string | null;
  unit: string | null;
  subject: string | null;
  grade: string | null;
  gate: number;
  answers: number;
  accuracy: number | null; // 0-100
  mastered_on: string | null;
  last_seen: string | null;
}

export interface ProgressReportWeek {
  week_of: string;
  minutes: number;
  active_days: number;
  answers: number;
  accuracy: number | null; // 0-100
  checks_passed: number;
  mastered: number;
}

export interface ProgressReportSubskillStats {
  gate: number | null;
  answers: number;
  accuracy: number | null; // 0-100
  lessons: number;
}

/** One grid cell: the learner model's demonstration state (backend engine.demonstration).
 *  shown = practised, or demonstrated by a harder skill practised (a step inside it or an
 *  easier form of it); mastered = shown and retained over the lifecycle checks, its own or
 *  a harder skill's. `via` names the harder skill when the standing came from one. */
export interface ProgressReportCell {
  state: 'mastered' | 'shown' | 'learning' | 'tried' | null;
  gate: number | null;
  via: string | null;
}

export interface ProgressReportSubject {
  subject: string;
  name: string;
  total: number;
  mastered: number;
  shown?: number;
  learning: number;
  tried: number;
  units: Array<{
    unit_id: string | null;
    title: string;
    total: number;
    mastered: number;
    shown?: number;
    learning: number;
    skills: Array<{ skill_id: string | null; description: string; gates: Array<number | null>; cells?: ProgressReportCell[] }>;
  }>;
}

/** Subskill counts for one strand in one grade, by demonstration state (as ProgressReportCell). */
export interface ProgressReportStrandCell {
  total: number;
  mastered: number;
  shown: number;
  learning: number;
  tried: number;
  /** Titles of the units this cell counts. */
  units: string[];
}

/** One subject's strands (cross-grade themes, set on curriculum units) by grade. */
export interface ProgressReportStrandSubject {
  subject: string;
  name: string;
  /** Grade codes in order ("K", "1".."5") that have at least one unit with a strand. */
  grades: string[];
  /** A grade missing from `cells` has no unit in that strand. */
  strands: Array<{ id: string; name: string; cells: Record<string, ProgressReportStrandCell> }>;
}

export interface ProgressReportResponse {
  student_id: number;
  grade: string;
  as_of: string;
  interests: string[];
  first_activity: string | null;
  last_activity: string | null;
  recent: { days: number; active_days: number; minutes: number; answers: number; mastered: number };
  accuracy_recent_weeks: number | null;
  typical_session_minutes: number | null;
  weeks: ProgressReportWeek[];
  grade_map: ProgressReportSubject[];
  /** Strand x grade counts for subjects whose units name a strand (math first). */
  strand_map?: ProgressReportStrandSubject[];
  /** subskill_id -> evidence (burst-excluded answers, lifecycle gate, lessons), for subskills with any. */
  subskill_stats: Record<string, ProgressReportSubskillStats>;
  recent_mastered: ProgressReportSkillRow[];
  in_progress: ProgressReportSkillRow[];
  needs_practice: ProgressReportSkillRow[];
  misconceptions: Array<{
    pattern: string;
    detected_on: string | null;
    confidence: string | null;
    subskill_id: string;
    description: string | null;
    parent_summary?: string | null;
    grade: string | null;
  }>;
  time_by_subject: Array<{ subject: string; name: string; minutes: number }>;
  grade_mix: Array<{ grade: string; answers: number }>;
  /** Grades grown past per subject (learner model). */
  grown_past?: Array<{ subject: string; name: string; grade: string; at: string | null; now_learning: string }>;
  favorite_activities: Array<{ primitive_type: string; answers: number; accuracy: number }>;
  interest_answers: number;
  evidence: {
    answers: number;
    sessions: number;
    active_days: number;
    excluded_burst_answers: number;
    burst_days: string[];
  };
}
/** Prose for the report (GET .../report/narrative). Any part may be missing. */
export interface ProgressReportNarrativeResponse {
  as_of: string;
  narrative: {
    short_answer: string;
    learning_headline: string;
    learning_lede: string;
    year_lede: string;
    help_lede: string;
  } | null;
  narrative_rejected: string | null;
  /** subskill_id -> one plain sentence for parents. */
  summaries: Record<string, string>;
  /** "pattern:<subskill_id>" | "practice:<subskill_id>" -> at-home activity. */
  tips: Record<string, string>;
}

// UPDATED API OBJECT - Now uses authApiClient for authentication
export const analyticsApi = {
  // Get hierarchical metrics for a student
  async getStudentMetrics(
    studentId: number,
    options: {
      /** Prefer the subject_id (e.g. MATHEMATICS) over the display name. */
      subject?: string;
      /**
       * Which grade's published curriculum to join against. Subjects exist
       * per grade with identical names and colliding unit/skill IDs, so
       * omitting this joins student data to an arbitrary grade's roster.
       */
      grade?: string;
      startDate?: string;
      endDate?: string;
    } = {}
  ): Promise<StudentMetrics> {
    const { subject, grade, startDate, endDate } = options;

    // Build query parameters
    const params = new URLSearchParams();
    if (subject) params.append('subject', subject);
    if (grade) params.append('grade', grade);
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    
    const queryString = params.toString();
    const endpoint = `/api/analytics/student/${studentId}/metrics${queryString ? `?${queryString}` : ''}`;
    
    // Use authApiClient instead of raw fetch
    return authApi.get<StudentMetrics>(endpoint);
  },

  // Get metrics time series for a student
  async getTimeSeriesMetrics(
    studentId: number,
    options: {
      subject?: string;
      interval?: string;
      level?: string;
      startDate?: string;
      endDate?: string;
      unitId?: string;
      skillId?: string;
      includeHierarchy?: boolean;
    } = {}
  ): Promise<TimeSeriesData> {
    const { subject, interval, level, startDate, endDate, unitId, skillId, includeHierarchy } = options;
    
    // Build query parameters
    const params = new URLSearchParams();
    if (subject) params.append('subject', subject);
    if (interval) params.append('interval', interval);
    if (level) params.append('level', level);
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    if (unitId) params.append('unit_id', unitId);
    if (skillId) params.append('skill_id', skillId);
    if (includeHierarchy !== undefined) params.append('include_hierarchy', includeHierarchy.toString());
    
    const queryString = params.toString();
    const endpoint = `/api/analytics/student/${studentId}/metrics/timeseries${queryString ? `?${queryString}` : ''}`;
    
    // Use authApiClient with authentication
    const data = await authApi.get<TimeSeriesData>(endpoint);
    
    // Transform new format to old format for backward compatibility
    if (data.intervals && !data.data && Array.isArray(data.intervals)) {
      data.data = data.intervals.map(interval => ({
        interval_date: interval.interval_date,
        metrics: {
          mastery: interval.summary.mastery,
          proficiency: interval.summary.proficiency,
          avg_score: interval.summary.avg_score,
          completion: interval.summary.completion,
          attempts: interval.summary.attempt_count,
          attempt_count: interval.summary.attempt_count,
          unique_subskills: interval.summary.attempted_items,
          attempted_items: interval.summary.attempted_items,
          total_items: interval.summary.total_items,
          ready_items: interval.summary.ready_items,
          total_curriculum_items: interval.summary.total_items,
          total_ready_items: interval.summary.ready_items
        }
      }));
    }
    
    return data;
  },

  // Get velocity metrics for a student.
  // Adapter over GET /api/velocity/{id} (the canonical velocity engine) —
  // the old /api/analytics/.../velocity-metrics endpoint computed a simplified
  // duplicate of the same numbers and has been removed. Legacy consumers keep
  // the VelocityMetricsResponse shape.
  async getVelocityMetrics(
    studentId: number,
    options: {
      subject?: string;
    } = {}
  ): Promise<VelocityMetricsResponse> {
    const { subject } = options;

    interface ModernVelocityResponse {
      studentId: string;
      asOfDate: string;
      schoolYear: { fractionElapsed: number; weeksCompleted: number; weeksRemaining: number };
      aggregate: { earnedMastery: number; adjustedExpectedMastery: number; velocity: number; trend: number[] };
      subjects: Record<string, {
        totalSkills: number;
        closed: number;
        earnedMastery: number;
        adjustedExpectedMastery: number;
        velocity: number;
      }>;
    }

    const modern = await authApi.get<ModernVelocityResponse>(`/api/velocity/${studentId}`);

    const schoolYearDays =
      (modern.schoolYear.weeksCompleted + modern.schoolYear.weeksRemaining) * 7 || 1;

    const toStatus = (pct: number): string => {
      if (pct >= 120) return 'Significantly Ahead';
      if (pct >= 100) return 'On Track';
      if (pct >= 80) return 'Slightly Behind';
      if (pct >= 60) return 'Behind';
      return 'Significantly Behind';
    };

    const metrics: VelocityMetric[] = Object.entries(modern.subjects)
      .filter(([name]) => !subject || name === subject)
      .map(([name, s]) => {
        const pct = Math.round(s.velocity * 10000) / 100;
        const dailyRate = s.totalSkills / schoolYearDays;
        const daysDiff = dailyRate > 0
          ? Math.round(((s.earnedMastery - s.adjustedExpectedMastery) / dailyRate) * 10) / 10
          : 0;
        return {
          subject: name,
          actual_progress: s.closed,
          expected_progress: s.adjustedExpectedMastery,
          total_subskills: s.totalSkills,
          velocity_percentage: pct,
          days_ahead_behind: daysDiff,
          velocity_status: toStatus(pct),
          last_updated: modern.asOfDate,
        };
      });

    return {
      student_id: studentId,
      student_name: 'Student',
      subject,
      metrics,
      last_updated: modern.asOfDate,
      generated_at: modern.asOfDate,
      cached: false,
    };
  },

  // Get score trends over time
  async getScoreTrends(
    studentId: number,
    options: {
      granularity: 'weekly' | 'monthly';
      lookbackWeeks?: number;
      lookbackMonths?: number;
      subjects?: string;
    }
  ): Promise<ScoreTrendsResponse> {
    const { granularity, lookbackWeeks, lookbackMonths, subjects } = options;

    const params = new URLSearchParams();
    params.append('granularity', granularity);
    if (lookbackWeeks) params.append('lookback_weeks', lookbackWeeks.toString());
    if (lookbackMonths) params.append('lookback_months', lookbackMonths.toString());
    if (subjects) params.append('subjects', subjects);

    const endpoint = `/api/analytics/student/${studentId}/score-trends?${params.toString()}`;
    return authApi.get<ScoreTrendsResponse>(endpoint);
  },

  // Get knowledge graph progress for a student
  async getKnowledgeGraphProgress(
    studentId: number,
    options: {
      subject: string;
      includeNodes?: boolean;
    }
  ): Promise<KnowledgeGraphProgressResponse> {
    const { subject, includeNodes } = options;

    const params = new URLSearchParams();
    params.append('subject', subject);
    if (includeNodes !== undefined) params.append('include_nodes', includeNodes.toString());

    const endpoint = `/api/analytics/student/${studentId}/knowledge-graph?${params.toString()}`;
    return authApi.get<KnowledgeGraphProgressResponse>(endpoint);
  },

  // Get pulse session history for a student
  async getPulseSessionHistory(
    studentId: number,
    options: {
      subject?: string;
      limit?: number;
      includeTheta?: boolean;
    } = {}
  ): Promise<PulseSessionHistoryResponse> {
    const { subject, limit, includeTheta } = options;

    const params = new URLSearchParams();
    if (subject) params.append('subject', subject);
    if (limit) params.append('limit', limit.toString());
    if (includeTheta !== undefined) params.append('include_theta', includeTheta.toString());

    const queryString = params.toString();
    const endpoint = `/api/analytics/student/${studentId}/pulse-sessions${queryString ? `?${queryString}` : ''}`;
    return authApi.get<PulseSessionHistoryResponse>(endpoint);
  },

  // Get engagement metrics (streaks, active days, daily breakdown)
  async getEngagementMetrics(
    studentId: number,
    options: {
      subject?: string;
      days?: number;
    } = {}
  ): Promise<EngagementMetricsResponse> {
    const { subject, days } = options;

    const params = new URLSearchParams();
    if (subject) params.append('subject', subject);
    if (days) params.append('days', days.toString());

    const queryString = params.toString();
    const endpoint = `/api/analytics/student/${studentId}/engagement-metrics${queryString ? `?${queryString}` : ''}`;
    return authApi.get<EngagementMetricsResponse>(endpoint);
  },

  // Canonical one-call profile read: XP/level/streak (stored Cosmos values),
  // lifetime totals, recent engagement window, and per-subject skill state.
  async getStudentProfile(
    studentId: number,
    options: { days?: number } = {}
  ): Promise<StudentProfileResponse> {
    const params = new URLSearchParams();
    if (options.days) params.append('days', options.days.toString());

    const queryString = params.toString();
    const endpoint = `/api/analytics/student/${studentId}/profile${queryString ? `?${queryString}` : ''}`;
    return authApi.get<StudentProfileResponse>(endpoint);
  },

  // Component mastery: per-student tallies one level below the subskill
  // (lumina/service/componentMastery/contract.ts). Ids are the kind's own.
  async getComponentMastery(studentId: number, kind: string): Promise<ComponentMasteryResponse> {
    return authApi.get<ComponentMasteryResponse>(
      `/api/analytics/student/${studentId}/components?kind=${encodeURIComponent(kind)}`
    );
  },

  // What each problem asked and the child's first answer: what "How is she doing with...?" reads. `responses` also reads
  // older activities from their reviews; `lumina/service/tries/savedTries.ts` turns all of it into one kind of row.
  async getPartTries(studentId: number, options: { since?: string; limit?: number; responses?: boolean } = {}): Promise<PartTriesResponse> {
    const params = new URLSearchParams();
    if (options.since) params.append('since', options.since);
    if (options.limit) params.append('limit', String(options.limit));
    if (options.responses) params.append('responses', 'true');
    const q = params.toString();
    return authApi.get<PartTriesResponse>(`/api/analytics/student/${studentId}/part-tries${q ? `?${q}` : ''}`);
  },

  // Two-layer learner model state (shadow): mastered / ready-next / working-on
  // per subject, read from the stored state (no replay).
  async getLearnerModel(studentId: number, options: { subject?: string; top?: number } = {}): Promise<LearnerModelResponse> {
    const params = new URLSearchParams();
    if (options.subject) params.append('subject', options.subject);
    if (options.top) params.append('top', String(options.top));
    const q = params.toString();
    return authApi.get<LearnerModelResponse>(`/api/analytics/student/${studentId}/learner-model${q ? `?${q}` : ''}`);
  },

  // What the answers since `since` (a lesson or Pulse start) did to the model:
  // practised subskills, prerequisites (upstream) and next skills (downstream).
  async getLearnerInfluence(
    studentId: number,
    options: { since: string; until?: string; subject?: string; top?: number },
  ): Promise<LearnerInfluenceResponse> {
    const params = new URLSearchParams({ since: options.since });
    if (options.until) params.append('until', options.until);
    if (options.subject) params.append('subject', options.subject);
    if (options.top) params.append('top', String(options.top));
    return authApi.get<LearnerInfluenceResponse>(`/api/analytics/student/${studentId}/learner-model/influence?${params}`);
  },

  // Progress report: practice, the grade map, masteries, struggles, interests.
  async getProgressReport(
    studentId: number,
    options: { grade?: string } = {}
  ): Promise<ProgressReportResponse> {
    const query = options.grade ? `?grade=${encodeURIComponent(options.grade)}` : '';
    return authApi.get<ProgressReportResponse>(`/api/analytics/student/${studentId}/report${query}`);
  },

  // The model-written text for the progress report (slow on first daily load; cached after).
  async getProgressReportNarrative(
    studentId: number,
    options: { grade?: string; name?: string } = {}
  ): Promise<ProgressReportNarrativeResponse> {
    const params = new URLSearchParams();
    if (options.grade) params.append('grade', options.grade);
    if (options.name) params.append('name', options.name);
    const query = params.toString();
    return authApi.get<ProgressReportNarrativeResponse>(
      `/api/analytics/student/${studentId}/report/narrative${query ? `?${query}` : ''}`
    );
  },

  // IRT session-scope selector: what should this student's next lesson in a
  // subject target, and why. Pass grade whenever known (bare subject
  // resolves ambiguously on the backend).
  async getSessionTargets(
    studentId: number,
    options: { subject: string; grade?: string; count?: number }
  ): Promise<SessionTargetsResponse> {
    const params = new URLSearchParams();
    params.append('subject', options.subject);
    if (options.grade) params.append('grade', options.grade);
    if (options.count) params.append('count', options.count.toString());

    const endpoint = `/api/analytics/student/${studentId}/session-targets?${params.toString()}`;
    return authApi.get<SessionTargetsResponse>(endpoint);
  },

  // Before/after IRT deltas for a finished lesson's targeted subskills.
  async getSessionProgress(
    studentId: number,
    body: {
      subject: string;
      grade?: string;
      since: string;
      targets: Array<{ subskillId: string; skillId: string }>;
    }
  ): Promise<SessionProgressResponse> {
    return authApi.post<SessionProgressResponse>(
      `/api/analytics/student/${studentId}/session-progress`,
      body
    );
  }
};

// For backward compatibility, also export individual functions
export const getStudentMetrics = analyticsApi.getStudentMetrics;
export const getTimeSeriesMetrics = analyticsApi.getTimeSeriesMetrics;
export const getVelocityMetrics = analyticsApi.getVelocityMetrics;
export const getScoreTrends = analyticsApi.getScoreTrends;
export const getEngagementMetrics = analyticsApi.getEngagementMetrics;
export const getKnowledgeGraphProgress = analyticsApi.getKnowledgeGraphProgress;
export const getPulseSessionHistory = analyticsApi.getPulseSessionHistory;
export const getStudentProfile = analyticsApi.getStudentProfile;