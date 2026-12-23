# backend/app/api/endpoints/analytics.py - SIMPLIFIED VERSION

from fastapi import APIRouter, Depends, HTTPException, Query, status, BackgroundTasks
from typing import List, Dict, Optional
from datetime import datetime, timedelta
from pydantic import BaseModel, Field
import hashlib
import json
import logging

# Simplified imports
from ...core.middleware import get_user_context
from ...services.user_profiles import user_profiles_service  # FIXED: Import the service instance
from ...models.user_profiles import ActivityLog  # FIXED: Import ActivityLog model
from ...services.bigquery_analytics import BigQueryAnalyticsService
from ...services.bigquery_etl import BigQueryETLService
from ...services.ai_recommendations import AIRecommendationService
from ...services.firestore_analytics import FirestoreAnalyticsService
from ...services.progress_report import ProgressReportService
from ...services.progress_report_narrative import get_narrative as get_progress_narrative
from ...dependencies import get_firestore_analytics_service, get_learner_state_service
from ...core.config import settings

router = APIRouter()
logger = logging.getLogger(__name__)

# ============================================================================
# SIMPLIFIED CACHE - Remove user-specific complexity
# ============================================================================

analytics_cache = {}

def get_cache_key(endpoint: str, **params) -> str:
    """Generate simple cache key from endpoint and parameters"""
    # Remove user_id from cache key - simpler caching strategy
    clean_params = {k: str(v) for k, v in params.items() if v is not None}
    param_str = json.dumps(clean_params, sort_keys=True)
    param_hash = hashlib.md5(param_str.encode()).hexdigest()[:8]
    return f"{endpoint}:{param_hash}"

def get_from_cache(cache_key: str, ttl_minutes: int = 10):
    """Get from cache if not expired"""
    if cache_key in analytics_cache:
        cache_entry = analytics_cache[cache_key]
        if datetime.now() - cache_entry["timestamp"] < timedelta(minutes=ttl_minutes):
            return cache_entry["data"]
        else:
            del analytics_cache[cache_key]
    return None

def set_cache(cache_key: str, data):
    """Store in cache with timestamp"""
    analytics_cache[cache_key] = {
        "data": data,
        "timestamp": datetime.now()
    }

# ============================================================================
# RESPONSE MODELS - Keep existing models unchanged
# ============================================================================

class SubskillModel(BaseModel):
    subskill_id: str
    subskill_description: str
    mastery: float
    avg_score: float
    proficiency: float
    completion: float
    is_attempted: bool
    readiness_status: str
    priority_level: str
    priority_order: int
    next_subskill: Optional[str]
    recommended_next: Optional[str]
    attempt_count: int
    individual_attempts: List[Dict]
    # Mastery lifecycle fields
    current_gate: int = 0
    completion_pct: float = 0.0
    # Score-weighted credit, not counts: an 85% eval adds 0.85 to passes and
    # 0.15 to fails (see MasteryLifecycleEngine), so these are fractional.
    passes: float = 0.0
    fails: float = 0.0
    lesson_eval_count: int = 0
    estimated_remaining_attempts: int = 0

class SkillModel(BaseModel):
    skill_id: str
    skill_description: str
    mastery: float
    proficiency: float
    avg_score: float
    completion: float
    attempted_subskills: int
    total_subskills: int
    attempt_count: int
    subskills: List[SubskillModel]

class UnitModel(BaseModel):
    unit_id: str
    unit_title: str
    mastery: float
    proficiency: float
    avg_score: float
    completion: float
    attempted_skills: int
    total_skills: int
    attempt_count: int
    skills: List[SkillModel]

class SummaryModel(BaseModel):
    mastery: float
    proficiency: float
    avg_score: float
    completion: float
    attempted_items: int
    total_items: int
    attempt_count: int
    ready_items: int
    recommended_items: int

class MetricsResponse(BaseModel):
    student_id: int
    subject: Optional[str] = None
    date_range: Dict = Field(default_factory=dict)
    summary: SummaryModel
    hierarchical_data: List[UnitModel]
    user_id: str
    cached: bool = False
    generated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

class TimeseriesResponse(BaseModel):
    student_id: int
    subject: Optional[str] = None
    date_range: Dict = Field(default_factory=dict)
    interval: str
    level: str
    intervals: List[Dict]
    user_id: str
    cached: bool = False
    generated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

class RecommendationResponse(BaseModel):
    type: str
    priority: str
    unit_id: str
    unit_title: str
    skill_id: str
    skill_description: str
    subskill_id: str
    subskill_description: str
    proficiency: float
    mastery: float
    avg_score: float
    priority_level: str
    priority_order: int
    readiness_status: str
    is_ready: bool
    completion: float
    attempt_count: int
    is_attempted: bool
    next_subskill: Optional[str]
    message: str

class ScoreDistributionItem(BaseModel):
    level: str  # "subject", "unit", or "skill"
    id: str
    name: str
    parent_unit_id: Optional[str] = None
    score_histogram: Dict[str, int]  # Score (0-10) -> count
    attempt_histogram: Dict[str, int]  # Attempt number -> count
    total_reviews: int
    avg_score: float
    avg_score_pct: float

class ScoreDistributionResponse(BaseModel):
    student_id: int
    subject: str
    date_range: Dict
    distributions: List[ScoreDistributionItem]
    cached: bool = False
    generated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

class TrendPeriod(BaseModel):
    period_key: str  # e.g., "2025-W01" or "2025-01"
    period_label: str  # e.g., "Week 1, 2025" or "January 2025"
    start_date: str
    end_date: str
    avg_score: float
    avg_score_pct: float
    total_reviews: int
    score_sum: float

class SubjectTrend(BaseModel):
    subject: str
    periods: List[TrendPeriod]

class ScoreTrendsResponse(BaseModel):
    student_id: int
    granularity: str  # "weekly" or "monthly"
    date_range: Dict
    trends: List[SubjectTrend]
    cached: bool = False
    generated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

# ============================================================================
# KNOWLEDGE GRAPH PROGRESS RESPONSE MODELS (Pulse-native)
# ============================================================================

class KnowledgeGraphNode(BaseModel):
    subskill_id: str
    skill_id: str = ""
    description: str = ""
    depth: int = 0
    status: str  # mastered | inferred | in_review | in_progress | frontier | not_started | locked
    current_gate: int = 0
    theta: Optional[float] = None
    # θ uncertainty + evidence count — consumers must qualify p_correct with
    # these (the mastery engine only acts on θ when σ is below gate thresholds).
    sigma: Optional[float] = None
    ability_observations: Optional[int] = None
    # P(correct) at the subskill's hardest curriculum-assigned mode β —
    # the continuous signal gate thresholds (0.70/0.75/0.80/0.90) check against.
    p_correct: Optional[float] = None
    earned_level: Optional[float] = None
    inferred_from: Optional[str] = None
    prerequisite_ids: List[str] = Field(default_factory=list)
    dependent_ids: List[str] = Field(default_factory=list)

class KnowledgeGraphProgressResponse(BaseModel):
    student_id: int
    subject: str
    generated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

    # DAG coverage summary
    total_nodes: int = 0
    mastered_direct: int = 0
    mastered_inferred: int = 0
    in_progress: int = 0
    in_review: int = 0
    not_started: int = 0
    locked: int = 0

    # Frontier
    frontier_node_ids: List[str] = Field(default_factory=list)
    frontier_depth: float = 0.0
    max_depth: int = 0

    # Leapfrog history
    total_leapfrogs: int = 0
    total_skills_inferred: int = 0
    leapfrog_retest_pass_rate: Optional[float] = None

    # Per-node detail (optional)
    nodes: Optional[List[KnowledgeGraphNode]] = None

    cached: bool = False

# ============================================================================
# PULSE SESSION HISTORY RESPONSE MODELS
# ============================================================================

class PulseSessionBandBreakdown(BaseModel):
    frontier_items: int = 0
    current_items: int = 0
    review_items: int = 0
    frontier_success_rate: Optional[float] = None
    current_success_rate: Optional[float] = None
    review_success_rate: Optional[float] = None

class PulseSessionLeapfrogSummary(BaseModel):
    lesson_group_id: str
    probed_skills: List[str] = Field(default_factory=list)
    inferred_skills: List[str] = Field(default_factory=list)
    aggregate_score: float

class PulseSessionHistoryItem(BaseModel):
    session_id: str
    subject: str
    status: str  # completed | abandoned | in_progress
    is_cold_start: bool = False
    items_completed: int = 0
    items_total: int = 0
    band_breakdown: PulseSessionBandBreakdown
    leapfrogs: List[PulseSessionLeapfrogSummary] = Field(default_factory=list)
    skills_inferred: int = 0
    avg_score: Optional[float] = None
    duration_ms: Optional[int] = None
    created_at: str
    completed_at: Optional[str] = None

class PulseSessionThetaPoint(BaseModel):
    session_id: str
    skill_id: str
    theta_before: float
    theta_after: float
    delta: float
    timestamp: str

class PulseSessionHistoryResponse(BaseModel):
    student_id: int
    subject: Optional[str] = None
    generated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

    total_sessions: int = 0
    completed_sessions: int = 0
    total_items_completed: int = 0
    total_leapfrogs: int = 0
    total_skills_inferred: int = 0
    overall_frontier_success_rate: Optional[float] = None
    avg_session_score: Optional[float] = None

    sessions: List[PulseSessionHistoryItem] = Field(default_factory=list)
    theta_trajectory: List[PulseSessionThetaPoint] = Field(default_factory=list)

    cached: bool = False

# ============================================================================
# ASSESSMENT ANALYTICS RESPONSE MODELS
# ============================================================================

class RecentAssessmentItem(BaseModel):
    assessment_id: str
    subject: str
    score_percentage: float
    correct_count: int
    total_questions: int
    completed_at: str
    time_taken_minutes: Optional[int]

class AssessmentOverviewResponse(BaseModel):
    student_id: int
    subject: Optional[str] = None
    date_range: Dict = Field(default_factory=dict)
    total_assessments_by_subject: Dict[str, int]
    avg_score_by_subject: Dict[str, float]
    total_time_minutes_by_subject: Dict[str, int]
    trend_status_by_subject: Dict[str, str]  # improving/declining/stable/insufficient_data
    recent_assessments: List[RecentAssessmentItem]
    cached: bool = False
    generated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

class PerformanceZone(BaseModel):
    metric_type: str  # skill_performance, problem_type, category_performance
    subject: str
    identifier: str
    name: str
    context: str
    percentage: float
    consistency_score: Optional[float]
    sample_size: int
    performance_zone: str  # high_performance, medium_performance, low_performance
    category: Optional[str]

class AssessmentPerformanceResponse(BaseModel):
    student_id: int
    subject: Optional[str] = None
    date_range: Dict = Field(default_factory=dict)
    high_performance_areas: List[PerformanceZone]
    low_performance_areas: List[PerformanceZone]
    all_performance_zones: List[PerformanceZone]
    cached: bool = False
    generated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

class AssessmentHistoryItem(BaseModel):
    assessment_id: str
    subject: str
    status: str
    created_at: str
    completed_at: Optional[str]
    time_taken_minutes: Optional[int]
    total_questions: int
    correct_count: int
    score_percentage: float
    weak_spots_count: int
    foundational_review_count: int
    new_frontiers_count: int
    skills_mastered: int
    skills_struggling: int
    total_skills_assessed: int
    average_score_per_skill: float
    ai_summary: Optional[str]
    performance_quote: Optional[str]
    performance_by_type: List[Dict] = Field(default_factory=list)
    performance_by_category: List[Dict] = Field(default_factory=list)
    common_misconceptions: List[str] = Field(default_factory=list)
    performance_vs_average: str  # above_average, average, below_average

class AssessmentHistoryResponse(BaseModel):
    student_id: int
    subject: Optional[str] = None
    date_range: Dict = Field(default_factory=dict)
    total_count: int
    assessments: List[AssessmentHistoryItem]
    cached: bool = False
    generated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

class SkillInsightDetail(BaseModel):
    skill_id: str
    skill_name: str
    unit_title: str
    category: str
    total_questions: int
    correct_count: int
    percentage: float
    assessment_focus_tag: str
    performance_label: str
    insight_text: str
    next_step: Dict
    subskills: List[Dict]

class ProblemReviewDetail(BaseModel):
    problem_id: str
    skill_name: str
    subskill_name: str
    problem_type: str
    difficulty: Optional[str]
    is_correct: bool
    score: int
    student_answer_text: str
    correct_answer_text: str
    misconception: Optional[str]

class AssessmentDetailsResponse(BaseModel):
    assessment_id: str
    student_id: int
    subject: str
    created_at: str
    completed_at: Optional[str]
    time_taken_minutes: Optional[int]
    total_questions: int
    correct_count: int
    score_percentage: float
    performance_by_type: List[Dict]
    performance_by_category: List[Dict]
    average_score_per_skill: float
    skills_mastered: int
    skills_struggling: int
    total_skills_assessed: int
    ai_summary: Optional[str]
    performance_quote: Optional[str]
    common_misconceptions: List[str]
    skill_insights: List[SkillInsightDetail]
    problem_reviews: List[ProblemReviewDetail]
    cached: bool = False
    generated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

# ============================================================================
# DEPENDENCY INJECTION - Simplified
# ============================================================================

def get_bigquery_analytics_service() -> BigQueryAnalyticsService:
    """Get BigQuery analytics service instance"""
    return BigQueryAnalyticsService(
        project_id=settings.GCP_PROJECT_ID,
        dataset_id=getattr(settings, 'BIGQUERY_DATASET_ID', 'analytics')
    )

def get_bigquery_etl_service() -> BigQueryETLService:
    """Get BigQuery ETL service instance"""
    return BigQueryETLService(
        project_id=settings.GCP_PROJECT_ID,
        dataset_id=getattr(settings, 'BIGQUERY_DATASET_ID', 'analytics')
    )

def get_ai_recommendation_service() -> AIRecommendationService:
    """Get AI recommendation service instance"""
    return AIRecommendationService(
        project_id=settings.GCP_PROJECT_ID,
        dataset_id=getattr(settings, 'BIGQUERY_DATASET_ID', 'analytics')
    )

# ============================================================================
# SIMPLIFIED ENDPOINTS - Consistent pattern
# ============================================================================

@router.get("/student/{student_id}/metrics", response_model=MetricsResponse)
async def get_student_metrics(
    student_id: int,
    subject: Optional[str] = None,
    grade: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    background_tasks: BackgroundTasks = BackgroundTasks(),
    user_context: dict = Depends(get_user_context),
    analytics_service: FirestoreAnalyticsService = Depends(get_firestore_analytics_service)
):
    """Get comprehensive hierarchical metrics for a student.

    `grade` disambiguates which grade's published curriculum to join against —
    subjects exist per grade with identical names and colliding unit/skill IDs,
    so omitting it joins student data to an arbitrary grade's subskill roster.
    Prefer passing subject_id (e.g. MATHEMATICS) over the display name.
    """

    user_id = user_context["user_id"]

    # Validate user can access this student's data
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} analytics"
            )

    # Check cache first (15 minute TTL)
    cache_key = get_cache_key("metrics", student_id=student_id,
                             subject=subject, grade=grade,
                             start_date=start_date, end_date=end_date)

    cached_result = get_from_cache(cache_key, ttl_minutes=15)
    if cached_result:
        cached_result["cached"] = True
        cached_result["user_id"] = user_id
        return MetricsResponse(**cached_result)

    try:
        logger.info(f"User {user_context['email']} generating metrics for student {student_id}")

        # Fetch from Firestore (real-time)
        metrics = await analytics_service.get_hierarchical_metrics(
            student_id, subject, start_date, end_date, grade=grade
        )

        result = MetricsResponse(
            student_id=student_id,
            subject=subject,
            date_range=metrics["date_range"],
            summary=metrics["summary"],
            hierarchical_data=metrics["hierarchical_data"],
            user_id=user_id,
            cached=False
        )

        # Cache the result
        set_cache(cache_key, result.dict())

        return result

    except Exception as e:
        # Log analytics errors
        logger.error(f"Analytics error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving metrics: {str(e)}"
        )

@router.get("/student/{student_id}/metrics/timeseries", response_model=TimeseriesResponse)
async def get_student_metrics_timeseries(
    student_id: int,
    subject: Optional[str] = None,
    interval: str = Query("month", regex="^(day|week|month|quarter|year)$"),
    level: str = Query("subject", regex="^(subject|unit|skill|subskill)$"),
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    unit_id: Optional[str] = None,
    skill_id: Optional[str] = None,
    include_hierarchy: bool = Query(False),
    grade: Optional[str] = Query(None, description="Grade whose published curriculum to join against (unit/skill IDs repeat across grades)"),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    user_context: dict = Depends(get_user_context),
    analytics_service: FirestoreAnalyticsService = Depends(get_firestore_analytics_service)
):
    """Get metrics over time for a student"""

    user_id = user_context["user_id"]

    # Validate access
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} analytics"
            )

    # Check cache (10 minute TTL)
    cache_key = get_cache_key("timeseries", student_id=student_id, subject=subject,
                             interval=interval, level=level, start_date=start_date,
                             end_date=end_date, unit_id=unit_id, skill_id=skill_id,
                             include_hierarchy=include_hierarchy, grade=grade)

    cached_result = get_from_cache(cache_key, ttl_minutes=10)
    if cached_result:
        cached_result["cached"] = True
        cached_result["user_id"] = user_id
        return TimeseriesResponse(**cached_result)

    try:
        logger.info(f"User {user_context['email']} generating timeseries for student {student_id}")

        # Fetch from Firestore (real-time)
        timeseries = await analytics_service.get_timeseries_metrics(
            student_id, subject, interval, level, start_date, end_date,
            unit_id, skill_id, include_hierarchy, grade=grade
        )

        result = TimeseriesResponse(
            student_id=student_id,
            subject=subject,
            date_range={
                "start_date": start_date.isoformat() if start_date else None,
                "end_date": end_date.isoformat() if end_date else None
            },
            interval=interval,
            level=level,
            intervals=timeseries,
            user_id=user_id,
            cached=False
        )

        # Cache the result
        set_cache(cache_key, result.dict())

        return result

    except Exception as e:
        logger.error(f"Timeseries error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving timeseries: {str(e)}"
        )

@router.get("/student/{student_id}/recommendations", response_model=List[RecommendationResponse])
async def get_student_recommendations(
    student_id: int,
    subject: Optional[str] = None,
    limit: int = Query(5, ge=1, le=20),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    user_context: dict = Depends(get_user_context),
    analytics_service: BigQueryAnalyticsService = Depends(get_bigquery_analytics_service)
):
    """Get recommended next steps for a student"""
    
    user_id = user_context["user_id"]
    
    # Validate access
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} analytics"
            )
    
    # Check cache (5 minute TTL for recommendations)
    cache_key = get_cache_key("recommendations", student_id=student_id, 
                             subject=subject, limit=limit)
    
    cached_result = get_from_cache(cache_key, ttl_minutes=5)
    if cached_result:        
        return cached_result
    
    try:
        logger.info(f"User {user_context['email']} generating recommendations for student {student_id}")
        
        # Fetch from BigQuery
        recommendations = await analytics_service.get_recommendations(
            student_id, subject, limit
        )
        
        # Cache the result
        set_cache(cache_key, recommendations)
        
        # Log success
        high_priority_count = len([r for r in recommendations if r.get('priority') == 'high'])
                
        return recommendations
        
    except Exception as e:        
        logger.error(f"Recommendations error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, 
            detail=f"Error generating recommendations: {str(e)}"
        )

@router.get("/student/{student_id}/score-distribution", response_model=ScoreDistributionResponse)
async def get_score_distribution(
    student_id: int,
    subject: str = Query(..., description="Subject to analyze (e.g., 'Language Arts')"),
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    grade: Optional[str] = Query(None, description="Grade whose published curriculum to join against"),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    user_context: dict = Depends(get_user_context),
    analytics_service: FirestoreAnalyticsService = Depends(get_firestore_analytics_service)
):
    """Get score distribution histograms across subject, units, and skills"""

    user_id = user_context["user_id"]

    # Validate access
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} score distribution"
            )

    # Check cache (10 minute TTL)
    cache_key = get_cache_key(
        "score_distribution",
        student_id=student_id,
        subject=subject,
        start_date=start_date,
        end_date=end_date,
        grade=grade
    )

    cached_result = get_from_cache(cache_key, ttl_minutes=10)
    if cached_result:
        cached_result["cached"] = True
        return ScoreDistributionResponse(**cached_result)

    try:
        logger.info(f"User {user_context['email']} retrieving score distribution for student {student_id}, subject {subject}")

        # Fetch from Firestore (real-time)
        distribution_data = await analytics_service.get_score_distribution(
            student_id=student_id,
            subject=subject,
            start_date=start_date,
            end_date=end_date,
            grade=grade
        )

        result = ScoreDistributionResponse(
            student_id=student_id,
            subject=subject,
            date_range=distribution_data["date_range"],
            distributions=distribution_data["distributions"],
            cached=False
        )

        # Cache the result
        set_cache(cache_key, result.dict())

        logger.info(f"Score distribution retrieved: {len(distribution_data['distributions'])} items for student {student_id}")
        return result

    except Exception as e:
        logger.error(f"Score distribution error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving score distribution: {str(e)}"
        )

@router.get("/student/{student_id}/score-trends", response_model=ScoreTrendsResponse)
async def get_score_trends(
    student_id: int,
    granularity: str = Query(..., regex="^(weekly|monthly)$", description="Time granularity: 'weekly' or 'monthly'"),
    lookback_weeks: Optional[int] = Query(52, ge=1, le=104, description="Weeks to look back (for weekly granularity)"),
    lookback_months: Optional[int] = Query(12, ge=1, le=24, description="Months to look back (for monthly granularity)"),
    subjects: Optional[str] = Query(None, description="Comma-separated list of subjects to filter"),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    user_context: dict = Depends(get_user_context),
    analytics_service: FirestoreAnalyticsService = Depends(get_firestore_analytics_service)
):
    """Get score trends over time at subject level"""

    user_id = user_context["user_id"]

    # Validate access
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} score trends"
            )

    # Parse subjects if provided
    subjects_list = None
    if subjects:
        subjects_list = [s.strip() for s in subjects.split(",")]

    # Check cache (15 minute TTL)
    cache_key = get_cache_key(
        "score_trends",
        student_id=student_id,
        granularity=granularity,
        lookback_weeks=lookback_weeks,
        lookback_months=lookback_months,
        subjects=subjects
    )

    cached_result = get_from_cache(cache_key, ttl_minutes=15)
    if cached_result:
        cached_result["cached"] = True
        return ScoreTrendsResponse(**cached_result)

    try:
        logger.info(f"User {user_context['email']} retrieving score trends for student {student_id}, granularity {granularity}")

        # Fetch from Firestore (real-time)
        trends_data = await analytics_service.get_score_trends(
            student_id=student_id,
            granularity=granularity,
            lookback_weeks=lookback_weeks if granularity == "weekly" else None,
            lookback_months=lookback_months if granularity == "monthly" else None,
            subjects=subjects_list
        )

        result = ScoreTrendsResponse(
            student_id=student_id,
            granularity=granularity,
            date_range=trends_data["date_range"],
            trends=trends_data["trends"],
            cached=False
        )

        # Cache the result
        set_cache(cache_key, result.dict())

        total_periods = sum(len(t["periods"]) for t in trends_data["trends"])
        logger.info(f"Score trends retrieved: {len(trends_data['trends'])} subjects, {total_periods} total periods for student {student_id}")
        return result

    except Exception as e:
        logger.error(f"Score trends error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving score trends: {str(e)}"
        )

# ============================================================================
# ADMIN ENDPOINTS - Simplified
# ============================================================================

@router.post("/etl/sync")
async def trigger_etl_sync(
    sync_type: str = Query("incremental", regex="^(incremental|full)$"),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    user_context: dict = Depends(get_user_context),
    etl_service: BigQueryETLService = Depends(get_bigquery_etl_service)
):
    """Trigger ETL sync and clear cache when data changes"""
    
    user_id = user_context["user_id"]
    
    try:
        logger.info(f"User {user_context['email']} triggering {sync_type} ETL sync")
        
        if sync_type == "full":
            result = await etl_service.run_full_sync()
        else:
            # Run incremental sync
            results = {}
            results['attempts'] = await etl_service.sync_attempts_from_firestore(incremental=True)
            results['reviews'] = await etl_service.sync_reviews_from_firestore(incremental=True)
            
            total_records = sum(r.get('records_processed', 0) for r in results.values())
            success_count = sum(1 for r in results.values() if r.get('success', False))
            
            result = {
                'success': success_count == len(results),
                'total_records_processed': total_records,
                'results': results,
                'sync_type': 'incremental'
            }
        
        # Clear cache after successful sync
        if result.get('success', False):
            analytics_cache.clear()
                        
        return result
        
    except Exception as e:
        logger.error(f"ETL error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error in ETL sync: {str(e)}"
        )

@router.post("/cache/clear")
async def clear_analytics_cache(
    background_tasks: BackgroundTasks = BackgroundTasks(),
    user_context: dict = Depends(get_user_context)
):
    """Clear all analytics cache - admin operation"""
    user_id = user_context["user_id"]
    
    try:
        cache_size_before = len(analytics_cache)
        analytics_cache.clear()
                
        return {
            "success": True, 
            "message": "Analytics cache cleared",
            "entries_cleared": cache_size_before
        }
    except Exception as e:
        logger.error(f"Cache clear error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error clearing cache: {str(e)}"
        )

@router.get("/cache/stats")
async def get_cache_stats(user_context: dict = Depends(get_user_context)):
    """Get cache statistics"""
    try:
        total_entries = len(analytics_cache)
        cache_types = {}
        
        for key in analytics_cache.keys():
            cache_type = key.split(':')[0]
            cache_types[cache_type] = cache_types.get(cache_type, 0) + 1
        
        return {
            "total_entries": total_entries,
            "cache_types": cache_types,
            "sample_keys": [k for k in list(analytics_cache.keys())[:5]]
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error getting cache stats: {str(e)}"
        )

@router.get("/student/{student_id}/subject-recommendations")
async def get_subject_recommendations(
    student_id: int,
    subject: str = Query(..., description="Subject to get recommendations for"),
    count: Optional[int] = Query(5, ge=1, le=10, description="Number of recommendations to return"),
    user_context: dict = Depends(get_user_context),
    ai_service: AIRecommendationService = Depends(get_ai_recommendation_service)
):
    """Get AI-powered skill recommendations for a specific subject"""
    
    # Validate access - consistent with other analytics endpoints
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} subject recommendations"
            )
    
    try:
        logger.info(f"User {user_context['email']} requesting subject recommendations for student {student_id}, subject {subject}")
        
        recommendations = await ai_service.get_subject_skill_recommendations(
            student_id=student_id,
            subject=subject,
            count=count
        )
        return {
            "student_id": student_id,
            "subject": subject,
            "recommendations": recommendations,
            "generated_at": datetime.utcnow().isoformat()
        }
    except Exception as e:
        logger.error(f"Error getting subject recommendations: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate recommendations")

# ============================================================================
# ENHANCED ANALYTICS ENDPOINTS - Phase 2: Detailed Recent Activity
# ============================================================================

@router.get("/student/{student_id}/recent-activity-detailed")
async def get_detailed_recent_activity(
    student_id: int,
    hours: int = Query(24, ge=1, le=168, description="Hours of recent activity to fetch"),
    subject: Optional[str] = Query(None, description="Filter by subject"),
    include_reviews: bool = Query(True, description="Include reviews and problem context"),
    limit: int = Query(100, ge=1, le=500, description="Maximum number of activities"),
    grade: Optional[str] = Query(None, description="Grade whose published curriculum to join against"),
    user_context: dict = Depends(get_user_context),
    analytics_service: FirestoreAnalyticsService = Depends(get_firestore_analytics_service)
):
    """Get detailed recent activity with reviews and problem context"""
    
    user_id = user_context["user_id"]
    
    # Validate access
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} detailed activity"
            )
    
    # Check cache (5 minute TTL for recent activity)
    cache_key = get_cache_key(
        "detailed_recent_activity",
        student_id=student_id,
        hours=hours,
        subject=subject,
        include_reviews=include_reviews,
        limit=limit,
        grade=grade
    )
    
    cached_result = get_from_cache(cache_key, ttl_minutes=5)
    if cached_result:        
        return cached_result
    
    try:
        logger.info(f"User {user_context['email']} retrieving detailed recent activity for student {student_id}")
        
        # Fetch from Firestore (real-time)
        activities = await analytics_service.get_detailed_recent_activity(
            student_id=student_id,
            hours=hours,
            subject=subject,
            include_reviews=include_reviews,
            limit=limit,
            grade=grade
        )
        
        result = {
            "student_id": student_id,
            "time_window_hours": hours,
            "subject_filter": subject,
            "include_reviews": include_reviews,
            "total_activities": len(activities),
            "activities": activities,
            "generated_at": datetime.utcnow().isoformat()
        }
        
        # Cache the result
        set_cache(cache_key, result)
        
        logger.info(f"Retrieved {len(activities)} detailed recent activities for student {student_id}")
        return result
        
    except Exception as e:        
        logger.error(f"Detailed recent activity error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, 
            detail=f"Error retrieving detailed recent activity: {str(e)}"
        )

@router.get("/student/{student_id}/mistake-patterns")
async def get_mistake_patterns(
    student_id: int,
    subject: Optional[str] = Query(None, description="Filter by subject"),
    days: int = Query(30, ge=1, le=365, description="Days to analyze for patterns"),
    min_feedback_length: int = Query(20, ge=10, le=100, description="Minimum feedback length to consider"),
    grade: Optional[str] = Query(None, description="Grade whose published curriculum to join against"),
    user_context: dict = Depends(get_user_context),
    analytics_service: FirestoreAnalyticsService = Depends(get_firestore_analytics_service)
):
    """Analyze mistake patterns from reviews feedback data"""
    
    user_id = user_context["user_id"]
    
    # Validate access
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} mistake patterns"
            )
    
    # Check cache (15 minute TTL for mistake patterns)
    cache_key = get_cache_key(
        "mistake_patterns",
        student_id=student_id,
        subject=subject,
        days=days,
        min_feedback_length=min_feedback_length,
        grade=grade
    )
    
    cached_result = get_from_cache(cache_key, ttl_minutes=15)
    if cached_result:        
        return cached_result
    
    try:
        logger.info(f"User {user_context['email']} analyzing mistake patterns for student {student_id}")
        
        # Fetch from Firestore (real-time)
        patterns = await analytics_service.get_mistake_patterns(
            student_id=student_id,
            subject=subject,
            days=days,
            min_feedback_length=min_feedback_length,
            grade=grade
        )
        
        # Cache the result
        set_cache(cache_key, patterns)
        
        logger.info(f"Analyzed mistake patterns for student {student_id}: {len(patterns.get('mistake_patterns', []))} patterns found")
        return patterns
        
    except Exception as e:        
        logger.error(f"Mistake patterns error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, 
            detail=f"Error analyzing mistake patterns: {str(e)}"
        )

@router.get("/student/{student_id}/engagement-metrics")
async def get_engagement_metrics(
    student_id: int,
    subject: Optional[str] = Query(None, description="Filter by subject"),
    days: int = Query(7, ge=1, le=90, description="Days to analyze for engagement"),
    user_context: dict = Depends(get_user_context),
    analytics_service: FirestoreAnalyticsService = Depends(get_firestore_analytics_service)
):
    """Get engagement metrics from reviews and attempts data"""
    
    user_id = user_context["user_id"]
    
    # Validate access
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} engagement metrics"
            )
    
    # Check cache (10 minute TTL for engagement metrics)
    cache_key = get_cache_key(
        "engagement_metrics", 
        student_id=student_id, 
        subject=subject,
        days=days
    )
    
    cached_result = get_from_cache(cache_key, ttl_minutes=10)
    if cached_result:        
        return cached_result
    
    try:
        logger.info(f"User {user_context['email']} retrieving engagement metrics for student {student_id}")
        
        # Fetch from Firestore (real-time)
        engagement = await analytics_service.get_engagement_metrics(
            student_id=student_id,
            subject=subject,
            days=days
        )
        
        # Cache the result
        set_cache(cache_key, engagement)
        
        logger.info(f"Retrieved engagement metrics for student {student_id}: {engagement['summary']['total_active_days']} active days")
        return engagement
        
    except Exception as e:
        logger.error(f"Engagement metrics error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving engagement metrics: {str(e)}"
        )

# ============================================================================
# CANONICAL STUDENT PROFILE ENDPOINT
# ============================================================================

@router.get("/student/{student_id}/profile")
async def get_student_profile(
    student_id: int,
    days: int = Query(7, ge=1, le=90, description="Window for the recent-activity block"),
    user_context: dict = Depends(get_user_context),
    analytics_service: FirestoreAnalyticsService = Depends(get_firestore_analytics_service)
):
    """Canonical one-call profile read for the student profile page.

    Composes the whole read model:
      - engagement: XP / level / streak / badges — the STORED Cosmos values
        written by the engagement engine (the single source; do not recompute).
        Null when requesting another student's profile (Cosmos profiles are
        keyed by the caller's firebase_uid, not student_id).
      - totals: lifetime attempt counters from students/{sid}/profile/summary (L2).
      - recent: last-N-days window from daily_rollups (L2).
      - skill_state: per-subject mastery-lifecycle gate counts (L1).
    """
    user_id = user_context["user_id"]

    # Validate access
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} profile"
            )

    cache_key = get_cache_key("student_profile", student_id=student_id, days=days)
    cached_result = get_from_cache(cache_key, ttl_minutes=2)
    if cached_result:
        return cached_result

    try:
        logger.info(f"User {user_context['email']} retrieving profile for student {student_id}")

        profile = await analytics_service.get_student_profile(student_id=student_id, days=days)

        # Attach canonical XP/level/streak from the Cosmos user profile — only
        # when the caller IS this student (profiles are keyed by firebase_uid).
        engagement = None
        firebase_uid = user_context.get("firebase_uid")
        if firebase_uid and user_context["student_id"] == student_id:
            try:
                user_profile = await user_profiles_service.get_user_profile(firebase_uid)
                if user_profile:
                    engagement = {
                        "total_xp": getattr(user_profile, "total_xp", 0),
                        "current_level": getattr(user_profile, "current_level", 1),
                        "xp_for_next_level": getattr(user_profile, "xp_for_next_level", None),
                        "current_streak": getattr(user_profile, "current_streak", 0),
                        "longest_streak": getattr(user_profile, "longest_streak", 0),
                        "badges": getattr(user_profile, "badges", []) or [],
                    }
            except Exception as e:
                logger.warning(f"Could not attach engagement block for student {student_id}: {e}")
        profile["engagement"] = engagement

        set_cache(cache_key, profile)
        return profile

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Student profile error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving student profile: {str(e)}"
        )


@router.get("/student/{student_id}/part-tries")
async def get_part_tries(
    student_id: int,
    since: Optional[str] = Query(None, description="ISO time: only attempts at or after it"),
    limit: int = Query(500, ge=1, le=500),
    responses: bool = Query(False, description="Also read first answers from the reviews of attempts that saved no tries"),
    user_context: dict = Depends(get_user_context),
    analytics_service: FirestoreAnalyticsService = Depends(get_firestore_analytics_service)
):
    """The tries behind "How is she doing with...?": what each problem asked and the child's first answer.

    Returns FirestoreService.get_part_tries. The frontend owns what the tries mean and what is said about them.
    """
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} tries"
            )
    try:
        return await analytics_service.fs.get_part_tries(student_id, limit=limit, since=since, responses=responses)
    except Exception as e:
        logger.error(f"Part tries error for student {student_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error retrieving tries"
        )


@router.get("/student/{student_id}/components")
async def get_component_mastery(
    student_id: int,
    kind: str = Query(..., pattern=r"^[a-z][a-z0-9_]{0,31}$", description="Component kind, e.g. letter_sound"),
    user_context: dict = Depends(get_user_context),
    analytics_service: FirestoreAnalyticsService = Depends(get_firestore_analytics_service)
):
    """Per-student tallies one level below the subskill (app/services/component_mastery.py).

    Returns {kind, components: {id: {attempts, correct, last_at}}, updated_at}.
    The frontend owns what the ids mean and the order they are shown in.
    """
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} components"
            )
    try:
        return await analytics_service.fs.get_component_mastery(student_id, kind)
    except Exception as e:
        logger.error(f"Component mastery error for student {student_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving component mastery: {str(e)}"
        )


@router.get("/student/{student_id}/report")
async def get_progress_report(
    student_id: int,
    grade: Optional[str] = Query(None, description="Grade code (K, 1, ...); defaults to the grade of record"),
    user_context: dict = Depends(get_user_context),
    analytics_service: FirestoreAnalyticsService = Depends(get_firestore_analytics_service)
):
    """Progress report: the facts behind "how is my child doing?".

    Practice by week, the grade map from mastery gates, recent masteries,
    current work, struggles and recorded mistake patterns, interests, and the
    evidence base. Numbers only; see app/services/progress_report.py.
    """
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} report"
            )

    cache_key = get_cache_key("progress_report", student_id=student_id, grade=grade)
    cached_result = get_from_cache(cache_key, ttl_minutes=5)
    if cached_result:
        return cached_result

    try:
        report = await ProgressReportService(analytics_service.fs).get_report(student_id, grade=grade)
        set_cache(cache_key, report)
        return report
    except Exception as e:
        logger.error(f"Progress report error for student {student_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error building progress report: {str(e)}"
        )


@router.get("/student/{student_id}/report/narrative")
async def get_progress_report_narrative(
    student_id: int,
    grade: Optional[str] = Query(None, description="Grade code (K, 1, ...); defaults to the grade of record"),
    name: Optional[str] = Query(None, max_length=60, description="What the report calls the learner"),
    user_context: dict = Depends(get_user_context),
    analytics_service: FirestoreAnalyticsService = Depends(get_firestore_analytics_service)
):
    """Prose for the progress report: the model narrative over the report facts,
    parent-facing skill sentences, and at-home tips. Every part may be absent;
    the page keeps its templated text for anything missing.
    See app/services/progress_report_narrative.py.
    """
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} report"
            )
    display = (name or "").strip() or f"Student {student_id}"
    cache_key = get_cache_key("progress_report_narrative", student_id=student_id, grade=grade, name=display)
    cached_result = get_from_cache(cache_key, ttl_minutes=5)
    if cached_result:
        return cached_result
    try:
        report_key = get_cache_key("progress_report", student_id=student_id, grade=grade)
        report = get_from_cache(report_key, ttl_minutes=5)
        if not report:
            report = await ProgressReportService(analytics_service.fs).get_report(student_id, grade=grade)
            set_cache(report_key, report)
        result = await get_progress_narrative(analytics_service.fs, student_id, report, display)
        set_cache(cache_key, result)
        return result
    except Exception as e:
        logger.error(f"Progress report narrative error for student {student_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error writing progress report text: {str(e)}"
        )


@router.get("/student/{student_id}/session-targets")
async def get_session_targets(
    student_id: int,
    subject: str = Query(..., description="Subject to select targets in (e.g. 'Mathematics')"),
    grade: Optional[str] = Query(None, description="Grade filter — pass it whenever known (bare subject resolves ambiguously)"),
    count: int = Query(4, ge=1, le=5, description="How many target subskills to pick (1 is a whole PreK lesson)"),
    user_context: dict = Depends(get_user_context),
    analytics_service: FirestoreAnalyticsService = Depends(get_firestore_analytics_service)
):
    """IRT session-scope selector — Lesson Entry Contract fill mode #3.

    Picks the next lesson's target subskills from knowledge-graph state
    (P(correct) at hardest-assigned-mode β vs mastery-gate thresholds):
    "confirm" targets the model believes are ready to advance a gate, and
    "learn" targets closest to the decision boundary. Returns
    preBuiltObjectives-shaped picks with per-pick reasons, ready for the
    Lesson Builder tray / useExhibitSession.generate.
    """
    user_id = user_context["user_id"]

    # Validate access
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} analytics"
            )

    cache_key = get_cache_key(
        "session_targets",
        student_id=student_id, subject=subject, grade=grade, count=count,
    )
    cached_result = get_from_cache(cache_key, ttl_minutes=1)
    if cached_result:
        return cached_result

    try:
        logger.info(
            f"User {user_context['email']} selecting session targets for "
            f"student {student_id}, subject={subject}, grade={grade}"
        )
        result = await analytics_service.select_session_targets(
            student_id, subject, grade=grade, count=count
        )
        set_cache(cache_key, result)
        return result

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Session targets error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error selecting session targets: {str(e)}"
        )


class SessionProgressTarget(BaseModel):
    subskillId: str
    skillId: str


class SessionProgressRequest(BaseModel):
    subject: str
    grade: Optional[str] = None
    since: str  # ISO timestamp — start of the lesson window
    targets: List[SessionProgressTarget]


@router.post("/student/{student_id}/session-progress")
async def get_session_progress(
    student_id: int,
    body: SessionProgressRequest,
    user_context: dict = Depends(get_user_context),
    analytics_service: FirestoreAnalyticsService = Depends(get_firestore_analytics_service)
):
    """Before/after IRT state for the subskills a lesson exercised.

    Powers the lesson-review close-out: per targeted subskill, P(correct)
    before the lesson (from timestamped theta_history) vs now, plus mastery
    gate before/after. Uncached — the whole point is showing the movement
    this session just caused.
    """
    user_id = user_context["user_id"]

    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} analytics"
            )

    if not body.targets:
        return {
            "student_id": student_id, "subject": body.subject,
            "grade": body.grade, "since": body.since, "targets": [],
        }

    try:
        return await analytics_service.get_subskill_progress_delta(
            student_id,
            body.subject,
            [{"subskill_id": t.subskillId, "skill_id": t.skillId} for t in body.targets],
            body.since,
            grade=body.grade,
        )
    except Exception as e:
        logger.error(f"Session progress error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error computing session progress: {str(e)}"
        )

# ============================================================================
# KNOWLEDGE GRAPH PROGRESS ENDPOINT (Pulse-native)
# ============================================================================

@router.get("/student/{student_id}/knowledge-graph", response_model=KnowledgeGraphProgressResponse)
async def get_knowledge_graph_progress(
    student_id: int,
    subject: str = Query(..., description="Subject to query DAG for (e.g., 'Mathematics')"),
    include_nodes: bool = Query(True, description="Include per-node detail array"),
    depth_limit: Optional[int] = Query(None, ge=0, description="Only return nodes up to this topological depth"),
    user_context: dict = Depends(get_user_context),
    analytics_service: FirestoreAnalyticsService = Depends(get_firestore_analytics_service)
):
    """Get knowledge graph progress for a student in a subject.

    Returns DAG coverage summary (mastered, inferred, in-progress, frontier, locked),
    frontier position, leapfrog history, and optionally per-node detail with theta,
    gate state, and prerequisite/dependent edges.

    This is the anchor analytics view for Pulse — it surfaces the DAG structure
    that Pulse operates on, showing where the student sits in the curriculum graph.
    """

    user_id = user_context["user_id"]

    # Validate access
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} knowledge graph"
            )

    # Check cache (2 minute TTL — matches FirestoreAnalyticsService internal cache)
    cache_key = get_cache_key(
        "knowledge_graph",
        student_id=student_id,
        subject=subject,
        include_nodes=include_nodes,
        depth_limit=depth_limit
    )

    cached_result = get_from_cache(cache_key, ttl_minutes=2)
    if cached_result:
        cached_result["cached"] = True
        return KnowledgeGraphProgressResponse(**cached_result)

    try:
        logger.info(
            f"User {user_context['email']} retrieving knowledge graph progress "
            f"for student {student_id}, subject {subject}"
        )

        result_data = await analytics_service.get_knowledge_graph_progress(
            student_id=student_id,
            subject=subject,
            include_nodes=include_nodes,
            depth_limit=depth_limit,
            # Grade-scope the graph lookup so a K student never gets a Grade 1
            # graph via first-doc-wins scanning. For the common self-view case
            # the requester's grade is the student's grade.
            grade=user_context.get("grade_level"),
        )

        result = KnowledgeGraphProgressResponse(**result_data, cached=False)

        # Cache the result
        set_cache(cache_key, result.dict())

        logger.info(
            f"Knowledge graph progress: {result.total_nodes} nodes, "
            f"{result.mastered_direct} mastered, {result.mastered_inferred} inferred, "
            f"{len(result.frontier_node_ids)} frontier for student {student_id}"
        )
        return result

    except ValueError as e:
        logger.warning(f"Knowledge graph not found: {e}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Curriculum graph not found for subject '{subject}': {str(e)}"
        )
    except Exception as e:
        logger.error(f"Knowledge graph progress error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving knowledge graph progress: {str(e)}"
        )

# ============================================================================
# PULSE SESSION HISTORY ENDPOINT
# ============================================================================

@router.get("/student/{student_id}/pulse-sessions", response_model=PulseSessionHistoryResponse)
async def get_pulse_session_history(
    student_id: int,
    subject: Optional[str] = Query(None, description="Filter by subject"),
    limit: int = Query(50, ge=1, le=200, description="Max sessions to return"),
    include_theta: bool = Query(True, description="Include theta trajectory points"),
    user_context: dict = Depends(get_user_context),
    analytics_service: FirestoreAnalyticsService = Depends(get_firestore_analytics_service)
):
    """Get Pulse session history with band breakdowns, leapfrog events, and theta trajectory.

    Returns a chronological list of Pulse sessions showing per-band success rates
    (frontier/current/review), leapfrog events per session, and aggregate metrics.
    Optionally includes theta trajectory across sessions for skill ability tracking.
    """

    user_id = user_context["user_id"]

    # Validate access
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} pulse sessions"
            )

    # Check cache (2 minute TTL)
    cache_key = get_cache_key(
        "pulse_sessions",
        student_id=student_id,
        subject=subject,
        limit=limit,
        include_theta=include_theta
    )

    cached_result = get_from_cache(cache_key, ttl_minutes=2)
    if cached_result:
        cached_result["cached"] = True
        return PulseSessionHistoryResponse(**cached_result)

    try:
        logger.info(
            f"User {user_context['email']} retrieving pulse session history "
            f"for student {student_id}, subject {subject}"
        )

        result_data = await analytics_service.get_pulse_session_history(
            student_id=student_id,
            subject=subject,
            limit=limit,
            include_theta_trajectory=include_theta,
        )

        result = PulseSessionHistoryResponse(**result_data, cached=False)

        # Cache the result
        set_cache(cache_key, result.dict())

        logger.info(
            f"Pulse session history: {result.total_sessions} sessions, "
            f"{result.total_leapfrogs} leapfrogs for student {student_id}"
        )
        return result

    except Exception as e:
        logger.error(f"Pulse session history error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving pulse session history: {str(e)}"
        )

# ============================================================================
# ASSESSMENT ANALYTICS ENDPOINTS
# ============================================================================

@router.get("/student/{student_id}/assessments/overview", response_model=AssessmentOverviewResponse)
async def get_assessment_overview(
    student_id: int,
    subject: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    user_context: dict = Depends(get_user_context),
    analytics_service: BigQueryAnalyticsService = Depends(get_bigquery_analytics_service)
):
    """Get assessment overview with trends and recent assessments"""

    user_id = user_context["user_id"]

    # Validate user can access this student's data
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} analytics"
            )

    # Check cache first (20 minute TTL)
    cache_key = get_cache_key("assessment_overview", student_id=student_id,
                             subject=subject, start_date=start_date, end_date=end_date)

    cached_result = get_from_cache(cache_key, ttl_minutes=20)
    if cached_result:
        cached_result["cached"] = True
        return AssessmentOverviewResponse(**cached_result)

    try:
        logger.info(f"User {user_context['email']} generating assessment overview for student {student_id}")

        # Fetch from BigQuery
        overview = await analytics_service.get_assessment_overview(
            student_id, subject, start_date, end_date
        )

        result = AssessmentOverviewResponse(**overview, cached=False)

        # Cache the result
        set_cache(cache_key, result.dict())

        return result

    except Exception as e:
        logger.error(f"Assessment overview error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving assessment overview: {str(e)}"
        )

@router.get("/student/{student_id}/assessments/performance", response_model=AssessmentPerformanceResponse)
async def get_assessment_performance(
    student_id: int,
    subject: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    user_context: dict = Depends(get_user_context),
    analytics_service: BigQueryAnalyticsService = Depends(get_bigquery_analytics_service)
):
    """Get performance analysis showing high and low performance areas"""

    user_id = user_context["user_id"]

    # Validate user can access this student's data
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} analytics"
            )

    # Check cache first (20 minute TTL)
    cache_key = get_cache_key("assessment_performance", student_id=student_id,
                             subject=subject, start_date=start_date, end_date=end_date)

    cached_result = get_from_cache(cache_key, ttl_minutes=20)
    if cached_result:
        cached_result["cached"] = True
        return AssessmentPerformanceResponse(**cached_result)

    try:
        logger.info(f"User {user_context['email']} generating assessment performance for student {student_id}")

        # Fetch from BigQuery
        performance = await analytics_service.get_assessment_performance(
            student_id, subject, start_date, end_date
        )

        result = AssessmentPerformanceResponse(**performance, cached=False)

        # Cache the result
        set_cache(cache_key, result.dict())

        return result

    except Exception as e:
        logger.error(f"Assessment performance error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving assessment performance: {str(e)}"
        )

@router.get("/student/{student_id}/assessments/history", response_model=List[AssessmentHistoryItem])
async def get_assessment_history(
    student_id: int,
    subject: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    limit: int = Query(20, ge=1, le=100),
    user_context: dict = Depends(get_user_context),
    analytics_service: BigQueryAnalyticsService = Depends(get_bigquery_analytics_service)
):
    """Get filterable list of all assessments"""

    user_id = user_context["user_id"]

    # Validate user can access this student's data
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} analytics"
            )

    # Check cache first (10 minute TTL)
    cache_key = get_cache_key("assessment_history", student_id=student_id,
                             subject=subject, start_date=start_date, end_date=end_date, limit=limit)

    cached_result = get_from_cache(cache_key, ttl_minutes=10)
    if cached_result:
        return [AssessmentHistoryItem(**item) for item in cached_result]

    try:
        logger.info(f"User {user_context['email']} generating assessment history for student {student_id}")

        # Fetch from BigQuery
        history = await analytics_service.get_assessment_history(
            student_id, subject, start_date, end_date, limit
        )

        result = [AssessmentHistoryItem(**item) for item in history]

        # Cache the result
        set_cache(cache_key, [item.dict() for item in result])

        return result

    except Exception as e:
        logger.error(f"Assessment history error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving assessment history: {str(e)}"
        )

@router.get("/student/{student_id}/assessments/{assessment_id}", response_model=AssessmentDetailsResponse)
async def get_assessment_details(
    student_id: int,
    assessment_id: str,
    user_context: dict = Depends(get_user_context),
    analytics_service: BigQueryAnalyticsService = Depends(get_bigquery_analytics_service)
):
    """Get detailed drill-down for a single assessment"""

    user_id = user_context["user_id"]

    # Validate user can access this student's data
    if user_context["student_id"] != student_id:
        if not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied to student {student_id} analytics"
            )

    # Check cache first (20 minute TTL)
    cache_key = get_cache_key("assessment_details", student_id=student_id, assessment_id=assessment_id)

    cached_result = get_from_cache(cache_key, ttl_minutes=20)
    if cached_result:
        cached_result["cached"] = True
        return AssessmentDetailsResponse(**cached_result)

    try:
        logger.info(f"User {user_context['email']} generating assessment details for {assessment_id}")

        # Fetch from BigQuery
        details = await analytics_service.get_assessment_details(student_id, assessment_id)

        if not details:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Assessment {assessment_id} not found for student {student_id}"
            )

        result = AssessmentDetailsResponse(**details, cached=False)

        # Cache the result
        set_cache(cache_key, result.dict())

        return result

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Assessment details error for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving assessment details: {str(e)}"
        )

# ============================================================================
# HEALTH CHECK ENDPOINT
# ============================================================================

@router.get("/health")
async def analytics_health_check(
    user_context: dict = Depends(get_user_context),
    firestore_analytics: FirestoreAnalyticsService = Depends(get_firestore_analytics_service),
    bq_analytics_service: BigQueryAnalyticsService = Depends(get_bigquery_analytics_service),
    etl_service: BigQueryETLService = Depends(get_bigquery_etl_service),
    ai_service: AIRecommendationService = Depends(get_ai_recommendation_service)
):
    """Health check with user context"""
    user_id = user_context["user_id"]

    try:
        # Check Firestore analytics service (primary for 8 endpoints)
        fs_analytics_health = await firestore_analytics.health_check()

        # Check BQ analytics service (still used for assessments)
        bq_analytics_health = await bq_analytics_service.health_check()

        # Check ETL status (still used for assessment data)
        etl_status = await etl_service.get_sync_status()

        # Check AI service
        ai_health = await ai_service.health_check()

        # Overall health — Firestore analytics is the primary concern now
        overall_healthy = (
            fs_analytics_health.get('status') == 'healthy' and
            ai_health.get('status') == 'healthy'
        )

        return {
            "status": "healthy" if overall_healthy else "unhealthy",
            "firestore_analytics_service": fs_analytics_health,
            "bigquery_analytics_service": bq_analytics_health,
            "ai_recommendation_service": ai_health,
            "etl_status": etl_status,
            "cache_entries": len(analytics_cache),
            "user_context": {
                "user_id": user_id,
                "email": user_context.get("email"),
                "student_id": user_context.get("student_id")
            },
            "version": "7.0.0",  # Firestore analytics migration
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "error": str(e),
            "user_id": user_id,
            "timestamp": datetime.now().isoformat()
        }

# ============================================================================
# LEARNER MODEL (two-layer graph model, shadow — WORKSTREAMS 7.4d)
# ============================================================================

LEARNER_MODEL_SUBJECTS = ("MATHEMATICS", "LANGUAGE_ARTS", "SCIENCE", "SOCIAL_STUDIES")


def _check_student_access(user_context: dict, student_id: int) -> None:
    if user_context["student_id"] != student_id and not getattr(settings, 'ALLOW_ANY_STUDENT_ANALYTICS', False):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail=f"Access denied to student {student_id}")


@router.get("/student/{student_id}/learner-model")
async def get_learner_model(
    student_id: int,
    subject: Optional[str] = Query(None, description="One subject; omitted = every published learner graph"),
    top: int = Query(8, ge=1, le=50),
    user_context: dict = Depends(get_user_context),
    learner_state=Depends(get_learner_state_service),
):
    """The stored two-layer state as a profile section: per subject, what the
    model believes is mastered, what the student is ready to learn next (all
    prerequisites mastered, not yet mastered) and what they are working on.
    Reads one doc per subject; never replays history. Shadow: nothing that
    picks content reads this yet."""
    _check_student_access(user_context, student_id)
    subjects = [subject] if subject else list(LEARNER_MODEL_SUBJECTS)
    out = []
    for s in subjects:
        sec = await learner_state.profile(student_id, s, top=top)
        if sec is not None:
            out.append(sec)
    return {"student_id": student_id, "subjects": out}


@router.get("/student/{student_id}/learner-model/influence")
async def get_learner_model_influence(
    student_id: int,
    since: str = Query(..., description="ISO timestamp: start of the lesson or Pulse session"),
    until: Optional[str] = Query(None),
    subject: Optional[str] = Query(None),
    top: int = Query(10, ge=1, le=50),
    user_context: dict = Depends(get_user_context),
    learner_state=Depends(get_learner_state_service),
):
    """What the answers since `since` did to the model: the subskills practised
    (P(right) before -> after), the prerequisites they gave evidence for
    (upstream) and the next skills they made more likely (downstream), plus
    the same per answer. For after-lesson and after-Pulse review."""
    _check_student_access(user_context, student_id)
    return await learner_state.influence(student_id, since, until, subject, top=top)
