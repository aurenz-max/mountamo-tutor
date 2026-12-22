/**
 * Manifest flatten — pure, client-safe.
 *
 * Extracted from generate-manifest.ts so code that only needs the flatten
 * (e.g. the code-built pulse-check manifest, imported from client-side
 * useExhibitSession) never drags the server-only AI client into a
 * client bundle. generate-manifest re-exports these for back-compat.
 */

import { ExhibitManifest, ManifestItem } from "../../types";
import type { StudentGenerationContext } from "../studentContext/types";
import type { EvidenceSpec } from '../agent-kit/evidence';
import { getComponentById } from './catalog';

/** The lesson's objectives as the flatten joins them: identity, curriculum keys and the evidence each must collect. */
export interface LessonObjective {
  id: string; text: string; verb: string;
  subskillId?: string; skillId?: string; grade?: string;
  evidence?: EvidenceSpec;
}

export function misconceptionMatchesComponent(
  misconception: NonNullable<StudentGenerationContext['activeMisconceptions']>[number],
  componentId: string,
  declaredScope: 'primitive' | 'skill' | undefined,
  skillId?: string,
): boolean {
  return misconception.primitiveType === componentId
    && misconception.scope === declaredScope
    && (misconception.scope === 'primitive' || (!!skillId && misconception.skillId === skillId));
}

/**
 * Convert objective-centric manifest to flat layout array for backward compatibility.
 * This allows the existing rendering pipeline to work with the new manifest format.
 *
 * Each component's config is stamped (code-side, never round-tripped through the
 * LLM) with its parent objective's id/text/Bloom verb. The Bloom verb surfaces in
 * generator prompts as the COGNITIVE LEVEL line (see scopeContext.ts).
 *
 * NOTE: this previously also stamped a numeric `studentTheta` for generators to
 * invert a 2PL against — that within-mode NUMERIC difficulty path was retired (it
 * changed which in-scope numbers got picked, not difficulty). Per-student
 * personalization will return as a Bloom-tier entry point, not a theta stamp.
 */
export const flattenManifestToLayout = (
  manifest: ExhibitManifest,
  objectives?: LessonObjective[],
  studentContext?: StudentGenerationContext | null,
): ManifestItem[] => {
  const layout: ManifestItem[] = [];

  // Authoritative objective lookup. When the caller supplied the lesson
  // objectives, we LEFT JOIN each block onto them by objectiveId and let the
  // supplied text/verb WIN over whatever the curator echoed. The curator can
  // paraphrase the objective, and scopeContext binds generated content on
  // objectiveText — a drifted echo would silently shift the bound scope. No
  // match (or no objectives passed, e.g. the legacy topic-only path) → keep the
  // curator's values.
  const objectiveById = new Map((objectives ?? []).map(o => [o.id, o]));
  const activeMisconceptions = studentContext?.activeMisconceptions ?? [];
  // Lesson-uniform grade fallback. The manifest LLM emits SYNTHETIC objectiveIds
  // ('obj1', 'obj2' — see the generate-manifest schema) and never sees the real
  // objective ids, so on the curriculum-launched / daily-session path (where
  // objectives are keyed by subskillId) the id JOIN below misses entirely and
  // auth.grade would drop to undefined for every component. A lesson block is
  // single-grade by construction (App stamps one planGrade on every objective),
  // so recover the grade from the first objective that carries one. Without this,
  // ctx.grade stays undefined downstream and grade-gated primitives (e.g.
  // FoundationExplorer's pre-reader K render) silently fall back to the standard
  // band even while the lesson runs on the Kindergarten stage. Subskill/skill IDs
  // are deliberately NOT recovered this way — those are per-component and are
  // rescued authoritatively at render (ManifestOrderRenderer / EvaluationContext).
  // Topic-driven objectives do not carry curriculum metadata, but the manifest
  // itself can carry a precise spelling such as "Grade 1" or "1". Stamp that
  // raw value too: normalizeObjectiveGrade remains the only parser downstream,
  // while named bands such as "elementary" safely normalize to undefined.
  const lessonGrade = (objectives ?? []).find(o => o.grade)?.grade ?? manifest.gradeLevel;
  // Canonical curriculum subject id (MATHEMATICS, LANGUAGE_ARTS, …) for every
  // objective's published scope: the manifest's own pick, else the generation
  // context's resolved subject. Server-delivered learning observations resolve
  // (subject, grade, skill, subskill) from config; no generator assumes a subject.
  const lessonSubject = manifest.subject ?? studentContext?.subject ?? undefined;
  const resolveObjective = (block: { objectiveId: string; objectiveText: string; objectiveVerb: string }) => {
    const auth = objectiveById.get(block.objectiveId);
    return {
      objectiveText: auth?.text ?? block.objectiveText,
      objectiveVerb: auth?.verb ?? block.objectiveVerb,
      // Curriculum IDs resolved once at lesson start (generation-context /
      // preBuiltObjectives) — stamped so each component knows which subskill
      // its evidence belongs to.
      subskillId: auth?.subskillId,
      skillId: auth?.skillId,
      // Canonical curriculum grade ('K'|'1'..'12') — precise where the lesson's
      // gradeLevel is only a band. resolveGenerationContext normalizes it to
      // ctx.grade so generators never parse grade out of prose. Falls back to the
      // lesson-uniform grade when the synthetic-id JOIN misses (see above).
      grade: auth?.grade ?? lessonGrade,
      // The evidence this objective must collect (written by the brief, or carried
      // by the launcher). Stamped into every component of the block as
      // `config.evidence`: generators read it (the kit's item loop holds each item
      // to it) and the live plan carries it to the tutor.
      evidence: auth?.evidence,
    };
  };

  // 1. Add curator brief first
  if (manifest.curatorBrief) {
    layout.push({
      componentId: 'curator-brief',
      instanceId: manifest.curatorBrief.instanceId,
      title: manifest.curatorBrief.title,
      intent: manifest.curatorBrief.intent,
      objectiveIds: manifest.objectiveBlocks?.map(b => b.objectiveId) || []
    });
  }

  // 2. Add all components from each objective block
  if (manifest.objectiveBlocks) {
    for (const block of manifest.objectiveBlocks) {
      const { objectiveText, objectiveVerb, subskillId, skillId, grade, evidence } = resolveObjective(block);
      for (const component of block.components) {
        // A preschool canvas that only shares the topic: in this block for the tutor and the screen, never as the
        // objective's evidence (`usePrimitiveEvaluation` reads the same mark).
        const ownSkill = !!(component.config as { ownSkill?: unknown } | undefined)?.ownSkill;
        const declaredScope = getComponentById(component.componentId)?.misconceptionScope;
        const matchingMisconception = ownSkill ? undefined : activeMisconceptions.find(m =>
          misconceptionMatchesComponent(m, component.componentId, declaredScope, skillId),
        );
        layout.push({
          componentId: component.componentId,
          instanceId: component.instanceId,
          title: component.title,
          intent: component.intent,
          config: {
            ...component.config,
            // Inject objective context into config for content generators.
            // objectiveVerb is the Bloom verb — surfaced in prompts via scopeContext.
            // text/verb are the authoritative (joined) values, not the curator's echo.
            objectiveId: block.objectiveId,
            objectiveText,
            objectiveVerb,
            // Attribution keys — this component's evidence belongs to ITS
            // objective's subskill (undefined on unresolved/free-form lessons).
            ...(ownSkill ? {} : { subskillId, skillId }),
            // Canonical grade for this objective → ctx.grade at the generator boundary.
            objectiveGrade: grade,
            objectiveSubject: lessonSubject,
            // The lesson's evidence spec wins over a curator echo; a tester's
            // explicit config.evidence stands when the lesson carries none.
            ...(evidence && !ownSkill ? { evidence } : {}),
            // Private per-objective generation signal. Components must never
            // render this raw diagnosis.
            ...(matchingMisconception
              ? {
                  remediationFocus: matchingMisconception.text,
                  remediationLabel: matchingMisconception.subskillId || objectiveText,
                  remediationForPrimitiveType: matchingMisconception.primitiveType,
                  ...(matchingMisconception.scope === 'skill'
                    ? { remediationForSkillId: matchingMisconception.skillId }
                    : {}),
                }
              : {}),
            // Belt-and-suspenders: also surface the component's intent INSIDE config
            // (it already rides at top-level item.intent). resolveGenerationContext
            // reads config.intent first, so this makes the documented scopeContext
            // contract true at the source. See PRD_GENERATION_CONTEXT_HARMONIZATION §6.1.
            intent: component.intent ?? (component.config as { intent?: string } | undefined)?.intent,
          },
          objectiveIds: [block.objectiveId]
        });
      }
    }
  }

  // 3. Add final assessment last. It spans ALL objectives, so it gets the
  // full list (with curriculum IDs) — the KC orchestrator tags each planned
  // problem with the objective it assesses, and each problem's evaluation
  // attributes to that objective's subskill.
  if (manifest.finalAssessment) {
    layout.push({
      componentId: manifest.finalAssessment.componentId,
      instanceId: manifest.finalAssessment.instanceId,
      title: manifest.finalAssessment.title,
      intent: manifest.finalAssessment.intent,
      config: {
        ...manifest.finalAssessment.config,
        // A final assessment spans the lesson, which is single-grade here.
        // Keep the raw spelling for canonical parsing at the generator boundary.
        objectiveGrade: lessonGrade,
        objectiveSubject: lessonSubject,
        lessonObjectives: (objectives ?? []).map(o => ({
          id: o.id,
          text: o.text,
          subskillId: o.subskillId,
          skillId: o.skillId,
          grade: o.grade ?? lessonGrade,
          ...(o.evidence ? { evidence: o.evidence } : {}),
        })),
      },
      // A check with no objective blocks (the Daily Pulse beat) still spans the lesson's
      // objectives; an empty list leaves it unbound from the teaching workspace.
      objectiveIds: manifest.objectiveBlocks?.length
        ? manifest.objectiveBlocks.map(b => b.objectiveId)
        : (objectives ?? []).map(o => o.id),
    });
  }

  return layout;
};

/**
 * Enrich manifest with flattened layout for backward compatibility
 */
export const enrichManifestWithLayout = (
  manifest: ExhibitManifest,
  objectives?: LessonObjective[],
  studentContext?: StudentGenerationContext | null,
): ExhibitManifest => {
  return {
    ...manifest,
    layout: flattenManifestToLayout(manifest, objectives, studentContext)
  };
};
