"""
Universal Problem Submission Service

This service handles all types of problem submissions in a unified way:
- Legacy package problems (string arrays)
- Structured primitive problems (MCQ, fill-in-blank, matching, etc.)
- Interactive/composable problems
- Canvas/drawing problems

Centralizes all submission logic that was previously in the problems endpoint.
"""

import logging
import uuid
from typing import Dict, Any, Optional
from datetime import datetime

from ..schemas.problem_submission import ProblemSubmission, SubmissionResult
from ..schemas.mcq_problems import MCQSubmission, MCQResponse, MCQOption
from ..services.review import ReviewService
from ..services.competency import CompetencyService
from ..services.problem_converter import ProblemConverter
from ..services.universal_validator import UniversalValidator
from ..shared.question_types import Question, QuestionEvaluation

from .learner_model.service import first_try_from_response
from .component_mastery import clean_component_evidence, clean_part_tries


def activity_of(problem: Optional[Dict[str, Any]]) -> Optional[Dict[str, str]]:
    """What the child played inside a Lumina primitive that hosts many activities (agent-canvas: the canvas's id
    and title), from the submission's `problem.activity_id` / `activity_title`. None when neither is sent."""
    out: Dict[str, str] = {}
    for key in ("id", "title"):
        value = (problem or {}).get(f"activity_{key}")
        if isinstance(value, str) and value.strip():
            out[key] = value.strip()[:120]
    return out or None

logger = logging.getLogger(__name__)


class SubmissionService:
    """Universal problem submission handler"""

    def __init__(self, review_service: ReviewService, competency_service: CompetencyService, cosmos_db=None, user_profiles_service=None, curriculum_mapping_service=None, firestore_service=None):
        self.review_service = review_service
        self.competency_service = competency_service
        self.cosmos_db = cosmos_db
        self.user_profiles_service = user_profiles_service
        self.curriculum_mapping_service = curriculum_mapping_service
        self.firestore_service = firestore_service
    
    async def handle_submission(
        self,
        submission: ProblemSubmission,
        user_context: dict
    ) -> SubmissionResult:
        """
        Universal submission handler using standardized question format.
        Eliminates type detection and branching logic.
        """
        firebase_uid = user_context["firebase_uid"]
        student_id = user_context["student_id"]

        logger.info(f"🟢 [SUBMISSION_SERVICE] ========== HANDLE_SUBMISSION START ==========")
        logger.info(f"🟢 [SUBMISSION_SERVICE] User: {user_context['email']}, Student: {student_id}")
        logger.info(f"🟢 [SUBMISSION_SERVICE] Problem ID: {submission.problem.get('id')}")
        logger.info(f"🟢 [SUBMISSION_SERVICE] Firebase UID: {firebase_uid[:8]}...")

        # Check for remediation tag
        remediation_subskill_id = submission.problem.get('metadata', {}).get('remediation_for_subskill_id')
        if remediation_subskill_id:
            logger.info(f"🎯 [MISCONCEPTION_ENGINE] This submission is for a REMEDIAL problem (subskill: {remediation_subskill_id})")
        else:
            logger.info(f"📝 [SUBMISSION_SERVICE] This is a standard problem submission")

        # Resolve eval source: explicit field > lesson_context presence > "practice"
        eval_source = submission.source
        if not eval_source:
            eval_source = "lesson" if submission.lesson_context else "practice"
        logger.info(f"🏷️ [SUBMISSION_SERVICE] Eval source: {eval_source}")

        try:
            # FAST PATH: Lumina primitives are pre-evaluated on the frontend
            if submission.problem.get('problem_type') == 'lumina_primitive':
                logger.info(f"[SUBMISSION_SERVICE] Lumina primitive detected — using pre-evaluated path")
                return await self._handle_lumina_primitive(submission, user_context)

            # STEP 1: Convert problem to standardized format
            logger.info(f"[SUBMISSION_SERVICE] Converting problem to standardized format")
            standard_question = ProblemConverter.convert_to_standard_question(submission.problem)

            if not standard_question:
                logger.error(f"[SUBMISSION_SERVICE] Failed to convert problem to standard format")
                # Fallback to legacy drawing handler for unsupported formats
                return await self._handle_drawing(submission, user_context)

            logger.info(f"[SUBMISSION_SERVICE] Successfully converted to {standard_question.type} question")

            # STEP 2: Prepare response data for validation
            response_data = {
                'student_answer': submission.student_answer,
                'subject': submission.subject,
                'skill_id': submission.skill_id,
                'subskill_id': submission.subskill_id
            }

            # STEP 3: Validate using universal validator
            logger.info(f"[SUBMISSION_SERVICE] Validating {standard_question.type} submission")
            evaluation = UniversalValidator.validate_submission(
                question=standard_question,
                student_response_data=response_data,
                primitive_response=submission.primitive_response
            )

            logger.info(f"[SUBMISSION_SERVICE] Validation complete - Score: {evaluation.score}, Correct: {evaluation.is_correct}")

            # STEP 4: Convert evaluation to review format
            review = self._convert_evaluation_to_review(evaluation, standard_question)

            # STEP 5: Update competency (attempt_id is shared with the review
            # saved in STEP 6 so the two docs join directly)
            attempt_id = str(uuid.uuid4())
            competency_result = await self._update_competency(
                student_id=student_id,
                skill_id=submission.skill_id or standard_question.metadata.get('skill_id', 'default_skill'),
                subskill_id=submission.subskill_id or standard_question.metadata.get('subskill_id', 'default_subskill'),
                success=evaluation.is_correct,
                subject=submission.subject or standard_question.metadata.get('subject', 'math'),
                evaluation={'score': evaluation.score, 'correct': evaluation.is_correct},
                source=eval_source,
                attempt_id=attempt_id,
            )

            # STEP 5.5: MISCONCEPTION-DRIVEN PRACTICE ENGINE
            # A) Resolve misconception if this was a remedial problem and submission was correct
            # B) Create new misconception if regular problem was answered incorrectly
            logger.info(f"🔍 [MISCONCEPTION_ENGINE] ========== CHECKING FOR MISCONCEPTION RESOLUTION ==========")
            logger.info(f"🔍 [MISCONCEPTION_ENGINE] Evaluation - is_correct: {evaluation.is_correct}, score: {evaluation.score}")

            remediation_successful = False
            misconception_created = False

            if evaluation.is_correct and evaluation.score >= 8:
                # ======================================================================
                # PART A: RESOLVE MISCONCEPTION (student got remedial problem correct)
                # ======================================================================
                logger.info(f"✅ [MISCONCEPTION_ENGINE] Problem answered correctly with high score - checking for remediation tag")
                remediation_subskill_id = submission.problem.get('metadata', {}).get('remediation_for_subskill_id')

                if remediation_subskill_id:
                    logger.info(f"🎯 [MISCONCEPTION_ENGINE] REMEDIATION TAG FOUND: subskill_id={remediation_subskill_id}")

                    if self.user_profiles_service:
                        logger.info(f"🔄 [MISCONCEPTION_ENGINE] Calling user_profiles_service.resolve_misconception()")
                        logger.info(f"🔄 [MISCONCEPTION_ENGINE] Parameters: uid={firebase_uid[:8]}..., subskill_id={remediation_subskill_id}")

                        resolved = await self.user_profiles_service.resolve_misconception(
                            uid=firebase_uid,
                            subskill_id=remediation_subskill_id
                        )

                        if resolved:
                            remediation_successful = True
                            logger.info(f"🎉 [MISCONCEPTION_ENGINE] ✅✅✅ MISCONCEPTION SUCCESSFULLY RESOLVED! ✅✅✅")
                            logger.info(f"🎉 [MISCONCEPTION_ENGINE] Student {student_id} has overcome misconception for subskill {remediation_subskill_id}")
                        else:
                            logger.error(f"❌ [MISCONCEPTION_ENGINE] Failed to resolve misconception - resolve_misconception returned False")
                    else:
                        logger.error(f"❌ [MISCONCEPTION_ENGINE] user_profiles_service not available - cannot resolve misconception")
                else:
                    logger.info(f"📝 [MISCONCEPTION_ENGINE] No remediation tag found - this is a standard problem")
            else:
                # ======================================================================
                # PART B: CREATE MISCONCEPTION (student got problem wrong)
                # ======================================================================
                if not evaluation.is_correct:
                    logger.info(f"❌ [MISCONCEPTION_ENGINE] Problem answered incorrectly - checking if we should identify misconception")

                    # Check if this is a remedial problem - we don't want to create misconceptions from remedial problems
                    if remediation_subskill_id:
                        logger.info(f"⏭️ [MISCONCEPTION_ENGINE] Skipping misconception creation - this is a remedial problem")
                    else:
                        # Extract subskill_id from submission
                        subskill_id = submission.subskill_id or submission.problem.get('metadata', {}).get('subskill', {}).get('id')

                        logger.info(f"🔍 [MISCONCEPTION_ENGINE] Extracted subskill_id: {subskill_id}")
                        logger.info(f"🔍 [MISCONCEPTION_ENGINE] submission.subskill_id: {submission.subskill_id}")
                        logger.info(f"🔍 [MISCONCEPTION_ENGINE] user_profiles_service available: {bool(self.user_profiles_service)}")

                        if subskill_id and subskill_id != 'unknown' and self.user_profiles_service:
                            logger.info(f"🧠 [MISCONCEPTION_ENGINE] ========== INVOKING AI MISCONCEPTION ANALYSIS ==========")
                            logger.info(f"🧠 [MISCONCEPTION_ENGINE] Standard problem answered incorrectly - analyzing root cause with AI")
                            logger.info(f"🧠 [MISCONCEPTION_ENGINE] This will identify WHY the student got it wrong (student-specific)")
                            logger.info(f"🧠 [MISCONCEPTION_ENGINE] NOT just explaining what the correct answer is (problem-specific)")

                            # Use AI to analyze the misconception
                            # Pass the standardized question + evaluation data
                            misconception_text = await self.review_service.analyze_misconception(
                                question=standard_question,
                                evaluation=evaluation
                            )

                            logger.info(f"🔙 [MISCONCEPTION_ENGINE] Returned from AI analysis")

                            if misconception_text:
                                # Store the AI-generated misconception
                                logger.info(f"💾 [MISCONCEPTION_ENGINE] AI analysis successful! Storing student-specific misconception...")
                                logger.info(f"💾 [MISCONCEPTION_ENGINE] Misconception text: \"{misconception_text[:150]}...\"")

                                try:
                                    success = await self.user_profiles_service.add_or_update_misconception(
                                        uid=firebase_uid,
                                        subskill_id=subskill_id,
                                        misconception_text=misconception_text,
                                        assessment_id="practice_session_analysis"  # New source ID for AI-driven analysis
                                    )

                                    if success:
                                        misconception_created = True
                                        logger.info(f"✅ [MISCONCEPTION_ENGINE] ========== AI-DRIVEN MISCONCEPTION STORED ==========")
                                        logger.info(f"✅ [MISCONCEPTION_ENGINE] User: {firebase_uid[:8]}..., Subskill: {subskill_id}")
                                        logger.info(f"✅ [MISCONCEPTION_ENGINE] Source: practice_session_analysis (AI-powered)")
                                        logger.info(f"✅ [MISCONCEPTION_ENGINE] Misconception captures student's thinking error, not correct answer explanation")
                                    else:
                                        logger.warning(f"⚠️ [MISCONCEPTION_ENGINE] Failed to store misconception in user profile")
                                except Exception as e:
                                    logger.error(f"❌ [MISCONCEPTION_ENGINE] Error storing misconception: {e}")
                                    import traceback
                                    logger.error(f"❌ [MISCONCEPTION_ENGINE] Traceback: {traceback.format_exc()}")
                            else:
                                # Fallback: AI analysis failed, store generic misconception
                                logger.warning(f"⚠️ [MISCONCEPTION_ENGINE] AI analysis failed. Storing generic misconception.")
                                skill_desc = submission.problem.get('metadata', {}).get('skill', {}).get('description', 'this concept')
                                fallback_text = f"Student requires further review on {skill_desc}."

                                try:
                                    success = await self.user_profiles_service.add_or_update_misconception(
                                        uid=firebase_uid,
                                        subskill_id=subskill_id,
                                        misconception_text=fallback_text,
                                        assessment_id="practice_session_fallback"
                                    )
                                    if success:
                                        misconception_created = True
                                        logger.info(f"✅ [MISCONCEPTION_ENGINE] Fallback misconception stored")
                                except Exception as e:
                                    logger.error(f"❌ [MISCONCEPTION_ENGINE] Error storing fallback misconception: {e}")
                        else:
                            if not subskill_id or subskill_id == 'unknown':
                                logger.warning(f"⚠️ [MISCONCEPTION_ENGINE] Cannot create misconception - subskill_id is missing or 'unknown'")
                            elif not self.user_profiles_service:
                                logger.warning(f"⚠️ [MISCONCEPTION_ENGINE] Cannot create misconception - user_profiles_service not available")
                elif evaluation.score < 8:
                    logger.info(f"⚠️ [MISCONCEPTION_ENGINE] Score too low ({evaluation.score}) - could track misconception in future")

            # STEP 6: Save to CosmosDB (with remediation metadata)
            if self.cosmos_db:
                # Add remediation metadata to review before saving
                review['metadata'] = review.get('metadata', {})
                if remediation_successful:
                    review['metadata']['remediation_successful'] = True
                if misconception_created:
                    review['metadata']['misconception_created'] = True

                await self._save_review(
                    submission, user_context, review, standard_question.dict(),
                    attempt_id=attempt_id,
                )

            # STEP 7: Return standardized result
            return SubmissionResult(
                review=review,
                competency=competency_result,
                student_id=student_id,
                user_id=firebase_uid,
                points_earned=int(evaluation.score),
                encouraging_message="Excellent work!" if evaluation.is_correct else "Keep practicing!"
            )

        except Exception as e:
            logger.error(f"[SUBMISSION_SERVICE] Error processing submission: {str(e)}")
            import traceback
            logger.error(f"[SUBMISSION_SERVICE] Traceback: {traceback.format_exc()}")
            raise
    
    def _convert_evaluation_to_review(self, evaluation: QuestionEvaluation, question: Question) -> dict:
        """
        Convert standardized evaluation to legacy review format for compatibility.
        """
        return {
            "observation": {
                "canvas_description": "Standardized question validation",
                "selected_answer": evaluation.student_answer,
                "work_shown": "Student answered using standardized interface"
            },
            "analysis": {
                "understanding": "Good understanding demonstrated" if evaluation.is_correct else "Student needs additional practice",
                "approach": "Student attempted to answer the question",
                "accuracy": "Correct answer" if evaluation.is_correct else "Incorrect answer",
                "creativity": "Standard response format"
            },
            "evaluation": {
                "score": evaluation.score,
                "justification": evaluation.feedback
            },
            "feedback": {
                "praise": "Excellent work!" if evaluation.is_correct else "Good effort!",
                "guidance": evaluation.feedback,
                "encouragement": "Keep up the great work!" if evaluation.is_correct else "Keep practicing!",
                "next_steps": "Continue to next question" if evaluation.is_correct else "Review this concept"
            },
            "skill_id": question.metadata.get('skill_id', 'unknown'),
            "subject": question.metadata.get('subject', 'unknown'),
            "subskill_id": question.metadata.get('subskill_id', 'unknown'),
            "score": evaluation.score,
            "correct": evaluation.is_correct,
            "accuracy_percentage": 100 if evaluation.is_correct else 30,
            "selected_answer_text": evaluation.student_answer,
            "question_text": question.question_text,
            "correct_answer_text": evaluation.correct_answer,
            "your_answer_text": evaluation.student_answer
        }
    
    # ============================================================================
    # LUMINA PRIMITIVE HANDLER
    # ============================================================================

    @staticmethod
    def _normalize_subject_id(subject: Optional[str]) -> Optional[str]:
        """Normalize a lesson-supplied subject to curriculum subject_id form.

        The frontend emits a subject_id enum already (MATHEMATICS, LANGUAGE_ARTS,
        SCIENCE, SOCIAL_STUDIES), so this is mostly a no-op; it defensively folds a
        stray display name ("Language Arts") to the id form ("LANGUAGE_ARTS"). It does
        NOT validate against published subjects — the retrieval matcher abstains
        (no_scope) on an unknown subject, which is the safe outcome. Sentinel values
        used elsewhere in this handler ('auto', 'free-form', 'general') are dropped.
        """
        s = (subject or "").strip()
        if not s or s.lower() in ("auto", "free-form", "general", "unknown"):
            return None
        return s.upper().replace(" ", "_").replace("-", "_")

    @staticmethod
    def _retrieval_challenge_signal(metrics: dict) -> tuple:
        """Pull the per-challenge curriculum-retrieval signal out of a primitive's
        metrics. Returns (eval_mode_description, challenge_text) — the concept-bearing
        signal the frontend sends (catalog eval-mode description + the actual challenge
        prompt). These concept words are what let retrieval pin a unit+skill; absent on
        older clients, in which case retrieval falls back to the omnibus description.

        NOTE: deliberately does NOT derive a numeric scale/range hint. Empirically a
        phrase like "integer numbers from 0 to 4" embeds toward arithmetic/operations and
        BREAKS unit coherence (it flipped a clean COUNT001 match to an abstain). Range is
        a grade signal, not a concept signal — it belongs in grade scoping, not the query.
        """
        metrics = metrics or {}
        eval_mode_description = (
            metrics.get('evalModeDescription') or metrics.get('eval_mode_description') or ''
        )
        challenge_text = metrics.get('challengeText') or metrics.get('challenge_text') or ''
        if not challenge_text:
            instructions = metrics.get('challengeInstructions') or metrics.get('instructions')
            if isinstance(instructions, list):
                challenge_text = ' '.join(str(i) for i in instructions if i)
            elif isinstance(instructions, str):
                challenge_text = instructions

        return eval_mode_description, challenge_text

    async def _handle_lumina_primitive(
        self,
        submission: ProblemSubmission,
        user_context: dict
    ) -> SubmissionResult:
        """
        Handle Lumina primitive evaluations that were already scored on the frontend.

        Lumina primitives (RhymeStudio, PhonicsBlender, etc.) perform their own
        evaluation — the frontend sends pre-computed score, success, and metrics.
        The backend records the result, updates competency, and saves to CosmosDB
        without re-validating the answer.
        """
        firebase_uid = user_context["firebase_uid"]
        student_id = user_context["student_id"]

        # Resolve eval source (PRD 6.1)
        eval_source = submission.source
        if not eval_source:
            eval_source = "lesson" if submission.lesson_context else "practice"

        primitive_response = submission.primitive_response or {}
        problem = submission.problem

        # Extract pre-evaluated results from primitive_response
        is_correct = primitive_response.get('success', False)
        # Frontend score is 0-100, backend expects 0-10 for competency
        frontend_score = primitive_response.get('score', 0)
        backend_score = round(frontend_score / 10, 1)  # 0-100 → 0-10

        primitive_type = problem.get('primitive_type', 'unknown')
        # What the child played inside the primitive (agent-canvas: the canvas). Absent on single-activity primitives.
        activity = activity_of(problem)
        activity_name = (activity or {}).get('title') or primitive_type
        metrics = primitive_response.get('metrics', {})
        remediation_metadata = problem.get('metadata') or {}
        remediation_primitive_type = remediation_metadata.get('remediation_for_primitive_type')
        remediation_skill_id = remediation_metadata.get('remediation_for_skill_id')

        # eval_mode drives both IRT calibration and the curriculum-retrieval query below.
        eval_mode = primitive_response.get('eval_mode') or metrics.get('evalMode') or 'default'

        logger.info(f"[LUMINA_PRIMITIVE] Primitive: {primitive_type}")
        logger.info(f"[LUMINA_PRIMITIVE] Score: {frontend_score}% (backend: {backend_score}), Success: {is_correct}")
        logger.info(f"[LUMINA_PRIMITIVE] Metrics type: {metrics.get('type', 'unknown')}")

        # Resolve skill_id/subskill_id/subject — prefer explicit values from
        # the frontend, but use curriculum mapping when they're absent or free-form.
        ctx = submission.lesson_context
        id_source = (ctx.id_source if ctx else None) or None

        skill_id = submission.skill_id or problem.get('skill_id', 'free-form')
        subskill_id = submission.subskill_id or problem.get('subskill_id', 'free-form')
        subject = submission.subject or 'auto'

        # Human-readable curriculum names + mapping provenance. Populated when the
        # curriculum mapping runs (free-form lessons); threaded onto the review so
        # the client can show "you demonstrated <skill>" without a second lookup.
        skill_description = ''
        subskill_description = ''
        unit_id = ''
        unit_title = ''
        mapping_confidence: Optional[float] = None

        # Determine whether we need curriculum mapping:
        # 1. Explicit free-form from frontend (id_source == 'free-form')
        # 2. Legacy fallback patterns (_skill/_subskill suffixes, subject 'auto')
        # 3. Subject/skill mismatch
        _is_free_form = id_source == 'free-form' or skill_id == 'free-form' or subskill_id == 'free-form'
        _subject_skill_mismatch = (
            subject == 'language_arts'
            and skill_id.startswith('math-')
        )
        needs_mapping = (
            _is_free_form
            or skill_id.endswith('_skill')
            or subskill_id.endswith('_subskill')
            or subject == 'auto'
            or _subject_skill_mismatch
        )

        own_skill = bool(ctx and ctx.own_skill)
        if own_skill:
            # A play game belongs to its own skill; the frontend links it to subskills by its parts (tries/curriculumLinks.ts).
            skill_id = subskill_id = 'free-form'
            subject = 'auto'
            needs_mapping = False

        if _is_free_form and needs_mapping:
            logger.info(f"[LUMINA_PRIMITIVE] Free-form submission — routing to CurriculumMappingService")
        elif needs_mapping:
            logger.info(f"[LUMINA_PRIMITIVE] Legacy fallback IDs detected — routing to CurriculumMappingService")

        if needs_mapping and self.curriculum_mapping_service:
            try:
                # Primitive's catalog domain (threaded from the frontend). When it
                # maps to a known curriculum subject, we use SCOPED EMBEDDING
                # RETRIEVAL (QA §8 root-cause fix) instead of forced LLM generation:
                # scope to (subject, grade), embed -> cosine, abstain on a weak/diffuse
                # top-k. An honest abstain means "no curriculum home" — we must NOT
                # fall back to generation, which is exactly what mis-attributed a math
                # primitive to a Language-Arts skill.
                primitive_domain = ctx.primitive_domain if ctx else None
                # Subject for scoped retrieval, primitive-first:
                #   1. a per-primitive subject override (e.g. di-math-facts -> MATHEMATICS),
                #      then the primitive's catalog DOMAIN (deterministic: math -> MATHEMATICS), else
                #   2. the lesson-supplied subject (curriculum_subject). The frontend already
                #      resolved primitive-first there: a cross-cutting primitive's own content
                #      guess (e.g. a knowledge-check orchestrator's subject) when present, else
                #      the lesson manifest's subject. This is what lets an `assessment`-domain
                #      primitive — which subject_for_domain can't scope — reach retrieval at all.
                # Frontend emits a subject_id enum; normalize defensively for stray display names.
                domain_subject = self.curriculum_mapping_service.subject_for_primitive(
                    (ctx.primitive_type if ctx else None) or primitive_type, primitive_domain
                )
                subject_override = self._normalize_subject_id(ctx.curriculum_subject if ctx else None)
                use_retrieval = bool(domain_subject or subject_override)

                mapping = None
                accept = False
                if use_retrieval:
                    # Per-challenge signal that sharpens the embedding to the eval mode
                    # actually exercised (so a cross-cutting primitive lands on the right
                    # unit/skill instead of abstaining on a range-averaged omnibus query).
                    # All optional — absent on older clients, which fall back to the
                    # omnibus catalog description. See CurriculumMappingService.
                    eval_mode_description, challenge_text = self._retrieval_challenge_signal(metrics)
                    mapping = await self.curriculum_mapping_service.resolve_by_retrieval(
                        primitive_domain=primitive_domain,
                        topic=(ctx.topic if ctx else '') or '',
                        grade_level=(ctx.grade_level if ctx else '') or '',
                        primitive_type=(ctx.primitive_type if ctx else None) or primitive_type,
                        primitive_description=(ctx.primitive_description if ctx else '') or '',
                        objective_text=(ctx.objective_text if ctx else '') or '',
                        eval_mode=eval_mode,
                        eval_mode_description=eval_mode_description,
                        challenge_text=challenge_text,
                        subject_override=subject_override,
                    )
                    # The matcher already applied the abstain rule, so any returned
                    # mapping is a confident, scoped match.
                    accept = mapping is not None
                    if not accept:
                        logger.info(
                            f"[LUMINA_PRIMITIVE] Retrieval abstained for {primitive_type} "
                            f"(domain={primitive_domain}) — no curriculum home, using fallback IDs"
                        )
                else:
                    # Cross-cutting / unknown domain (or legacy submission with no
                    # domain): keep the existing generation path + 0.3 gate.
                    subject_hint = (
                        (ctx.curriculum_subject if ctx else None)
                        or (subject if subject not in ('auto', 'language_arts', 'free-form') else None)
                    )
                    mapping = await self.curriculum_mapping_service.resolve_mapping(
                        topic=(ctx.topic if ctx else '') or '',
                        component_intent=(ctx.component_intent if ctx else '') or '',
                        grade_level=(ctx.grade_level if ctx else '') or '',
                        primitive_type=(ctx.primitive_type if ctx else None) or primitive_type,
                        subject_hint=subject_hint,
                    )
                    accept = mapping is not None and mapping.confidence >= 0.3
                    if not accept and mapping is not None:
                        logger.info(
                            f"[LUMINA_PRIMITIVE] Mapping confidence too low ({mapping.confidence:.2f}), "
                            f"using fallback IDs"
                        )

                if accept and mapping is not None:
                    skill_id = mapping.skill_id
                    subskill_id = mapping.subskill_id
                    subject = mapping.subject
                    skill_description = mapping.skill_description
                    subskill_description = mapping.subskill_description
                    unit_id = mapping.unit_id
                    unit_title = mapping.unit_title
                    mapping_confidence = mapping.confidence
                    logger.info(
                        f"[LUMINA_PRIMITIVE] Curriculum resolved: "
                        f"{subject}/{skill_id}/{subskill_id} "
                        f"(confidence={mapping.confidence:.2f}, via={mapping.resolved_by})"
                    )
            except Exception as e:
                logger.warning(f"[LUMINA_PRIMITIVE] Curriculum mapping failed, using fallbacks: {e}")

        # Authoritative path parity: when real IDs came straight from the
        # curriculum browser, no mapping ran, so the human-readable curriculum
        # names are still blank. Look them up directly by ID so the review carries
        # the same skill_description / subskill_description / unit_* the free-form
        # mapping path fills — a student must not see a different lesson summary
        # for "clicked Engineering" vs "typed strong towers". A miss leaves the
        # fields blank (today's behavior), so there's no regression.
        _has_real_subskill = (
            subskill_id
            and subskill_id != 'free-form'
            and not subskill_id.endswith('_subskill')
        )
        if not skill_description and _has_real_subskill and self.curriculum_mapping_service:
            try:
                curriculum_service = self.curriculum_mapping_service.curriculum_service
                meta = await curriculum_service.get_subskill_metadata(subskill_id, subject)
                if meta:
                    skill_description = meta.get('skill_description', '') or skill_description
                    subskill_description = meta.get('subskill_description', '') or subskill_description
                    unit_id = meta.get('unit_id', '') or unit_id
                    unit_title = meta.get('unit_title', '') or unit_title
                    logger.info(
                        f"[LUMINA_PRIMITIVE] Authoritative curriculum names resolved for "
                        f"{subject}/{skill_id}/{subskill_id}: '{skill_description}'"
                    )
                else:
                    logger.info(
                        f"[LUMINA_PRIMITIVE] No curriculum metadata for {subskill_id} "
                        f"(subject={subject}) — summary will omit the skill card"
                    )
            except Exception as e:
                logger.warning(f"[LUMINA_PRIMITIVE] Curriculum name lookup failed: {e}")

        # Ensure subject/skill/subskill are never sentinel values when reaching competency update
        if subject in ('auto', 'free-form'):
            subject = 'general'
        if skill_id == 'free-form':
            skill_id = f'{primitive_type}_skill'
        if subskill_id == 'free-form':
            subskill_id = f'{primitive_type}_subskill'

        # Build a review object matching the standard shape
        review = {
            "observation": {
                "canvas_description": f"Lumina {primitive_type} primitive evaluation",
                "selected_answer": submission.student_answer or "primitive_interaction",
                "work_shown": f"Student completed {primitive_type} activity"
            },
            "analysis": {
                "understanding": "Good understanding demonstrated" if is_correct else "Student needs additional practice",
                "approach": f"Interactive {primitive_type} activity",
                "accuracy": f"Score: {frontend_score}%",
                "creativity": "Interactive primitive response"
            },
            "evaluation": {
                "score": backend_score,
                "justification": f"{primitive_type} evaluation — {frontend_score}% accuracy"
            },
            "feedback": {
                "praise": "Excellent work!" if is_correct else "Good effort!",
                "guidance": f"You scored {frontend_score}% on this {primitive_type} activity.",
                "encouragement": "Keep up the great work!" if is_correct else "Keep practicing!",
                "next_steps": "Continue to next activity" if is_correct else "Try this activity again"
            },
            "skill_id": skill_id,
            "subject": subject,
            "subskill_id": subskill_id,
            # Human-readable curriculum names + mapping confidence — lets the client
            # tell the student which curriculum skill this lesson demonstrated.
            # unit_* gives the full Subject > Unit > Skill > Subskill path (blank when
            # resolved via the generation/fallback path, which has no unit).
            "skill_description": skill_description,
            "subskill_description": subskill_description,
            "unit_id": unit_id,
            "unit_title": unit_title,
            "mapping_confidence": mapping_confidence,
            "score": backend_score,
            "correct": is_correct,
            "accuracy_percentage": frontend_score,
            "question_text": f"{activity_name} activity",
            "correct_answer_text": "N/A (interactive primitive)",
            "your_answer_text": submission.student_answer or "primitive_interaction",
            "metadata": {
                "source": "lumina_primitive",
                "eval_source": eval_source,  # PRD 6.1: lesson | practice
                "primitive_type": primitive_type,
                **({f"activity_{k}": v for k, v in activity.items()} if activity else {}),
                "metrics": metrics,
                "duration_ms": primitive_response.get('duration_ms'),
                "started_at": primitive_response.get('started_at'),
                "completed_at": primitive_response.get('completed_at'),
                # Which mount sent this: a knowledge check submits once per problem as
                # `<instance>::pN`, so these join a set's problems into one activity.
                "instance_id": primitive_response.get('instance_id'),
                "exhibit_id": primitive_response.get('exhibit_id'),
            }
        }

        # Record eval_mode on the review too (the attempt itself gets it via the
        # competency update below, which owns attempt persistence).
        review["metadata"]["eval_mode"] = eval_mode

        # One id per submission, shared by the attempt and review docs so they
        # join directly (previously linked only by nearest-timestamp).
        attempt_id = str(uuid.uuid4())

        # Update competency. This also persists the attempt (with primitive_type /
        # eval_mode / success) and threads them to the calibration hook.
        competency_result = await self._update_competency(
            student_id=student_id,
            skill_id=skill_id,
            subskill_id=subskill_id,
            success=is_correct,
            subject=subject,
            evaluation={'score': backend_score, 'correct': is_correct},
            source=eval_source,
            primitive_type=primitive_type,
            eval_mode=eval_mode,
            attempt_id=attempt_id,
            evidence_parts=self._extract_evidence_parts(primitive_response),
            first_try=first_try_from_response(primitive_response),
            grade=(ctx.grade_level if ctx else None) or None,
            component_evidence=clean_component_evidence(primitive_response.get('component_evidence')),
            part_tries=clean_part_tries((primitive_response.get('metrics') or {}).get('partTries')),
            activity=activity,
            evidence_only=own_skill,
        )

        # Misconception Loop S6: resolution happens only AFTER the canonical
        # attempt/competency/IRT/lifecycle fan-out above succeeds. The client tag
        # must match this submission's resolved subskill, preventing one strong
        # answer from resolving an unrelated diagnosis. Firestore owns the live
        # misconception store; the legacy Cosmos path remains standard-only.
        remediation_successful = False
        work = primitive_response.get("student_work")
        evidence = work.get("misconception_opportunity") if isinstance(work, dict) else None
        evidence = evidence if isinstance(evidence, dict) else {}
        if evidence.get("opportunity_set_id"):
            # A certified retest receipt carried in the student's work is the only
            # way a scope-stamped hypothesis resolves (the store refuses the
            # score/tag path for those). Evidence failure must not replay the
            # fan-out above.
            if self.firestore_service:
                try:
                    remediation_successful = await self.firestore_service.resolve_misconception_opportunity(
                        student_id, evidence["opportunity_set_id"], attempt_id, evidence,
                        {"student_id": student_id, "primitive_type": primitive_type,
                         "instance_id": primitive_response.get("instance_id"),
                         "lesson_id": evidence.get("lesson_id"),
                         "scope": {"subject": self._normalize_subject_id(subject), "skill_id": skill_id,
                                   "subskill_id": subskill_id, "grade": evidence.get("grade"),
                                   "curriculum_version": evidence.get("curriculum_version")}},
                    )
                except Exception:
                    logger.warning(f"[MISCONCEPTION_LOOP] Retest evidence unavailable after fan-out for {primitive_type}")
        elif remediation_primitive_type and frontend_score >= 80:
            if remediation_primitive_type != primitive_type:
                logger.warning(
                    f"[MISCONCEPTION_LOOP] Ignoring mismatched remediation tag "
                    f"{remediation_primitive_type!r}; submission primitive is {primitive_type!r}"
                )
            elif remediation_skill_id and remediation_skill_id != skill_id:
                logger.warning(
                    f"[MISCONCEPTION_LOOP] Ignoring out-of-scope remediation skill "
                    f"{remediation_skill_id!r}; submission resolved to {skill_id!r}"
                )
            elif self.firestore_service:
                try:
                    remediation_successful = await self.firestore_service.resolve_misconception(
                        student_id=student_id,
                        primitive_type=primitive_type,
                        skill_id=remediation_skill_id,
                    )
                    logger.info(
                        f"[MISCONCEPTION_LOOP] remediation resolution "
                        f"student={student_id} primitive={primitive_type} skill={remediation_skill_id} "
                        f"resolved={remediation_successful} score={frontend_score}"
                    )
                except Exception as e:
                    # Resolution is best-effort and must never roll back the
                    # already-persisted attempt or fail the submission response.
                    logger.warning(
                        f"[MISCONCEPTION_LOOP] Resolution failed after submission "
                        f"for {primitive_type}: {e}"
                    )

        if remediation_primitive_type:
            review["metadata"]["remediation_for_primitive_type"] = remediation_primitive_type
        if remediation_skill_id:
            review["metadata"]["remediation_for_skill_id"] = remediation_skill_id
        if remediation_successful:
            review["metadata"]["remediation_successful"] = True

        # Save the review (the attempt was persisted by the competency update above)
        if self.cosmos_db:
            await self._save_review(
                submission, user_context, review,
                {
                    "primitive_type": primitive_type,
                    "metrics": metrics,
                    "student_work": primitive_response.get('student_work'),
                },
                attempt_id=attempt_id,
            )

        logger.info(f"[LUMINA_PRIMITIVE] Submission processed — score: {backend_score}, correct: {is_correct}, eval_mode: {eval_mode}")

        return SubmissionResult(
            review=review,
            competency=competency_result,
            student_id=student_id,
            user_id=firebase_uid,
            points_earned=int(backend_score),
            encouraging_message="Excellent work!" if is_correct else "Keep practicing!"
        )

    # ============================================================================
    # LEGACY HANDLERS (for fallback only)
    # ============================================================================
    
    # Legacy handlers removed - now handled by standardized approach
    
    async def _handle_drawing(
        self, 
        submission: ProblemSubmission, 
        user_context: dict
    ) -> SubmissionResult:
        """Handle drawing/canvas problems - existing logic"""
        student_id = user_context["student_id"]
        
        if not submission.solution_image:
            raise ValueError("No image data provided for drawing problem.")
        
        image_data = self._extract_image_data(submission.solution_image)
        problem_data = submission.problem.get('problem_data', {})
        
        # Enhanced context for composable problems
        enhanced_context = ""
        if submission.problem.get('problem_type') == 'composable':
            enhanced_context = self._build_composable_context(submission)
        
        # Get review
        problem_dict = {
            'problem': problem_data.get('problem', ''),
            'answer': problem_data.get('correct_answer', problem_data.get('answer', '')),
            'id': submission.problem.get('id', 'drawing_problem')
        }
        review = await self.review_service.review_problem(
            student_id=student_id,
            subject=submission.subject,
            problem=problem_dict,
            solution_image_base64=image_data,
            skill_id=submission.skill_id,
            subskill_id=submission.subskill_id,
            student_answer=submission.student_answer or "",
            canvas_used=submission.canvas_used
        )
        
        # Update competency
        score = self._extract_score(review)
        is_correct = score >= 7
        
        attempt_id = str(uuid.uuid4())
        competency_result = await self._update_competency(
            student_id,
            submission.problem.get('skill_id', 'default_skill'),
            submission.problem.get('subskill_id', 'default_subskill'),
            is_correct,
            attempt_id=attempt_id,
        )

        # Save both attempt and review to CosmosDB
        if self.cosmos_db:
            await self._save_review(
                submission, user_context, review, problem_data,
                attempt_id=attempt_id,
            )
        
        return SubmissionResult(
            review=review, 
            competency=competency_result,
            student_id=student_id,
            user_id=user_context["firebase_uid"],
            points_earned=10 if is_correct else 3,
            encouraging_message="Great work!" if is_correct else "Keep practicing!"
        )
    
    # ============================================================================
    # HELPER METHODS
    # ============================================================================
    
    def _extract_image_data(self, solution_image: Optional[str]) -> str:
        """Extract base64 image data from data URL"""
        if not solution_image:
            return ""
        return solution_image.split(',', 1)[1] if ',' in solution_image else solution_image
    
    # Legacy helper methods removed - standardized approach handles conversion
    
    @staticmethod
    def _extract_evidence_parts(primitive_response: dict) -> int:
        """
        Number of independently scored parts inside one primitive submission.

        Multi-challenge primitives aggregate N internal parts into a single
        submit (score = proportion correct); this recovers N so calibration
        can weight the observation (a 7-part performance is more evidence
        than one true/false). Reads the standard metrics fields emitted by
        the shared hooks; unknown shapes conservatively count as 1.
        """
        metrics = (primitive_response or {}).get('metrics') or {}
        student_work = (primitive_response or {}).get('student_work') or {}

        candidates = [
            metrics.get('totalChallenges'),
            metrics.get('challengesCompleted'),
            len(metrics.get('blockBreakdown') or []) or None,
            len(metrics.get('phaseResults') or []) or None,
            len(student_work.get('challengeResults') or []) or None,
            len(student_work.get('itemCategories') or []) or None,
        ]
        for c in candidates:
            try:
                n = int(c)
            except (TypeError, ValueError):
                continue
            if n >= 1:
                return min(n, 25)  # sanity cap against malformed payloads
        return 1

    def _extract_score(self, review: dict) -> float:
        """Extract numeric score from review"""
        if isinstance(review.get('evaluation'), dict):
            return review['evaluation'].get('score', 0)
        return review.get('evaluation', 0) if isinstance(review.get('evaluation'), (int, float)) else 0
    
    async def _update_competency(
        self,
        student_id: int,
        skill_id: str,
        subskill_id: str,
        success: bool,
        subject: str = "math",
        evaluation: Dict[str, Any] = None,
        source: str = "practice",
        primitive_type: Optional[str] = None,
        eval_mode: Optional[str] = None,
        attempt_id: Optional[str] = None,
        evidence_parts: int = 1,
        first_try: Optional[list] = None,
        grade: Optional[str] = None,
        component_evidence: Optional[list] = None,
        part_tries: Optional[list] = None,
        activity: Optional[Dict[str, str]] = None,
        evidence_only: bool = False,
    ) -> dict:
        """Update student competency and return result"""
        try:
            # Create a basic evaluation if none provided
            if evaluation is None:
                evaluation = {
                    "score": 10 if success else 3,
                    "correct": success
                }

            return await self.competency_service.update_competency_from_problem(
                student_id=student_id,
                subject=subject,
                skill_id=skill_id,
                subskill_id=subskill_id,
                evaluation=evaluation,
                source=source,
                primitive_type=primitive_type,
                eval_mode=eval_mode,
                attempt_id=attempt_id,
                evidence_parts=evidence_parts,
                first_try=first_try,
                grade=grade,
                component_evidence=component_evidence,
                part_tries=part_tries,
                activity=activity,
                evidence_only=evidence_only,
            )
        except Exception as e:
            logger.error(f"Error updating competency: {str(e)}")
            return {}
    
    async def _save_review(
        self,
        submission: ProblemSubmission,
        user_context: dict,
        review: dict,
        problem_content: dict,
        attempt_id: Optional[str] = None
    ) -> None:
        """Save the problem review to CosmosDB and Firestore (dual write).

        Attempt persistence is owned by
        CompetencyService.update_competency_from_problem, which saves the attempt
        (with primitive_type / eval_mode / success) and then reads it back to
        compute the blended competency score. Saving the attempt here as well
        would write two attempt docs per submission — double-counting every
        completion and inflating attempt-based credibility. So this method
        persists only the review.
        """
        try:
            student_id = user_context["student_id"]
            firebase_uid = user_context["firebase_uid"]

            # Use resolved values from review (curriculum mapping may have
            # corrected them), falling back to raw submission values.
            resolved_subject = review.get('subject') or submission.subject
            resolved_skill = review.get('skill_id') or submission.skill_id
            resolved_subskill = review.get('subskill_id') or submission.subskill_id or submission.skill_id

            review_kwargs = dict(
                student_id=student_id,
                subject=resolved_subject,
                skill_id=resolved_skill,
                subskill_id=resolved_subskill,
                problem_id=submission.problem.get('id', 'unknown'),
                review_data=review,
                problem_content=problem_content,
                firebase_uid=firebase_uid,
            )

            if self.cosmos_db:
                try:
                    await self.cosmos_db.save_problem_review(**review_kwargs)
                    logger.info(f"Saved review to CosmosDB for student {student_id}")
                except Exception as e:
                    logger.error(f"Error saving review to CosmosDB: {str(e)}")

            if self.firestore_service:
                try:
                    # attempt_id goes to Firestore only — it's the join key to the
                    # attempt doc written by CompetencyService in this same request.
                    await self.firestore_service.save_problem_review(
                        **review_kwargs, attempt_id=attempt_id
                    )
                    logger.info(f"Saved review to Firestore for student {student_id}")
                except Exception as e:
                    logger.error(f"Error saving review to Firestore: {str(e)}")

        except Exception as e:
            logger.error(f"Error saving review to databases: {str(e)}")
            # Don't raise - submission should continue even if DB save fails
