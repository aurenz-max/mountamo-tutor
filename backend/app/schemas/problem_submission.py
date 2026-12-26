"""
Problem Submission Schemas

This module contains Pydantic schemas for problem submission and result handling.
Used by the SubmissionService to validate submission data and return structured results.
"""

from pydantic import BaseModel
from typing import Dict, Any, List, Literal, Optional


class LessonContext(BaseModel):
    """Context from the Lumina lesson manifest for curriculum mapping.

    Carries topic/intent/grade information so the backend can resolve
    generic primitives (e.g. compare-contrast) to specific curriculum subskills.
    """
    topic: Optional[str] = None
    grade_level: Optional[str] = None
    component_intent: Optional[str] = None
    primitive_type: Optional[str] = None
    objective_text: Optional[str] = None
    curriculum_subject: Optional[str] = None
    # Primitive's catalog identity (threaded from the frontend so the backend can
    # scope curriculum retrieval to the right subject + use the rich description as
    # the embedding signal). domain is the catalog domain ("math", "literacy", ...).
    primitive_domain: Optional[str] = None
    primitive_description: Optional[str] = None
    # Provenance of the skill/subskill IDs on this submission.
    # "curriculum" / "planner" / "diagnostic" = authoritative IDs from the curriculum graph.
    # "free-form" = no curriculum IDs available — backend should use CurriculumMappingService.
    id_source: Optional[Literal["curriculum", "planner", "diagnostic", "free-form"]] = None
    # The activity practises a skill of its own (a preschool play game). No subskill is guessed from its wording and
    # none is credited: the attempt, its tries and its component tallies are kept as evidence.
    own_skill: bool = False
    # Misconception Loop S6 trace. The authoritative resolution tag also rides
    # problem.metadata for legacy-shape compatibility; this echo is observability.
    remediation_for_primitive_type: Optional[str] = None
    remediation_for_skill_id: Optional[str] = None


class ProblemSubmission(BaseModel):
    """Schema for problem submission requests"""
    subject: str
    problem: Dict[str, Any]
    solution_image: Optional[str] = None  # Optional for interactive problems
    skill_id: str
    subskill_id: Optional[str] = None
    student_answer: Optional[str] = ""
    canvas_used: bool = True
    primitive_response: Optional[Dict[str, Any]] = None  # For interactive problems
    lesson_context: Optional[LessonContext] = None  # For curriculum mapping
    source: Optional[Literal["lesson", "practice", "diagnostic"]] = None  # Eval source tagging (PRD 6.1)


class SubmissionResult(BaseModel):
    """Schema for problem submission results"""
    review: Dict[str, Any]
    competency: Dict[str, Any]
    points_earned: int = 0
    encouraging_message: str = ""
    next_recommendations: List[str] = []
    student_id: Optional[int] = None
    user_id: Optional[str] = None

    # Engagement system fields
    xp_earned: Optional[int] = None
    base_xp: Optional[int] = None
    streak_bonus_xp: Optional[int] = None
    total_xp: Optional[int] = None
    level_up: Optional[bool] = None
    new_level: Optional[int] = None
    previous_level: Optional[int] = None
    current_streak: Optional[int] = None
    previous_streak: Optional[int] = None


class AssessmentContext(BaseModel):
    """Assessment context for batch submissions"""
    assessment_id: str
    subject: str
    student_id: int


class BatchSubmissionRequest(BaseModel):
    """Schema for batch problem submission requests"""
    assessment_context: Optional[AssessmentContext] = None
    submissions: List[ProblemSubmission]


class BatchSubmissionResponse(BaseModel):
    """Schema for batch problem submission results"""
    batch_id: str
    assessment_id: Optional[str] = None
    total_problems: int
    submission_results: List[SubmissionResult]
    batch_submitted_at: str
