import { NextRequest, NextResponse } from 'next/server';
import { UNIVERSAL_CATALOG } from '@/components/lumina/service/manifest/catalog';
import { generateComponentContent } from '@/components/lumina/service/geminiService';
import { withDataScope } from '@/components/lumina/service/aiProvider/dataScope';
import { withSpendSource } from '@/components/lumina/service/spend/spendMeter';
import type { ComponentDefinition, EvalModeDefinition } from '@/components/lumina/types';

/**
 * GET /api/lumina/eval-test
 *
 * Without query params: returns catalog of all primitives with eval modes.
 * With ?componentId=X&evalMode=Y: runs a single test and returns full data (for CLI/Claude Code).
 *
 * Optional: &topic=X &gradeLevel=X
 */
async function handleGet(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const componentId = searchParams.get('componentId');
  const evalMode = searchParams.get('evalMode');

  // Single-test mode: returns full generated data for CLI analysis
  if (componentId && evalMode) {
    const testTopic = searchParams.get('topic') || 'number sense';
    const testGradeLevel = searchParams.get('gradeLevel') || 'elementary';
    // Optional ?theta= for difficulty-sweep testing. NOTE: the numeric
    // within-mode theta path was retired — no generator currently reads
    // config.studentTheta, so this is presently inert (kept for harness compat).
    const thetaParam = searchParams.get('theta');
    const studentTheta = thetaParam !== null ? parseFloat(thetaParam) : undefined;
    // Optional ?verb= — the objective's Bloom verb, which drives within-mode
    // difficulty (the cognitive tier). Mirrors config.objectiveVerb as
    // flattenManifestToLayout stamps it, so the keystone is testable in isolation.
    const objectiveVerb = searchParams.get('verb') || undefined;
    // Optional ?difficulty= — the per-component support tier ('easy'|'medium'|
    // 'hard') the manifest stamps onto config.difficulty. Generators that
    // implement support tiers (bar-model, area-model, …) read this to withdraw
    // scaffolding AND raise structural problem difficulty within the eval mode.
    // Threaded through verbatim so a tier sweep is testable in isolation.
    const difficulty = searchParams.get('difficulty') || undefined;
    // Optional ?intent= — the per-component intent the manifest would stamp
    // (e.g. "Visualize the order of numbers 1 to 10"). In production this reaches
    // the generator as config.intent via flattenManifestToLayout; threaded here so
    // topic+intent fidelity is testable in isolation (see /topic-fidelity). Most
    // generators only read `topic`, so this is inert unless the generator reads it.
    const intent = searchParams.get('intent') || undefined;
    // Optional ?grade= — the objective's canonical curriculum grade ('K'|'1'..'12').
    // In production flattenManifestToLayout stamps it as config.objectiveGrade and
    // resolveGenerationContext normalizes it to ctx.grade; threaded here so
    // grade fidelity is testable in isolation (see /grade-fidelity).
    const grade = searchParams.get('grade') || undefined;
    // Optional ?remediationFocus= - private Misconception Loop signal normally
    // stamped per objective by flattenManifestToLayout. This tap lets Phase 2
    // Probe G exercise the real registry/generator path without a live student.
    const remediationFocus = searchParams.get('remediationFocus') || undefined;
    // Optional ?count= — how many challenges the lesson is asking this instance for,
    // stamped as config.challengeCount (the field the registry already uses). Threaded
    // here so "did the mode ship the count the lesson asked for" is testable, which is
    // the yield half of a mastery session — a mode that quietly ships 2 of 5 is a demo.
    const countParam = searchParams.get('count');
    const challengeCount = countParam !== null ? parseInt(countParam, 10) : undefined;

    const component = UNIVERSAL_CATALOG.find((c) => c.id === componentId);
    const modeDefinition = component?.evalModes?.find((m) => m.evalMode === evalMode);

    const item = {
      componentId,
      instanceId: `eval-test-${componentId}-${evalMode}-${Date.now()}`,
      config: {
        targetEvalMode: evalMode,
        ...(studentTheta !== undefined && Number.isFinite(studentTheta) ? { studentTheta } : {}),
        ...(objectiveVerb ? { objectiveVerb } : {}),
        ...(difficulty ? { difficulty } : {}),
        ...(intent ? { intent } : {}),
        ...(grade ? { objectiveGrade: grade } : {}),
        ...(remediationFocus ? { remediationFocus } : {}),
        ...(challengeCount !== undefined && Number.isFinite(challengeCount) && challengeCount > 0
          ? { challengeCount }
          : {}),
      },
    };

    const startTime = Date.now();
    try {
      const result = await generateComponentContent(item, testTopic, testGradeLevel);
      const duration = Date.now() - startTime;

      if (!result || !result.data) {
        return NextResponse.json({
          status: 'fail',
          componentId,
          evalMode,
          duration,
          error: 'Generator returned null or empty data',
        }, { status: 500 });
      }

      // Validate challenge types
      const data = result.data as Record<string, unknown>;
      const validation = validateChallengeTypes(data, componentId, evalMode);

      // HW-6: a flash-lite repetition runaway can parse cleanly and still be a
      // 300 KB payload — challenge-count validation alone reported one as a
      // pass. Report payload size + the longest single string, and fail on a
      // degenerate one: no legitimate field approaches 10 KB (passages and
      // briefs top out far below), so a string past that bar is a repetition
      // loop, not content.
      let longestString = 0;
      let longestStringPath = '';
      const walkStrings = (node: unknown, path: string): void => {
        if (typeof node === 'string') {
          // A whole sandboxed page (agent-canvas, generated displays) is code built by the compiler, not model text.
          if (node.startsWith('<!doctype html>')) return;
          if (node.length > longestString) { longestString = node.length; longestStringPath = path; }
        } else if (Array.isArray(node)) {
          node.forEach((v, i) => walkStrings(v, `${path}[${i}]`));
        } else if (node && typeof node === 'object') {
          for (const [k, v] of Object.entries(node)) walkStrings(v, path ? `${path}.${k}` : k);
        }
      };
      walkStrings(result.data, '');
      const payloadBytes = JSON.stringify(result.data).length;
      const runawaySuspect = longestString > 10_000;

      return NextResponse.json({
        status: validation.valid && !runawaySuspect ? 'pass' : 'fail',
        componentId,
        evalMode,
        duration,
        catalogMeta: modeDefinition ? {
          label: modeDefinition.label,
          beta: modeDefinition.beta,
          scaffoldingMode: modeDefinition.scaffoldingMode,
          allowedChallengeTypes: modeDefinition.challengeTypes,
          description: modeDefinition.description,
        } : null,
        validation: {
          challengeCount: validation.challengeCount,
          typesFound: validation.typesFound,
          disallowedTypes: validation.disallowedTypes,
          error: validation.error,
          payloadBytes,
          longestStringLength: longestString,
          longestStringPath,
          runawaySuspect,
          ...(runawaySuspect ? { runawayError: `Longest string is ${longestString} chars at ${longestStringPath} — repetition-loop suspect` } : {}),
        },
        fullData: result.data,
      });
    } catch (error: unknown) {
      const duration = Date.now() - startTime;
      const message = error instanceof Error ? error.message : 'Unknown error';
      return NextResponse.json({
        status: 'error',
        componentId,
        evalMode,
        duration,
        error: message,
      }, { status: 500 });
    }
  }

  // Catalog mode: list all primitives with eval modes
  const primitivesWithEvalModes = UNIVERSAL_CATALOG
    .filter((c: ComponentDefinition) => c.evalModes && c.evalModes.length > 0)
    .map((c: ComponentDefinition) => ({
      id: c.id,
      description: c.description,
      evalModes: c.evalModes!.map((m: EvalModeDefinition) => ({
        evalMode: m.evalMode,
        label: m.label,
        beta: m.beta,
        scaffoldingMode: m.scaffoldingMode,
        challengeTypes: m.challengeTypes,
        description: m.description,
      })),
    }));

  return NextResponse.json({
    totalPrimitives: primitivesWithEvalModes.length,
    totalEvalModes: primitivesWithEvalModes.reduce((sum, p) => sum + p.evalModes.length, 0),
    primitives: primitivesWithEvalModes,
  });
}

/**
 * POST /api/lumina/eval-test
 *
 * Runs one or more eval mode tests by calling the actual Gemini generators.
 *
 * Body: {
 *   tests: Array<{ componentId: string, evalMode: string }>,
 *   topic?: string,       // default: "number sense"
 *   gradeLevel?: string   // default: "elementary"
 * }
 *
 * Returns streamed NDJSON so the dashboard can show results as they complete.
 */
async function handlePost(request: NextRequest) {
  const body = await request.json();
  const {
    tests,
    topic = 'number sense',
    gradeLevel = 'elementary',
  } = body as {
    tests: Array<{ componentId: string; evalMode: string }>;
    topic?: string;
    gradeLevel?: string;
  };

  if (!tests || !Array.isArray(tests) || tests.length === 0) {
    return NextResponse.json({ error: 'tests array is required' }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new TransformStream();
  const writer = stream.writable.getWriter();

  const sendEvent = async (event: Record<string, unknown>) => {
    const data = JSON.stringify(event) + '\n';
    await writer.write(encoder.encode(data));
  };

  // Run tests sequentially to avoid Gemini rate limits
  (async () => {
    let passed = 0;
    let failed = 0;
    let errored = 0;

    for (let i = 0; i < tests.length; i++) {
      const { componentId, evalMode } = tests[i];
      const startTime = Date.now();

      try {
        const item = {
          componentId,
          instanceId: `eval-test-${componentId}-${evalMode}-${Date.now()}`,
          config: { targetEvalMode: evalMode },
        };

        const result = await generateComponentContent(item, topic, gradeLevel);
        const duration = Date.now() - startTime;

        if (!result || !result.data) {
          failed++;
          await sendEvent({
            type: 'test-result',
            index: i,
            total: tests.length,
            componentId,
            evalMode,
            status: 'fail',
            duration,
            error: 'Generator returned null or empty data',
          });
          continue;
        }

        // Validate: check that generated challenge types match allowed types
        const data = result.data;
        const validation = validateChallengeTypes(data, componentId, evalMode);

        if (validation.valid) {
          passed++;
          await sendEvent({
            type: 'test-result',
            index: i,
            total: tests.length,
            componentId,
            evalMode,
            status: 'pass',
            duration,
            challengeCount: validation.challengeCount,
            typesFound: validation.typesFound,
            data: summarizeData(data),
          });
        } else {
          failed++;
          await sendEvent({
            type: 'test-result',
            index: i,
            total: tests.length,
            componentId,
            evalMode,
            status: 'fail',
            duration,
            challengeCount: validation.challengeCount,
            typesFound: validation.typesFound,
            disallowedTypes: validation.disallowedTypes,
            error: validation.error,
            data: summarizeData(data),
          });
        }
      } catch (error: unknown) {
        errored++;
        const duration = Date.now() - startTime;
        const message = error instanceof Error ? error.message : 'Unknown error';
        await sendEvent({
          type: 'test-result',
          index: i,
          total: tests.length,
          componentId,
          evalMode,
          status: 'error',
          duration,
          error: message,
        });
      }
    }

    await sendEvent({
      type: 'summary',
      total: tests.length,
      passed,
      failed,
      errored,
    });

    await writer.close();
  })();

  return new Response(stream.readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

interface ValidationResult {
  valid: boolean;
  challengeCount: number;
  typesFound: string[];
  disallowedTypes?: string[];
  error?: string;
}

/**
 * Look up the catalog to find allowed types, then check generated data.
 * Handles both array-based challenges and root-level type fields.
 */
export function validateChallengeTypes(
  data: Record<string, unknown>,
  componentId: string,
  evalMode: string,
): ValidationResult {
  // Find allowed types from catalog
  const component = UNIVERSAL_CATALOG.find((c) => c.id === componentId);
  const modeDefinition = component?.evalModes?.find((m) => m.evalMode === evalMode);

  if (!modeDefinition) {
    return { valid: true, challengeCount: 0, typesFound: [], error: 'No eval mode in catalog (skipped validation)' };
  }

  const allowedList = modeDefinition.challengeTypes;
  const allowed = new Set(allowedList);

  // An open build payload (qa/open-build/ROADMAP.md, OB-3L) names its task at the root and holds its items in its own
  // array; the whole session is the pinned mode's one challenge type.
  const buildArray = { build_affix: 'buildItems', build_inflect: 'buildItems', letter_build: 'buildItems', pair_build: 'pairItems',
    paragraph_build: 'paragraphs', sentence_build: 'sentences', opinion_build: 'opinions', figurative_build: 'makes' }[String(data.task ?? '')];
  // revision-workshop holds its sentences to revise in `targets` (reorganize: the sentences to order).
  if (componentId === 'revision-workshop') {
    const n = Array.isArray(data.targets) ? (data.targets as unknown[]).length : 0;
    const skill = String(data.revisionSkill ?? '');
    return n > 0 && allowed.has(skill)
      ? { valid: true, challengeCount: n, typesFound: [skill] }
      : { valid: false, challengeCount: n, typesFound: skill ? [skill] : [], error: n ? `revisionSkill ${skill} is not this mode's` : 'No targets' };
  }
  if (buildArray) {
    const n = Array.isArray(data[buildArray]) ? (data[buildArray] as unknown[]).length : 0;
    return n > 0
      ? { valid: true, challengeCount: n, typesFound: [...allowedList] }
      : { valid: false, challengeCount: 0, typesFound: [], error: `Open build payload has no ${buildArray}` };
  }

  // Try to find challenges in various array names
  const arrayNames = ['challenges', 'words', 'instances', 'questions', 'items', 'problems'];
  let challenges: Array<Record<string, unknown>> | null = null;
  let arrayName = '';

  for (const name of arrayNames) {
    if (Array.isArray(data[name])) {
      challenges = data[name] as Array<Record<string, unknown>>;
      arrayName = name;
      break;
    }
  }

  // Check root-level type field (e.g., function-machine)
  // Prefer the explicit eval identity when a primitive also carries a separate
  // presentation-phase `type` (fast-fact is the canonical example).
  const typeFieldNames = ['challengeType', 'type', 'mode', 'operation', 'clueType', 'patternType', 'sentenceType'];
  for (const field of typeFieldNames) {
    if (typeof data[field] === 'string' && !challenges) {
      const rootType = data[field] as string;
      const typesFound = [rootType];
      const disallowed = typesFound.filter((t) => !allowed.has(t));
      return {
        valid: disallowed.length === 0,
        challengeCount: 1,
        typesFound,
        disallowedTypes: disallowed.length > 0 ? disallowed : undefined,
        error: disallowed.length > 0
          ? `Root-level type "${rootType}" not in allowed types [${allowedList.join(', ')}]`
          : undefined,
      };
    }
  }

  if (!challenges || challenges.length === 0) {
    // An eval mode without usable items is a failed generation. Root-level
    // task shapes already returned above; an empty or unknown array shape must
    // not be reported as a pass.
    return {
      valid: false,
      challengeCount: 0,
      typesFound: [],
      error: challenges
        ? `Generated ${arrayName} array is empty; no usable evaluation content was produced`
        : `No challenge array found (checked: ${arrayNames.join(', ')}). Data keys: [${Object.keys(data).join(', ')}]`,
    };
  }

  // Extract types from challenges
  const typesFound: string[] = [];
  for (const challenge of challenges) {
    for (const field of typeFieldNames) {
      if (typeof challenge[field] === 'string') {
        typesFound.push(challenge[field] as string);
        break;
      }
    }
  }

  const uniqueTypes = typesFound.filter((t, i) => typesFound.indexOf(t) === i);
  const disallowed = uniqueTypes.filter((t) => !allowed.has(t));

  return {
    valid: disallowed.length === 0,
    challengeCount: challenges.length,
    typesFound: uniqueTypes,
    disallowedTypes: disallowed.length > 0 ? disallowed : undefined,
    error: disallowed.length > 0
      ? `Found disallowed types [${disallowed.join(', ')}] in ${arrayName}. Allowed: [${allowedList.join(', ')}]`
      : undefined,
  };
}

/**
 * Create a compact summary of the generated data (first challenge + key counts)
 */
function summarizeData(data: Record<string, unknown>): Record<string, unknown> {
  const summary: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(data)) {
    if (Array.isArray(value)) {
      summary[key] = `Array(${value.length})`;
      if (value.length > 0) {
        summary[`${key}[0]`] = value[0];
      }
    } else if (typeof value === 'object' && value !== null) {
      summary[key] = `Object(${Object.keys(value).length} keys)`;
    } else {
      summary[key] = value;
    }
  }

  return summary;
}

// A test route: its Gemini calls count against the automated daily cap, whoever started the server (spendMeter.ts).
export async function GET(request: NextRequest) {
  return withSpendSource('harness', new URL(request.url).searchParams.get('componentId') ?? 'eval-test', () => withDataScope('content', () => handleGet(request)));
}

export async function POST(request: NextRequest) {
  return withSpendSource('harness', 'eval-test', () => withDataScope('content', () => handlePost(request)));
}
