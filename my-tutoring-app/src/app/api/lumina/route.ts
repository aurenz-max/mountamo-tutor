import { CHILD_HEADER } from '@/lib/activeChild';
import { NextRequest, NextResponse } from 'next/server';
import { requestScope, withDataScope } from '@/components/lumina/service/aiProvider/dataScope';
import { withGenerationRequest } from '@/components/lumina/service/generation/generationRequest';
import { LearnerDataNotAllowed } from '@/components/lumina/service/aiProvider/router';
import { CHECK_NOT_ALLOWED, CHECK_OFF_LINE } from '@/components/lumina/utils/helpAvailability';
import { withKitTrace } from '@/components/lumina/service/agent-kit/trace';

// Core lessonService exports (cleaned up - only essential functions)
import {
  generateItemDetail,
  generateConceptImage,
  generateComponentContent,
  generateIntroBriefing,
  buildCompleteExhibitFromManifest
} from '@/components/lumina/service/lessonService';

// Manifest generation
import { generateExhibitManifest } from '@/components/lumina/service/manifest/generate-manifest';
import { normalizeObjectiveGrade } from '@/components/lumina/service/generation/resolveGenerationContext';

// Curator brief
import { generateIntroBriefing as generateCuratorBrief } from '@/components/lumina/service/curator-brief/generate-curator-brief';

// Knowledge check (universal endpoint)
import { generateKnowledgeCheck } from '@/components/lumina/service/knowledge-check/generate-knowledge-check';

// Scratch pad analysis
import { analyzeScratchPad, getScratchPadHint, generatePracticeProblem } from '@/components/lumina/service/scratch-pad/generate-scratch-pad';

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid request body' }, { status: 400 });
  }
  // The learner's token and the backend-signed observation packet are request-local;
  // consumers read the verified packet instead of calling the backend during generation.
  const child = request.headers.get(CHILD_HEADER);
  return withGenerationRequest({ authorization: request.headers.get('authorization'), learningObservations: body.learningObservations, child },
    () => withDataScope(requestScope(body.action, body.params as Record<string, unknown> | undefined, child), () => handlePost(body)));
}

/** One JSON object per line: `progress` for each agent-kit step, then one `result` or `error`. */
function streamGeneration(generate: () => Promise<unknown>) {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      // A closed tab must not stop or crash the generation, so a failed send is ignored.
      const send = (event: Record<string, unknown>) => {
        try { controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`)); } catch { /* the reader left */ }
      };
      void withKitTrace((event) => send({ type: 'progress', event }), generate)
        .then(
          (result) => send({ type: 'result', result }),
          (error: unknown) => send({ type: 'error', error: error instanceof Error ? error.message : String(error) }),
        )
        .finally(() => {
          try { controller.close(); } catch { /* already closed */ }
        });
    },
  });
  return new Response(body, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive' } });
}

async function handlePost(body: Record<string, unknown>) {
  try {
    const { action, params } = body as { action: string; params: any };

    switch (action) {
      // ============================================
      // CORE CONTENT GENERATION (Universal Endpoints)
      // ============================================

      case 'generateItemDetail':
        const itemDetail = await generateItemDetail(params.contextTopic, params.item);
        return NextResponse.json(itemDetail);

      case 'generateConceptImage':
        const image = await generateConceptImage(params.prompt, params.aspectRatio);
        return NextResponse.json({ image });

      // Universal component content generator - routes to all primitives via registry
      case 'generateComponentContent': {
        // Build manifest item from params
        // A lesson's manifest stamps the objective's grade (config.objectiveGrade -> ctx.grade). A direct call
        // (the primitive testers) sends only a gradeLevel like "3"; without this, grade-aware generators fell
        // back to their band default (decodable-reader grade 3 ran as grade 1). A band ("elementary") stamps nothing.
        const directGrade = normalizeObjectiveGrade(params.gradeLevel);
        const item = {
          componentId: params.componentId,
          instanceId: params.instanceId || `${params.componentId}-${Date.now()}`,
          config: {
            ...(directGrade && !params.config?.objectiveGrade ? { objectiveGrade: directGrade } : {}),
            ...(params.config || {}),
          },
        };
        const generate = () => generateComponentContent(item, params.topic, params.gradeLevel);
        if (params.stream) return streamGeneration(generate);
        const componentContent = await generate();
        return NextResponse.json(componentContent);
      }

      // ============================================
      // MANIFEST & EXHIBIT ORCHESTRATION
      // ============================================

      case 'generateExhibitManifest':
        const manifest = await generateExhibitManifest(params.topic, params.gradeLevel);
        return NextResponse.json(manifest);

      case 'generateExhibitManifestWithObjectives':
        console.log('🗺️ API ROUTE: generateExhibitManifestWithObjectives called with', params.objectives?.length, 'objectives');
        const manifestWithObjectives = await generateExhibitManifest(
          params.topic,
          params.gradeLevel,
          params.objectives
        );
        return NextResponse.json(manifestWithObjectives);

      case 'buildCompleteExhibitFromManifest':
        console.log('🎯 API ROUTE: buildCompleteExhibitFromManifest called');
        const exhibitFromManifest = await buildCompleteExhibitFromManifest(
          params.manifest,
          params.curatorBrief
        );
        return NextResponse.json(exhibitFromManifest);

      // Retired with the lesson self-evaluation workflow (2026-09-07).
      case 'evaluateLessonCoverage':
        return NextResponse.json(
          { error: 'Lesson coverage self-evaluation is paused.' },
          { status: 410 },
        );

      // ============================================
      // CURATOR BRIEF & INTRO
      // ============================================

      case 'generateIntroBriefing':
        console.log('📚 API ROUTE: generateIntroBriefing called for topic:', params.topic);
        const introBriefing = await generateIntroBriefing(
          params.topic, params.gradeLevel, params.persona, params.sessionHandoff, params.objectives
        );
        return NextResponse.json(introBriefing);

      case 'generateCuratorBrief':
        const curatorBrief = await generateCuratorBrief(
          params.topic,
          params.subject,
          params.gradeLevel,
          params.estimatedTime
        );
        return NextResponse.json(curatorBrief);

      // ============================================
      // KNOWLEDGE CHECK & ASSESSMENT
      // ============================================

      case 'generateKnowledgeCheckProblems':
        const kcProblems = await generateKnowledgeCheck(
          params.topic,
          params.gradeLevel,
          {
            problemType: params.problemType,
            count: params.count,
            bloomsTier: params.bloomsTier,
            insetType: params.insetType,
          }
        );
        return NextResponse.json(kcProblems);

      case 'generateProblemHint': {
        const { generateProblemHint } = await import('@/components/lumina/service/problems/hint-generator');
        const hint = await generateProblemHint(params.problem, params.hintLevel);
        return NextResponse.json(hint);
      }

      case 'analyzeScratchPad':
        const scratchPadAnalysis = await analyzeScratchPad(
          params.imageBase64,
          params.context
        );
        return NextResponse.json(scratchPadAnalysis);

      case 'getScratchPadHint':
        const scratchPadHint = await getScratchPadHint(
          params.imageBase64,
          params.hintLevel
        );
        return NextResponse.json({ hint: scratchPadHint });

      case 'generateScratchPadProblem':
        const scratchPadProblem = await generatePracticeProblem(
          params.topic,
          params.gradeLevel,
          params.difficulty
        );
        return NextResponse.json(scratchPadProblem);

      // ============================================
      // ANNOTATED EXAMPLE — TWO-ACT JUDGE
      // ============================================

      case 'transcribeWork': {
        const { transcribeWork } = await import(
          '@/components/lumina/service/annotated-example/judge'
        );
        const transcribeResult = await transcribeWork({
          imageBase64: params.imageBase64,
          problemStatement: params.problemStatement,
          inset: params.inset,
        });
        return NextResponse.json(transcribeResult);
      }

      case 'compareWork': {
        const { compareWork } = await import(
          '@/components/lumina/service/annotated-example/judge'
        );
        const compareResult = await compareWork({
          problemStatement: params.problemStatement,
          canonicalSteps: params.canonicalSteps,
          transcribedLines: params.transcribedLines,
          inset: params.inset,
        });
        return NextResponse.json(compareResult);
      }

      case 'reviewProgress': {
        const { reviewProgress } = await import(
          '@/components/lumina/service/annotated-example/judge'
        );
        const reviewResult = await reviewProgress({
          problemStatement: params.problemStatement,
          canonicalSteps: params.canonicalSteps,
          transcribedLines: params.transcribedLines,
          inset: params.inset,
        });
        return NextResponse.json(reviewResult);
      }

      // Same entry as lessons: agentic author, staged pipeline as fallback.
      case 'generateAnnotatedExample': {
        const { generateWorkedExample } = await import(
          '@/components/lumina/service/annotated-example/generate-worked-example'
        );
        const exampleResult = await generateWorkedExample({
          topic: params.topic,
          gradeContext: params.gradeContext,
          intent: params.intent,
        });
        return NextResponse.json(exampleResult);
      }

      // DeepDive follow-up: the student asked a question mid-dive; answer it with new blocks.
      case 'deepDiveFollowUp': {
        const { generateDeepDiveFollowUp } = await import('@/components/lumina/service/core/generate-deep-dive');
        const p = params ?? {};
        const str = (v: unknown, max: number) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
        const strs = (v: unknown, n: number, max: number) => Array.isArray(v) && v.length <= n && v.every(s => typeof s === 'string' && s.length <= max);
        if (!str(p.question, 400) || !str(p.topic, 300) || !str(p.gradeLevel, 400) || !str(p.title, 300)
            || !(p.narrativeArc === undefined || typeof p.narrativeArc === 'string')
            || !strs(p.sectionLabels, 40, 200) || !strs(p.openChecks, 20, 600) || !strs(p.priorQuestions, 20, 400))
          return NextResponse.json({ error: 'Invalid follow-up request' }, { status: 400 });
        return NextResponse.json(await generateDeepDiveFollowUp(p));
      }

      // Practice Problem — lean two-stage pipeline (orchestrator + single
      // canonical-solution call). Replaces the AnnotatedExample pipeline for
      // canvas-only practice mode. Used by the tester and as the entry point
      // when the manifest selects `practice-problem`.
      case 'generatePracticeProblem': {
        const { generatePracticeProblem: generateMathPracticeProblem } = await import(
          '@/components/lumina/service/math/generate-practice-problem'
        );
        const practiceResult = await generateMathPracticeProblem(
          params.topic,
          params.gradeLevel,
          {
            targetEvalMode: params.targetEvalMode,
            intent: params.intent,
          },
        );
        return NextResponse.json(practiceResult);
      }

      // PassageStudio — rubric judge for theme-statement (and any future
      // free-response language-arts blocks). The judge grades the student's
      // response against the rubric authored at hydration time.
      case 'judgePassageRubric': {
        const { judgePassageRubric } = await import(
          '@/components/lumina/service/passage-studio/judge'
        );
        const rubricVerdict = await judgePassageRubric({
          stimulusText: params.stimulusText,
          stimulusKind: params.stimulusKind,
          prompt: params.prompt,
          rubric: params.rubric,
          exemplar: params.exemplar,
          studentResponse: params.studentResponse,
        });
        return NextResponse.json(rubricVerdict);
      }

      // Distribution Explorer — Wave 1 of the advanced-probability PRD.
      // Single-stage orchestrator picks family + initial params + phase
      // challenges; the math engine evaluates client-side.
      case 'generateDistributionExplorer': {
        const { generateDistributionExplorer } = await import(
          '@/components/lumina/service/distribution-explorer/generate-distribution-explorer'
        );
        const distributionResult = await generateDistributionExplorer({
          topic: params.topic,
          gradeContext: params.gradeContext,
          evalMode: params.evalMode,
          family: params.family,
          intent: params.intent,
        });
        return NextResponse.json(distributionResult);
      }

      // ============================================
      // IMAGE PANEL EVALUATION
      // ============================================

      case 'evaluateImageAnnotations':
        const { evaluateImageAnnotations } = await import(
          '@/components/lumina/service/image-panel/generate-image-evaluation'
        );
        const imageEvaluation = await evaluateImageAnnotations(
          params.imageBase64,
          params.annotations,
          params.studentPlacements,
          params.learningObjective
        );
        return NextResponse.json(imageEvaluation);

      case 'evaluateBlueprintCanvas':
        const { evaluateBlueprintCanvas } = await import(
          '@/components/lumina/service/engineering/generate-blueprint-evaluation'
        );
        const blueprintEvaluation = await evaluateBlueprintCanvas(
          params.canvasImageBase64,
          params.assignment,
          params.targetElementCount,
          params.viewType,
          params.gradeLevel
        );
        return NextResponse.json(blueprintEvaluation);

      case 'judgeBlendAudio': {
        // "azure:*" model ids route to the Pronunciation Assessment judge;
        // everything else goes to the AI clip judge.
        if (typeof params.model === 'string' && params.model.startsWith('azure')) {
          const { judgeBlendAzure } = await import(
            '@/components/lumina/service/literacy/azure-blend-judge'
          );
          const azureVerdict = await judgeBlendAzure({
            audioBase64: params.audioBase64,
            targetWord: params.targetWord,
          });
          return NextResponse.json(azureVerdict);
        }
        const { judgeBlendAudio } = await import(
          '@/components/lumina/service/literacy/generate-blend-judge'
        );
        const blendVerdict = await judgeBlendAudio({
          audioBase64: params.audioBase64,
          mimeType: params.mimeType,
          targetWord: params.targetWord,
          gradeLevel: params.gradeLevel,
          model: params.model,
          thinkingLevel: params.thinkingLevel,
        });
        return NextResponse.json(blendVerdict);
      }

      case 'judgeChoiceAudio': {
        // Closed-set voice selection: which on-screen option did the student
        // say? "azure:*" model ids route to plain speech recognition +
        // option matching; everything else goes to the AI choice judge.
        if (typeof params.model === 'string' && params.model.startsWith('azure')) {
          const { judgeChoiceAzure } = await import(
            '@/components/lumina/service/literacy/azure-blend-judge'
          );
          const azureChoice = await judgeChoiceAzure({
            audioBase64: params.audioBase64,
            options: params.options,
          });
          return NextResponse.json(azureChoice);
        }
        const { judgeChoiceAudio } = await import(
          '@/components/lumina/service/literacy/generate-choice-judge'
        );
        const choiceVerdict = await judgeChoiceAudio({
          audioBase64: params.audioBase64,
          mimeType: params.mimeType,
          options: params.options,
          gradeLevel: params.gradeLevel,
          model: params.model,
          thinkingLevel: params.thinkingLevel,
        });
        return NextResponse.json(choiceVerdict);
      }

      case 'judgeOpenBuild': {
        const { judgeOpenBuild } = await import(
          '@/components/lumina/service/creation/generate-open-builder-judge'
        );
        return NextResponse.json(await judgeOpenBuild(params));
      }

      case 'judgeWordBuild': {
        const { judgeWordBuild } = await import(
          '@/components/lumina/service/build-layer/word-build-judge'
        );
        return NextResponse.json(await judgeWordBuild(params));
      }

      case 'watchBuild': {
        const { watchBuild } = await import(
          '@/components/lumina/service/build-layer/generate-build-watch'
        );
        return NextResponse.json(await watchBuild(params));
      }

      case 'evaluateDigitDrawing': {
        const { evaluateDigitDrawing } = await import(
          '@/components/lumina/service/math/generate-digit-evaluation'
        );
        const digitEvaluation = await evaluateDigitDrawing(
          params.canvasBase64,
          params.targetDigit,
          params.challengeType,
        );
        return NextResponse.json(digitEvaluation);
      }

      case 'evaluateLetterDrawing': {
        const { evaluateLetterDrawing } = await import(
          '@/components/lumina/service/literacy/generate-letter-evaluation'
        );
        const letterEvaluation = await evaluateLetterDrawing(
          params.imageBase64,
          params.targetLetter,
          params.letterCase,
          params.challengeType,
        );
        return NextResponse.json(letterEvaluation);
      }

      // ============================================
      // BIOLOGY PRIMITIVES
      // ============================================

      case 'generateSpeciesImage':
        const { generateSpeciesImage } = await import(
          '@/components/lumina/service/biology/generate-species-profile'
        );
        const speciesImageUrl = await generateSpeciesImage(params.imagePrompt);
        return NextResponse.json({ imageUrl: speciesImageUrl });

      // ============================================
      // ENGINEERING PRIMITIVES
      // ============================================

      case 'generateMachineImage':
        const { generateMachineImage } = await import(
          '@/components/lumina/service/engineering/generate-machine-profile'
        );
        const machineImageUrl = await generateMachineImage(params.imagePrompt);
        return NextResponse.json({ imageUrl: machineImageUrl });

      // ============================================
      // MEDIA PLAYER (on-demand segment visuals)
      // ============================================

      case 'generateMediaImage':
        const { generateMediaImage } = await import(
          '@/components/lumina/service/media-player/generate-media-player'
        );
        const mediaImageUrl = await generateMediaImage(
          params.imagePrompt,
          params.resolution || '1K'
        );
        return NextResponse.json({ imageUrl: mediaImageUrl });

      // ============================================
      // MISCONCEPTION LOOP — S2 distiller (Diagnosis Lab / capture hook)
      // ============================================

      case 'writeAttemptNote': {
        const { attemptNotesOff } = await import('@/components/lumina/service/attemptNotes/notes');
        if (attemptNotesOff() || !params?.record?.work) return NextResponse.json(null);
        const { writeAttemptNote } = await import('@/components/lumina/service/attemptNotes/writeAttemptNote');
        return NextResponse.json(await writeAttemptNote(params.record));
      }

      case 'distillLearningObservation': {
        const { distillLearningObservation } = await import(
          '@/components/lumina/evaluation/diagnosis/distillLearningObservation'
        );
        return NextResponse.json(await distillLearningObservation(params.evidence));
      }

      case 'distillMisconception': {
        const { distillMisconception } = await import(
          '@/components/lumina/evaluation/diagnosis/distillMisconception'
        );
        const diagnosis = await distillMisconception(params.evidence, {
          score: params.score,
          success: params.success,
          subskillId: params.subskillId,
          evalMode: params.evalMode,
          gradeLevel: params.gradeLevel,
          subject: params.subject,
        });
        return NextResponse.json(diagnosis);
      }

      case 'generateTopicSuggestions': {
        const { generateTopicSuggestions } = await import(
          '@/components/lumina/service/topic-suggestions/generate-topic-suggestions'
        );
        const suggestions = await generateTopicSuggestions(
          params.gradeLevel,
          params.count,
          params.previousTopics
        );
        return NextResponse.json(suggestions);
      }

      default:
        return NextResponse.json(
          { error: `Unknown action: ${action}` },
          { status: 400 }
        );
    }
  } catch (error) {
    // This server may not send a child's answers. The body says so in words a child's screen may show.
    if (error instanceof LearnerDataNotAllowed)
      return NextResponse.json({ error: CHECK_OFF_LINE, code: CHECK_NOT_ALLOWED }, { status: 403 });
    console.error('API Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
