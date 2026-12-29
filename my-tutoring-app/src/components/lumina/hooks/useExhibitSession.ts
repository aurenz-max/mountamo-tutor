import { useCallback, useEffect, useRef, useState } from 'react';
import {
  generateIntroBriefing,
  generateExhibitManifestWithObjectivesStreaming,
  buildCompleteExhibitFromManifestStreaming,
  type ManifestProgressCallback,
} from '../service/lessonApi';
import { GameState, type ExhibitData, type ExhibitManifest, type IntroBriefingData } from '../types';
import type { GradeLevel } from '../components/GradeLevelSelector';
import { fetchGenerationContext, fetchStudentPersona } from '../service/studentContext/fetchGenerationContext';
import { loadLearnerProfile } from '../service/learner/loadProfile';
import type { Reads } from '../service/learner/profile';
import type { StudentGenerationContext } from '../service/studentContext/types';
import type { EvidenceSpec } from '../service/agent-kit/evidence';
import { buildPulseCheckManifest, buildPulseBrief } from '../service/manifest/pulse-check-manifest';
import { buildPlayDayManifest, buildPlayDayBrief } from '../service/manifest/preschool-play/play-day-manifest';
import { getPlayDay, playableCanvases } from '../service/manifest/preschool-play/playDays';
import { loadPlayProgress, localDate, recordPlayDay } from '../service/manifest/preschool-play/playDayProgress';
import { closePlayNote, startPlayNote } from '../service/manifest/preschool-play/playNotes';
import { askForCard } from '../service/childAgent/askForCard';
import { builtGames } from '../service/childAgent/cardPacket';
import { planPlayDay } from '../service/manifest/preschool-play/playSets';
import { exhibitFromPackage, type LessonPackage } from '../service/qa/lessonBench/lessonPackage';
import { assembleExhibitFromContent } from '../service/exhibitAssembly';
import { openingManifest } from '../service/director/beta/pieces';
import { setActiveLessonPackage } from '../service/qa/lessonBench/lessonBenchSession';

export interface ComponentStatus {
  id: string;
  name: string;
  status: 'pending' | 'building' | 'completed';
  index: number;
  total: number;
  title?: string;
  intent?: string;
  objectiveId?: string;
  objectiveText?: string;
  objectiveVerb?: string;
}

export interface ExhibitProgress {
  message: string;
  thoughts: string[];
  componentStatuses: ComponentStatus[];
}

export interface GenerateOptions {
  topic: string;
  gradeLevel: GradeLevel;
  /**
   * Curriculum-launched objectives may carry their own subskill IDs (e.g. a
   * daily-session block, where each objective is a distinct subskill). When
   * present these let the personalization step skip embedding retrieval.
   */
  preBuiltObjectives?: Array<{
    id: string; text: string; verb: string; icon: string;
    /** Display sentence (parent_summary); generators read `text`. */
    label?: string;
    subskillId?: string; skillId?: string;
    /** Canonical curriculum grade ('K'|'1'..'12') — flows to generators as ctx.grade. */
    grade?: string;
    /** The evidence this objective must collect, when the launcher already knows it; else the brief writes it. */
    evidence?: EvidenceSpec;
  }>;
  /**
   * Set when the lesson was launched from a single known curriculum node (the
   * browser). The whole lesson is that one subskill, so the brief's generated
   * objectives all resolve to it — no retrieval sweep needed.
   */
  curriculumContext?: { subject: string; skillId: string; subskillId: string };
  /**
   * Exhibit shape. 'lesson' (default) runs the full curated pipeline
   * (brief → manifest → build). 'pulse' is the daily measurement beat: NO
   * narrative brief, NO manifest LLM — a code-built knowledge-check over the
   * preBuiltObjectives, launched fast. Measurement, not instruction.
   * 'play' is a preschool play day (`playDayId`): three hand-picked canvases,
   * built in code the same way, with no model call for the brief or manifest.
   * 'tutor' is the beta tutor session: the brief and objectives as in a lesson,
   * then no manifest and no build; the tutor builds one piece at a time
   * (`service/director/beta/pieces.ts`).
   */
  sessionShape?: 'lesson' | 'pulse' | 'play' | 'tutor';
  /** The play day, or one canvas (`oneCanvasPlayId`), to launch with sessionShape 'play' (`preschool-play/playDays.ts`). */
  playDayId?: string;
  /**
   * Mid-session continuity for the curator brief: one sentence describing
   * what the student finished MOMENTS AGO in this same session ("a Social
   * Studies lesson: Places And Environments"). When present, the brief's
   * hook hands off from it and cross-day facts (streak, yesterday's session)
   * are suppressed — the day is already in motion.
   */
  sessionHandoff?: string;
  /**
   * Lesson Bench REPLAY. A saved package (manifest + curator brief + every
   * generated block) renders as-is: no brief, no manifest, no generators.
   * Same launch verb, same exhibit shape, and the live tutor still connects
   * at mount exactly as in production. `topic`/`gradeLevel` are ignored in
   * favour of the package's own. See service/qa/lessonBench/lessonPackage.ts.
   */
  replay?: LessonPackage;
}

export interface ExhibitSession {
  phase: GameState;
  brief: IntroBriefingData | null;
  exhibit: ExhibitData | null;
  progress: ExhibitProgress;
  generate: (options: GenerateOptions) => Promise<void>;
  reset: () => void;
}

/**
 * useExhibitSession — encapsulates the 3-step lesson pipeline:
 *   1. Curator brief  (generateIntroBriefing)
 *   2. Manifest        (generateExhibitManifestWithObjectivesStreaming)
 *   3. Exhibit build   (buildCompleteExhibitFromManifestStreaming)
 *
 * Returns stable `generate` and `reset` callbacks. All intermediate state
 * (loading messages, thinking, component build progress) is exposed through
 * the `progress` object so the caller can render a loading screen.
 *
 * When `studentId` is provided, the brief's objectives are resolved against
 * the curriculum (embedding retrieval) and the student's IRT/mastery state
 * is injected into manifest generation. Personalization is strictly
 * fail-soft: any error or timeout falls back to the unpersonalized pipeline.
 */
/** One status row per manifest item, all building: the code-built shapes have nothing to stream before the build. */
const buildingStatuses = (layout: ExhibitManifest['layout']): ComponentStatus[] => (layout ?? []).map((item, index, all) => ({
  id: item.instanceId,
  name: item.componentId,
  status: 'building' as const,
  index: index + 1,
  total: all.length,
  title: item.title,
  intent: item.intent,
}));

/** Canvases a grown-up voted to hold until they are fixed. None on any failure: a play day still runs. */
async function fetchHeldCanvases(): Promise<string[]> {
  try {
    const res = await fetch('/api/lumina/canvas/vote', { signal: AbortSignal.timeout(4000) });
    const body = res.ok ? await res.json() as { held?: unknown } : null;
    return Array.isArray(body?.held) ? body.held.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/** `reads`: what a grown-up set this child reads (`Child.reads`); it wins over the grade and the records in the learner profile. */
export function useExhibitSession(studentId?: string, reads?: Reads | null): ExhibitSession {
  // Read when a lesson starts, so changing the setting never rebuilds `generate`.
  const readsRef = useRef(reads);
  readsRef.current = reads;
  const [phase, setPhase] = useState<GameState>(GameState.IDLE);
  const [brief, setBrief] = useState<IntroBriefingData | null>(null);
  const [exhibit, setExhibit] = useState<ExhibitData | null>(null);
  const [message, setMessage] = useState('');
  const [thoughts, setThoughts] = useState<string[]>([]);
  const [componentStatuses, setComponentStatuses] = useState<ComponentStatus[]>([]);

  const generate = useCallback(async (options: GenerateOptions) => {
    const { topic, gradeLevel, preBuiltObjectives, curriculumContext } = options;
    // LESSON BENCH REPLAY — the package IS the lesson. Assemble through the
    // production assembly step and go straight to PLAYING.
    if (options.replay) {
      const pkg = options.replay;
      setPhase(GameState.GENERATING);
      setMessage(`Replaying lesson package: ${pkg.id}`);
      setThoughts([]);
      setComponentStatuses([]);
      try {
        const data = exhibitFromPackage(pkg);
        setBrief(pkg.curatorBrief);
        setActiveLessonPackage(pkg);
        setExhibit(data);
        setPhase(GameState.PLAYING);
      } catch (error) {
        console.error(error);
        setActiveLessonPackage(null);
        setPhase(GameState.ERROR);
      }
      return;
    }

    if (!topic.trim()) return;

    setPhase(GameState.GENERATING);
    setMessage(`Curating exhibit: ${topic.substring(0, 30)}...`);
    setThoughts([]);
    setComponentStatuses([]);
    setBrief(null);

    // PULSE SHAPE — the daily measurement beat. Deterministic and fast: no
    // persona, no curator brief, no manifest LLM. A code-built manifest holds
    // one orchestrated knowledge-check spanning the block's objectives, each
    // problem attributing to its own objective's subskill. The exhibit opens
    // straight on the check (no intro card is emitted without a curatorBrief).
    if (options.sessionShape === 'pulse' && preBuiltObjectives?.length) {
      try {
        setMessage('⚡ Preparing your Daily Pulse — a few quick wins…');
        const pulseBrief = buildPulseBrief(topic, gradeLevel, preBuiltObjectives);
        setBrief(pulseBrief);
        const manifest = buildPulseCheckManifest(topic, gradeLevel, preBuiltObjectives);

        setComponentStatuses(buildingStatuses(manifest.layout));

        const data = await buildCompleteExhibitFromManifestStreaming(
          manifest,
          pulseBrief,
          {
            onComponentComplete: (event) => {
              setComponentStatuses(prev => prev.map(c =>
                c.id === event.instanceId ? { ...c, status: 'completed' as const } : c
              ));
            },
          }
        );
        setExhibit(data);
        setPhase(GameState.PLAYING);
      } catch (error) {
        console.error(error);
        setPhase(GameState.ERROR);
      }
      return;
    }

    // PLAY SHAPE: a preschool play day. The canvases are already authored and
    // checked, so the build only loads them.
    const playDay = options.sessionShape === 'play' ? getPlayDay(options.playDayId) : undefined;
    if (options.sessionShape === 'play') {
      try {
        if (!playDay) throw new Error(`unknown play day "${options.playDayId}"`);
        setMessage(`🧸 Getting ${playDay.title} ready…`);
        const [held, progress] = await Promise.all([fetchHeldCanvases(), studentId ? loadPlayProgress(studentId) : null]);
        // The day branches on how the child played (`playSets.ts`): each canvas's run, and a review after a hard day.
        const plan = planPlayDay(playDay, progress?.canvases ?? {}, localDate());
        const today = { ...playDay, canvases: plan.canvases };
        if (plan.review) console.log(`[play] ${plan.review} comes back as the warm-up: the last number game was hard`);
        const playBrief = buildPlayDayBrief(today, held);
        setBrief(playBrief);
        const manifest = buildPlayDayManifest(today, { studentId, held, sets: plan.sets });
        setComponentStatuses(buildingStatuses(manifest.layout));
        const data = await buildCompleteExhibitFromManifestStreaming(manifest, playBrief, {
          onComponentComplete: (event) => {
            setComponentStatuses(prev => prev.map(c =>
              c.id === event.instanceId ? { ...c, status: 'completed' as const } : c
            ));
          },
        });
        // Only once it is built: a failed build does not use a day up.
        if (studentId) {
          void recordPlayDay(studentId, playDay.id, 'started');
          startPlayNote(studentId, playDay, playableCanvases(today, held));
          // The child starts at once; Pip gets the agent's card for these games when it is written.
          void askForCard(studentId, builtGames(data.orderedComponents ?? []));
        }
        setExhibit(data);
        setPhase(GameState.PLAYING);
      } catch (error) {
        console.error(error);
        setPhase(GameState.ERROR);
      }
      return;
    }

    try {
      // STEP 0: Lightweight persona fetch (name + last session) so the brief can
      // greet by name. Pure identity — no objectives, no curriculum retrieval —
      // so it's safe to run before the brief exists. Fail-soft: null ⇒ the brief
      // greets generically, exactly as it did before.
      const persona = studentId
        ? await fetchStudentPersona(studentId, topic)
        : null;

      // STEP 1: Curator brief
      setMessage('🎯 Generating lesson introduction...');
      // Curriculum-launched lessons pass their objectives in: the brief keeps them
      // verbatim and writes the evidence each one must collect (and aims the hook
      // and roadmap at them instead of at the bare topic).
      let generatedBrief = await generateIntroBriefing(
        topic, gradeLevel, persona, options.sessionHandoff, preBuiltObjectives
      );
      console.log('📚 Curator brief generated:', generatedBrief);

      let objectives = generatedBrief.objectives;

      if (preBuiltObjectives) {
        // Lesson Group Builder path — the user's selections are the objectives,
        // with the brief's evidence attached (by id, then by position); every
        // other brief field (hook, big idea, mindset, roadmap) is kept.
        const written = Array.isArray(generatedBrief.objectives) ? generatedBrief.objectives : [];
        const merged = preBuiltObjectives.map((o, i) => {
          if (o.evidence) return o;
          const w = written.find(x => x.id === o.id) ?? written[i];
          return w?.evidence ? { ...o, evidence: w.evidence } : o;
        }) as typeof generatedBrief.objectives;
        objectives = merged;
        generatedBrief = { ...generatedBrief, objectives: merged };
        console.log('📚 Overriding objectives with lesson group selections:', objectives);
      }

      setBrief(generatedBrief);

      // STEP 1.5: Resolve objectives → curriculum subskills → student state.
      // This is the personalization seam: the brief's objectives carry enough
      // signal for scoped embedding retrieval, and the resolved subskills key
      // into the student's competency/mastery/IRT state. Null on any failure
      // — the manifest then generates exactly as before.
      let studentContext: StudentGenerationContext | null = null;
      if (studentId) {
        setMessage('🎓 Personalizing for this student...');

        // Curriculum-launched lessons already know their subskill(s), so they
        // pass the IDs and the backend skips embedding retrieval. Two shapes:
        //  • preBuiltObjectives carry per-objective subskill IDs (multi-subskill
        //    block/group) → forward them per objective.
        //  • a single curriculumContext (browser launch) → the whole lesson is
        //    one subskill; the backend applies it to every brief objective.
        // Free-form (neither present) falls through to the retrieval sweep.
        const contextObjectives = preBuiltObjectives
          ? preBuiltObjectives.map(o => ({
              id: o.id, text: o.text, verb: o.verb,
              subskillId: o.subskillId, skillId: o.skillId, grade: o.grade,
            }))
          : objectives;

        studentContext = await fetchGenerationContext({
          studentId,
          topic,
          gradeLevel,
          subject: generatedBrief.subject,
          objectives: contextObjectives,
          // Lesson-level node only applies when objectives don't carry their own.
          curriculumContext: preBuiltObjectives ? undefined : curriculumContext,
          // STEP 0 already fetched the persona (it's identical across calls), so
          // tell the backend not to rebuild it — only fall back to building it
          // here if STEP 0 came back empty (transient failure).
          includePersona: !persona,
        });

        // Re-attach the persona STEP 0 fetched: the backend skipped it above, so
        // inject it here for the manifest's student-voice block.
        if (studentContext && persona && !studentContext.studentProfile) {
          studentContext = { ...studentContext, studentProfile: persona };
        }

        // Persist the objective→subskill resolution this call just computed:
        // stamp curriculum IDs onto the objectives so submissions attribute
        // per objective (ExhibitContext → usePrimitiveEvaluation) and the
        // manifest flatten stamps per-component/per-KC-problem attribution
        // keys. preBuiltObjectives already carry IDs (kept via ??); this makes
        // free-form and single-subskill browser lessons attribution-complete too.
        if (studentContext?.objectives?.length) {
          const resolvedById = new Map(
            studentContext.objectives
              .filter(o => o.subskillId)
              .map(o => [o.objectiveId, o])
          );
          if (resolvedById.size > 0) {
            objectives = objectives.map(o => {
              const r = resolvedById.get(o.id);
              return r
                ? { ...o, subskillId: o.subskillId ?? r.subskillId, skillId: o.skillId ?? r.skillId }
                : o;
            });
            generatedBrief = { ...generatedBrief, objectives };
            setBrief(generatedBrief);
          }
        }
      }

      // TUTOR SHAPE (beta): the lesson opens on its brief at once. The planner's activities for every objective come while
      // Pip says hello, and are built ahead as she teaches: a pool the tutor chooses from (`components/director/BetaTutorSession.tsx`).
      if (options.sessionShape === 'tutor') {
        const opening = openingManifest({ topic, gradeLevel, subject: generatedBrief.curriculumSubject ?? generatedBrief.subject, title: topic, objectives });
        const data = assembleExhibitFromContent(opening, generatedBrief, new Map());
        const plan = generateExhibitManifestWithObjectivesStreaming(topic, gradeLevel, objectives, undefined, studentContext, studentId, true)
          .catch(e => { console.error('The lesson plan failed; the tutor picks each piece itself', e); return null; });
        // What this child can do, read from their records while Pip says hello: every piece is checked against it.
        const learner = loadLearnerProfile(studentId, objectives.map(o => (o as { grade?: string }).grade).find(Boolean) ?? gradeLevel, { reads: readsRef.current ?? undefined });
        setExhibit({ ...data, tutorBeta: { plan, learner, learningObservations: studentContext?.learningObservations ?? null, objectives: objectives.map(o => ({ id: o.id, text: o.text, verb: o.verb,
          subskillId: o.subskillId, skillId: o.skillId, grade: (o as { grade?: string }).grade })) } });
        setPhase(GameState.PLAYING);
        return;
      }

      // STEP 2: Manifest generation with streaming
      setMessage('📋 Generating exhibit blueprint...');

      const manifestCallbacks: ManifestProgressCallback = {
        onProgress: (msg: string) => {
          console.log('🔄 Manifest Progress:', msg);
          setMessage(msg);
        },
        onThinking: (thought: string) => {
          console.log('🧠 AI Thinking:', thought);
          setThoughts(prev => [...prev.slice(-4), thought]);
        },
        onPartialManifest: (partial) => {
          console.log('📦 Partial Manifest:', partial);
        },
      };

      const manifest = await generateExhibitManifestWithObjectivesStreaming(
        topic,
        gradeLevel,
        objectives,
        manifestCallbacks,
        studentContext,
        studentId,
      );
      console.log('🗺️ Manifest generated based on learning objectives');

      // STEP 3: Build complete exhibit from manifest (with real streaming progress)
      setMessage('🎨 Building components in parallel...');
      setThoughts([]);

      // Initialize all components as "building" — they're all in-flight in parallel
      const totalComponents = manifest.layout?.length || 0;
      const initialStatuses: ComponentStatus[] = (manifest.layout || []).map((item, index) => ({
        id: item.instanceId,
        name: item.componentId,
        status: 'building' as const,
        index: index + 1,
        total: totalComponents,
        title: item.title,
        intent: item.intent,
        objectiveId: item.config?.objectiveId,
        objectiveText: item.config?.objectiveText,
        objectiveVerb: item.config?.objectiveVerb,
      }));
      setComponentStatuses(initialStatuses);

      // Stream real build progress — each component marked complete as it actually finishes.
      // The signed observation packet from STEP 1.5 rides along: generation reads
      // it instead of calling the backend, so the lesson's observations are fixed here.
      const data = await buildCompleteExhibitFromManifestStreaming(
        manifest,
        generatedBrief,
        {
          onComponentComplete: (event) => {
            setComponentStatuses(prev => prev.map(c =>
              c.id === event.instanceId
                ? { ...c, status: 'completed' as const }
                : c
            ));
          },
        },
        studentContext?.learningObservations ?? null,
      );

      setExhibit(data);
      setPhase(GameState.PLAYING);
    } catch (error) {
      console.error(error);
      setPhase(GameState.ERROR);
    }
  }, [studentId]);

  // Switching child, or leaving the page, closes the note too.
  useEffect(() => closePlayNote, []);

  const reset = useCallback(() => {
    closePlayNote();
    setActiveLessonPackage(null);
    setPhase(GameState.IDLE);
    setBrief(null);
    setExhibit(null);
    setMessage('');
    setThoughts([]);
    setComponentStatuses([]);
  }, []);

  return {
    phase,
    brief,
    exhibit,
    progress: { message, thoughts, componentStatuses },
    generate,
    reset,
  };
}
