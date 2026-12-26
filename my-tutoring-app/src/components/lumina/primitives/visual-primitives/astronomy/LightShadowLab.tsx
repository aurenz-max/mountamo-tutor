'use client';

/**
 * Light & Shadow Lab: a sun on an arc, an object, and its shadow; every item is one tapped choice and Check Answer.
 *
 * Taught only on the shared tutor/JEV workspace (`withWorkspaceOnly`; its wiring is `lightShadowLab.card.ts` +
 * `lightShadowLab.boss.ts`): `lightShadowWorkspace.ts` holds the choices, the scene, the learner's work in words and the
 * named miss; the activity's own check commits through `progress.commitCheck`, and the runtime owns Try again and Next.
 * The levers are one lever set in `lightShadowLevers.ts`.
 *
 * What each mode hides while it is open, because it is the answer: predict draws no shadow, apply draws no
 * sun and no clock, and no mode prints the "Shadow: <length>, <direction>" readout before a right answer.
 */

import React, { useState, useRef, useEffect, useLayoutEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { usePrimitiveEvaluation, PrimitiveEvaluationResult } from '../../../evaluation';
import type { LightShadowLabMetrics } from '../../../evaluation/types';
import { usePhaseResults, type PhaseConfig, practiceScore } from '../../../hooks/usePhaseResults';
import PhaseSummaryPanel from '../../../components/PhaseSummaryPanel';
import { SoundManager } from '../../../utils/SoundManager';
import { PipDock, PipWorkspace } from '../../../pip/WorkspacePip';
import type { TeachingWorkspace } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import type { TeachingEvaluationResult } from '../../../components/live-activity/runtime/useWorkspaceRunner';
import { withWorkspaceOnly } from '../../../components/live-activity/runtime/withTeachingWorkspace';
import { useWorkspaceProgressFor } from '../../../components/live-activity/runtime/useWorkspaceProgress';
import { leverScene } from '../../../components/live-activity/bossLevers';
import {
  describeShadowWork, hidesShadow, hidesSun, markAt, normalizeTime, openingSun, shadowCorrect, shadowHint,
  shadowLengthOf, shadowMiss, shadowOptions, timeMarks, workspaceScene,
} from './lightShadowWorkspace';
import {
  HEIGHT_MODEL, HEIGHT_MODEL_LEVER, PRACTICE_NOTE, SHADOW_LEVERS, SHADOW_ZONES_LEVER, SIDE_MODEL, SIDE_MODEL_LEVER,
} from './lightShadowLevers';
import { lightShadowLabBoss } from './lightShadowLab.boss';
import { LuminaIcon } from '../../../ui';

// =============================================================================
// Data Interface — Single Source of Truth
// =============================================================================

export type ShadowDirection = 'E' | 'W' | 'N';
export type RelativeLength = 'short' | 'medium' | 'long';
export type ChallengeType = 'observe' | 'predict' | 'measure' | 'apply';
export type LabTheme = 'playground' | 'sundial' | 'science_lab';

export interface ShadowObject {
  type: 'stick_figure' | 'tree' | 'flagpole' | 'building';
  height: number; // relative height units (1-5)
  label?: string;
}

export interface SunPosition {
  time: string;       // e.g., "7:00 AM", "12:00 PM"
  altitude: number;   // degrees above horizon (0-90)
  azimuth: number;    // degrees from east (0=east, 90=south, 180=west)
}

export interface ShadowChallenge {
  id: string;
  type: ChallengeType;
  instruction: string;
  sunPosition: SunPosition;
  correctShadow: {
    direction: ShadowDirection;
    relativeLength: RelativeLength;
  };
  /** Generator distractors and hint: no longer drawn. The choices and the hint are built in code
   *  (`shadowOptions`, `shadowHint`), because the key was the only option in its own format and the hint
   *  often stated the shadow. */
  distractor0?: string;
  distractor1?: string;
  distractor2?: string;
  hint?: string;

  // ── Within-mode support scaffolds (config.difficulty) — DISPLAY-ONLY, never
  //    read by the answer checker. Set by the generator per challenge; absent =
  //    no tier applied (legacy default behavior). See generate-light-shadow-lab.ts. ──
  /** Was a live "Shadow: <length>, <direction>" readout while working. It printed the answer's words, so the
   *  readout now shows only after a right answer, whatever this says. */
  showLiveShadowReadout?: boolean;
  /** Show the dashed sun-path arc guide. */
  showSunPath?: boolean;
  /** Show the E/W ground direction labels. */
  showDirectionLabels?: boolean;
  /** An easier practice item (`easy_sun`, `easy_shadow`) carries its own two choices; built in code otherwise. */
  choices?: string[];
  /** Help levers drawn from the start (the support tier's starting position). Not a pull: nothing is recorded. */
  startLevers?: string[];
  /** The lesson's support tier on this item, which the lever set's `support` fact reads (the component fills it from
   *  `LightShadowLabData.supportTier`). */
  supportTier?: 'easy' | 'medium' | 'hard';
}

export interface LightShadowLabData {
  title: string;
  description: string;
  theme: LabTheme;
  gradeLevel: 'K' | '1' | '2' | '3' | '4' | '5';

  objects: ShadowObject[];
  sunPositions: SunPosition[];
  challenges: ShadowChallenge[];

  /** Within-mode support tier ('easy'|'medium'|'hard'): when the model levers come (`SHADOW_LEVERS.support`).
   *  Present only when the manifest emitted difficulty. */
  supportTier?: 'easy' | 'medium' | 'hard';

  // Evaluation props (auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<LightShadowLabMetrics>) => void;
}

interface LightShadowLabProps {
  data: LightShadowLabData;
  className?: string;
  /** Carried onto the runtime mount so the live host keeps its resolved plan metadata. */
  runtimePlanItemId?: string;
  /** The RESOLVED plan mode, kept exactly as mounted rather than rebuilt from the item. */
  runtimeEvalMode?: string;
}

// =============================================================================
// Constants
// =============================================================================

const SVG_WIDTH = 700;
const SVG_HEIGHT = 400;
const GROUND_Y = 320;
const SUN_ARC_CX = SVG_WIDTH / 2;
const SUN_ARC_CY = GROUND_Y;
const SUN_ARC_RX = 300;
const SUN_ARC_RY = 260;
const OBJECT_X = SVG_WIDTH / 2;
/** Every object is drawn this tall, so the shadow's drawn length follows the sun's height alone: it ends 58px out at
 *  60 degrees (the short/medium edge) and 173px out at 30 degrees (the medium/long edge), the same bins as the key. */
const OBJECT_PX = 100;
/** Where the short and long zones begin on the ground (`shadow_zones`), from the object. */
const ZONE_EDGES = [OBJECT_PX / Math.tan(Math.PI / 3), OBJECT_PX / Math.tan(Math.PI / 6)];
/** Observe: a dragged sun within this many degrees of a time mark snaps onto it. */
const SNAP_DEGREES = 12;

const PHASE_TYPE_CONFIG: Record<string, PhaseConfig> = {
  observe:  { label: 'Observe',  icon: '👀', accentColor: 'blue' },
  predict:  { label: 'Predict',  icon: '🔮', accentColor: 'purple' },
  measure:  { label: 'Measure',  icon: '📏', accentColor: 'emerald' },
  apply:    { label: 'Apply',    icon: '🧠', accentColor: 'amber' },
};

// =============================================================================
// Shadow geometry helpers
// =============================================================================

/** Convert sun altitude (0-90°) and azimuth to SVG position on the arc. */
function sunToSvg(altitude: number, azimuth: number): { x: number; y: number } {
  // Position along the arc by azimuth (0 = east/left, 180 = west/right), height by altitude.
  const t = azimuth / 180;
  const xPos = SUN_ARC_CX - SUN_ARC_RX * (1 - 2 * t);
  const yPos = GROUND_Y - (SUN_ARC_RY * (altitude / 90));
  return { x: xPos, y: Math.max(40, yPos) };
}

/** Calculate shadow length and direction from sun position. */
function computeShadow(
  heightPx: number,
  altitude: number,
  azimuth: number,
): { length: number; direction: ShadowDirection; tipX: number } {
  if (altitude >= 85) {
    return { length: 5, direction: 'N', tipX: OBJECT_X };
  }

  const altRad = (altitude * Math.PI) / 180;
  const shadowLen = heightPx / Math.tan(Math.max(altRad, 0.05));
  const clampedLen = Math.min(shadowLen, 280);

  // Shadow points AWAY from sun. Sun in the east (azimuth < 80) → shadow points west (right);
  // sun in the west (azimuth > 100) → shadow points east (left).
  if (azimuth < 80) return { length: clampedLen, direction: 'W', tipX: OBJECT_X + clampedLen };
  if (azimuth > 100) return { length: clampedLen, direction: 'E', tipX: OBJECT_X - clampedLen };
  return { length: clampedLen, direction: 'N', tipX: OBJECT_X };
}

/** Get display icon/color for object types. */
function getObjectVisual(type: ShadowObject['type']): { color: string; width: number } {
  switch (type) {
    case 'stick_figure': return { color: '#F59E0B', width: 14 };
    case 'tree': return { color: '#22C55E', width: 20 };
    case 'flagpole': return { color: '#94A3B8', width: 6 };
    case 'building': return { color: '#8B5CF6', width: 30 };
    default: return { color: '#F59E0B', width: 14 };
  }
}

function getThemeBackground(theme: LabTheme): string {
  switch (theme) {
    case 'playground': return '#1a2744';
    case 'sundial': return '#1e293b';
    case 'science_lab': return '#0f172a';
    default: return '#1a2744';
  }
}

// =============================================================================
// Sun component (draggable along arc)
// =============================================================================

/** The child whose shadow is measured: feet on the ground, head on the neck, arms held out as the old figure had them. */
function Child({ x, ground, neck }: { x: number; ground: number; neck: number }) {
  const at = (t: number) => ground - (ground - neck) * t;
  return (
    <g strokeLinecap="round" fill="none">
      {[-1, 1].map((s) => (
        <g key={s}>
          <path d={`M${x + s * 2.5} ${at(0.45)} L${x + s * 5} ${ground - 1}`} stroke="#2d4a78" strokeWidth={5} />
          <path d={`M${x + s * 5} ${ground} h${s * 4}`} stroke="#cbd5e1" strokeWidth={3} />
          <path d={`M${x + s * 5} ${at(0.88)} L${x + s * 15} ${at(0.66)}`} stroke="#d97b2b" strokeWidth={4.5} />
          <circle cx={x + s * 16} cy={at(0.64)} r={2.4} fill="#c98a5c" />
        </g>
      ))}
      {['#d97b2b', 'url(#roundShade)'].map((fill) => (
        <path key={fill} fill={fill} d={`M${x - 6} ${at(0.95)} Q${x} ${at(1.02)} ${x + 6} ${at(0.95)} L${x + 6} ${at(0.4)} H${x - 6} Z`} />
      ))}
      <circle cx={x} cy={neck - 9} r={10} fill="url(#faceFill)" />
      <path d={`M${x - 10} ${neck - 8} A10 10 0 0 1 ${x + 10} ${neck - 8} Q${x + 5} ${neck - 15} ${x - 3} ${neck - 14} Q${x - 8} ${neck - 13} ${x - 10} ${neck - 8} Z`} fill="#4a2c1a" />
      <circle cx={x - 3.4} cy={neck - 8} r={1.1} fill="#1e1410" /><circle cx={x + 3.4} cy={neck - 8} r={1.1} fill="#1e1410" />
      <path d={`M${x - 3} ${neck - 4} q3 2.4 6 0`} stroke="#5b2a1c" strokeWidth={1.1} />
    </g>
  );
}

function Sun({ x, y, isDragging }: { x: number; y: number; isDragging: boolean }) {
  return (
    <g>
      <circle cx={x} cy={y} r={30} fill="rgba(255, 215, 0, 0.15)" />
      <circle cx={x} cy={y} r={20} fill="rgba(255, 215, 0, 0.3)" />
      <circle
        cx={x}
        cy={y}
        r={14}
        fill="#FFD700"
        stroke="#FFA500"
        strokeWidth={2}
        style={{ cursor: isDragging ? 'grabbing' : 'grab', filter: 'drop-shadow(0 0 6px rgba(255, 215, 0, 0.6))' }}
      />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
        const rad = (angle * Math.PI) / 180;
        return (
          <line
            key={angle}
            x1={x + 16 * Math.cos(rad)}
            y1={y + 16 * Math.sin(rad)}
            x2={x + 22 * Math.cos(rad)}
            y2={y + 22 * Math.sin(rad)}
            stroke="#FFD700"
            strokeWidth={2}
            strokeLinecap="round"
            opacity={0.7}
          />
        );
      })}
    </g>
  );
}

// =============================================================================
// Lever pictures (`lightShadowLevers.ts`): fixed models, no words, never the item
// =============================================================================

/** One small model: a sun at (altitude, azimuth), a block, and its shadow, drawn with the scene's own rule. */
function ModelPanel({ altitude, azimuth }: { altitude: number; azimuth: number }) {
  const W = 120, G = 62, X = 60, H = 26;
  const sx = 10 + (W - 20) * (azimuth / 180), sy = G - 6 - (G - 14) * (altitude / 90);
  const len = Math.min(H / Math.tan(Math.max((altitude * Math.PI) / 180, 0.05)), 52);
  const tip = azimuth < 80 ? X + len : azimuth > 100 ? X - len : X;
  return (
    <svg width={W} height={74} viewBox={`0 0 ${W} 74`} aria-hidden className="rounded-lg bg-slate-800/60">
      <rect x={0} y={G} width={W} height={12} fill="#33694a" />
      {tip === X ? <ellipse cx={X} cy={G + 1} rx={6} ry={2} fill="rgba(0,0,0,0.6)" />
        : <line x1={X} y1={G + 1} x2={tip} y2={G + 1} stroke="rgba(0,0,0,0.6)" strokeWidth={4} strokeLinecap="round" />}
      <rect x={X - 4} y={G - H} width={8} height={H} fill="#94A3B8" rx={1} />
      <circle cx={sx} cy={sy} r={6} fill="#FFD700" />
    </svg>
  );
}

const SideModel = () => (
  <div data-lever="side-model" className="flex justify-center gap-2">
    {SIDE_MODEL.map((az) => <ModelPanel key={az} altitude={az === 90 ? 80 : 40} azimuth={az} />)}
  </div>
);

const HeightModel = () => (
  <div data-lever="height-model" className="flex justify-center gap-2">
    {HEIGHT_MODEL.map((alt) => <ModelPanel key={alt} altitude={alt} azimuth={20} />)}
  </div>
);

// =============================================================================
// Main Component
// =============================================================================

const useShadowProgress = useWorkspaceProgressFor('light-shadow-lab');

const LightShadowLabSurface = ({ data, className = '', runtimePlanItemId }: LightShadowLabProps) => {
  const workspace = useRef<TeachingWorkspace | null>(null);
  const {
    title,
    description,
    theme,
    objects,
    sunPositions = [],
    challenges,
    supportTier,
    instanceId,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
  } = data;

  const resolvedInstanceId = instanceId || 'light-shadow-lab-default';

  // ── Evaluation hook ──────────────────────────────────────────────
  const evaluation = usePrimitiveEvaluation<LightShadowLabMetrics>({
    primitiveType: 'light-shadow-lab',
    instanceId: resolvedInstanceId,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
  });

  // ── Challenge progress ───────────────────────────────────────────
  // The runtime moves the index; a fresh item and Try again clear the work (bound below).
  const openItem = useRef<(index: number, retry: boolean) => void>(() => {});
  const finish = useRef<(result: TeachingEvaluationResult) => void>(() => {});
  const progress = useShadowProgress({
    challenges,
    getChallengeId: (ch) => ch.id,
    instanceId: resolvedInstanceId, objectiveId, planItemId: runtimePlanItemId,
    workspace, assignment: lightShadowLabBoss.assignment,
    onItemOpened: (index, retry) => openItem.current(index, retry),
    onFinished: (result) => finish.current(result),
  });
  const {
    currentIndex: currentChallengeIndex,
    results: challengeResults,
    isComplete: allChallengesComplete,
  } = progress;
  /** A checked answer stays closed until Try again or Next challenge on the shell. */
  const workspaceClosed = useRef(false);
  workspaceClosed.current = progress.canAttempt === false;
  const learnerBlocked = () => workspaceClosed.current;

  const phaseResults = usePhaseResults({
    challenges,
    results: challengeResults,
    isComplete: allChallengesComplete,
    getChallengeType: (ch) => ch.type,
    phaseConfig: PHASE_TYPE_CONFIG,
  });

  // ── Sun position and answer state ────────────────────────────────
  const sessionChallenge = challenges[currentChallengeIndex] ?? challenges[0];
  // In-item levers (`lightShadowLevers.ts`), keyed by the session item they were pulled on, and the easier item a
  // simplify lever put on screen in its place.
  const [leverState, setLeverState] = useState<{ item: string; pulled: string[] }>({ item: '', pulled: [] });
  const [practice, setPractice] = useState<ShadowChallenge | null>(null);
  /** What is on screen: the easier item while a simplify lever holds it, else the session item. */
  const currentChallenge = practice ?? sessionChallenge;
  const pulledLevers = leverState.item === sessionChallenge?.id ? leverState.pulled : [];
  /** A runtime pull or the tier's starting position, on the session item only; never drawn on a practice item. */
  const leverOn = (id: string) => !practice && (pulledLevers.includes(id) || !!sessionChallenge?.startLevers?.includes(id));
  const opening = currentChallenge ? openingSun(currentChallenge) : { altitude: 45, azimuth: 90 };
  const [sunAltitude, setSunAltitude] = useState(opening.altitude);
  const [sunAzimuth, setSunAzimuth] = useState(opening.azimuth);
  const [isDragging, setIsDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const [selectedMcAnswer, setSelectedMcAnswer] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{ score: number } | null>(null);

  /** The work blank and the sun back at its opening place: a fresh challenge, or Try again. */
  const clearWork = useCallback((ch: ShadowChallenge | undefined) => {
    if (!ch) return;
    const sun = openingSun(ch);
    setSunAltitude(sun.altitude);
    setSunAzimuth(sun.azimuth);
    setSelectedMcAnswer(null);
    setFeedback(null);
  }, []);
  // A fresh item (or the full item back after a practice item) drops the practice; Try again keeps it.
  openItem.current = (index, retry) => {
    if (retry && practice) { clearWork(practice); return; }
    setPractice(null); clearWork(challenges[index]);
  };

  useEffect(() => {
    if (currentChallenge && !allChallengesComplete) clearWork(currentChallenge);
  }, [currentChallenge?.id, allChallengesComplete]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Derived values ───────────────────────────────────────────────
  const primaryObject = objects[0] ?? { type: 'flagpole' as const, height: 3 };
  const shadow = useMemo(() => computeShadow(OBJECT_PX, sunAltitude, sunAzimuth), [sunAltitude, sunAzimuth]);
  const sunSvg = useMemo(() => sunToSvg(sunAltitude, sunAzimuth), [sunAltitude, sunAzimuth]);
  const currentRelLen = shadowLengthOf(sunAltitude);
  const solved = feedback?.correct === true;

  const showSunPath = currentChallenge?.showSunPath ?? true;
  const showDirectionLabels = currentChallenge?.showDirectionLabels ?? true;
  const marks = useMemo(() => currentChallenge ? timeMarks(currentChallenge, sunPositions) : [], [currentChallenge, sunPositions]);
  const markHere = markAt(marks, { altitude: sunAltitude, azimuth: sunAzimuth });
  const timeLabel = useMemo(() => {
    if (sunAzimuth < 60) return 'Early Morning';
    if (sunAzimuth < 80) return 'Morning';
    if (sunAzimuth < 100) return 'Midday';
    if (sunAzimuth < 140) return 'Afternoon';
    return 'Evening';
  }, [sunAzimuth]);
  /** The clock at the top: observe names the mark the sun sits on; apply hides it until it is answered. */
  const clockText = !currentChallenge || allChallengesComplete ? timeLabel
    : currentChallenge.type === 'observe' ? (markHere?.time ?? timeLabel)
      : hidesSun(currentChallenge) && !solved ? null
        : normalizeTime(currentChallenge.sunPosition.time);
  const drawShadow = allChallengesComplete || !currentChallenge || !hidesShadow(currentChallenge) || solved;
  const drawSun = allChallengesComplete || !currentChallenge || !hidesSun(currentChallenge) || solved;

  // ── Sun dragging (observe only, and freely once the lab is done) ─
  const canDrag = allChallengesComplete || (currentChallenge?.type === 'observe' && !solved);
  const handleSunDrag = useCallback((clientX: number, clientY: number) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const svgX = ((clientX - rect.left) / rect.width) * SVG_WIDTH;
    const svgY = ((clientY - rect.top) / rect.height) * SVG_HEIGHT;
    // Map x to azimuth (left = east 0°, right = west 180°) and y to altitude (ground 0°, top 90°).
    const rawAzimuth = ((svgX - (SUN_ARC_CX - SUN_ARC_RX)) / (2 * SUN_ARC_RX)) * 180;
    const rawAlt = ((GROUND_Y - svgY) / SUN_ARC_RY) * 90;
    setSunAzimuth(Math.max(5, Math.min(175, rawAzimuth)));
    setSunAltitude(Math.max(5, Math.min(85, rawAlt)));
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (!canDrag || learnerBlocked()) return;
    setIsDragging(true);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  }, [canDrag]); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (isDragging) handleSunDrag(e.clientX, e.clientY);
  }, [isDragging, handleSunDrag]);

  const handlePointerUp = useCallback(() => {
    if (!isDragging) return;
    setIsDragging(false);
    SoundManager.snap();
    // Onto the nearest time mark, so the shadow drawn is exactly the one the question asks about.
    const near = marks.map(m => ({ m, d: Math.hypot(m.azimuth - sunAzimuth, m.altitude - sunAltitude) }))
      .sort((a, b) => a.d - b.d)[0];
    if (near && near.d <= SNAP_DEGREES) { setSunAzimuth(near.m.azimuth); setSunAltitude(near.m.altitude); }
  }, [isDragging, marks, sunAzimuth, sunAltitude]);

  // ── Choices (built in code, every one in the key's own form) ─────
  const mcOptions = useMemo(
    () => currentChallenge ? shadowOptions(currentChallenge, sunPositions) : [],
    [currentChallenge, sunPositions],
  );

  const handleChoose = (option: string) => {
    if (feedback?.correct || learnerBlocked()) return;
    SoundManager.select();
    setSelectedMcAnswer(option);
  };

  // ── Answer checking: the activity's own check, committed with its named miss ──
  const handleCheckAnswer = () => {
    if (!currentChallenge || !selectedMcAnswer || feedback?.correct || learnerBlocked()) return;
    const isCorrect = shadowCorrect(currentChallenge, selectedMcAnswer);
    progress.commitCheck(describeShadowWork(selectedMcAnswer), isCorrect,
      isCorrect ? undefined : shadowMiss(currentChallenge, selectedMcAnswer, sunPositions));
    if (isCorrect) {
      SoundManager.playCorrect();
      setFeedback({ correct: true, message: 'Correct! Great observation!' });
      return;
    }
    SoundManager.playIncorrect();
    setFeedback({ correct: false, message: `Not quite. ${shadowHint(currentChallenge)}` });
  };

  // Under a lesson's evaluation provider only: the scored session, whose item scores count corrections and whose
  // evidence carries each wrong check's named miss.
  finish.current = (result) => {
    if (evaluation.hasSubmitted || challenges.length === 0) return;
    const metrics: LightShadowLabMetrics = {
      type: 'light-shadow-lab',
      evalMode: challenges[0].type,
      challengesCompleted: challenges.length,
      challengesCorrect: result.solvedCount,
      totalAttempts: result.attemptsCount,
      accuracy: result.accuracy,
      averageAttemptsPerChallenge: Math.round((result.attemptsCount / challenges.length) * 10) / 10,
    };
    setSubmittedResult({ score: result.accuracy });
    evaluation.submitResult(result.passed, result.accuracy, metrics,
      { studentWork: { challengeCount: challenges.length, instructions: challenges.map((c) => c.instruction) },
        challengeResults: result.outcomes, learningResponses: result.learningResponses,
        teachingAttempts: result.teachingAttempts, assistanceProvenance: result.assistanceProvenance },
      undefined, result.diagnosisEvidence);
  };

  // What the tutor and the observer are shown, republished every render. No demonstration targets and no
  // presentation. The lever set declares the levers and writes the support and onScreen facts (`leverScene`).
  useLayoutEffect(() => {
    if (!currentChallenge || !sessionChallenge || allChallengesComplete) return;
    const scene = workspaceScene(currentChallenge,
      { choice: selectedMcAnswer, sun: { altitude: sunAltitude, azimuth: sunAzimuth }, solved }, sunPositions);
    const leverItem: ShadowChallenge = { ...sessionChallenge, supportTier: sessionChallenge.supportTier ?? supportTier };
    const shown = practice ? [] : [...pulledLevers, ...(sessionChallenge.startLevers ?? [])];
    const levers = practice ? [] : SHADOW_LEVERS.declare(leverItem, null, shown);
    const published = leverScene(scene, {
      support: practice ? '' : SHADOW_LEVERS.support(leverItem, null),
      onScreen: practice ? '' : SHADOW_LEVERS.onScreen(leverItem, null, shown),
    });
    workspace.current = {
      ...published,
      facts: { ...published.facts, ...(practice ? { practice: PRACTICE_NOTE } : {}) },
      levers,
      pullLever: (id) => {
        const lever = levers.find(l => l.id === id);
        if (practice || !lever) return `No lever ${id} on this item.`;
        if (lever.pulled) return `${id} is already on screen.`;
        const pulled = { item: sessionChallenge.id, pulled: [...pulledLevers, id] };
        if (lever.kind === 'simplify') {
          const easier = SHADOW_LEVERS.simpler(sessionChallenge, null, id);
          if (!easier) return 'This item has no easier version; try a help lever.';
          // The practice item and the full item share no work: both start blank.
          setLeverState(pulled); clearWork(easier); setPractice(easier);
          return { practice: lightShadowLabBoss.assignment(easier) };
        }
        setLeverState(pulled);
        return true;
      },
      endPractice: () => { setPractice(null); clearWork(sessionChallenge); },
    };
  });

  // ── Object rendering ─────────────────────────────────────────────
  const objVisual = getObjectVisual(primaryObject.type);
  const objectHeightPx = OBJECT_PX;

  return (
    <Card className={`backdrop-blur-xl bg-slate-900/40 border-white/10 ${className}`}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-slate-100">{title}</CardTitle>
            <CardDescription className="text-slate-400">{description}</CardDescription>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="border-white/20 text-slate-300">
              <LuminaIcon text={theme === 'playground' ? '🏫 Playground' : theme === 'sundial' ? '☀️ Sundial' : '🔬 Science Lab'} />
            </Badge>
            {!allChallengesComplete && (
              <Badge variant="outline" className="border-white/20 text-slate-300">
                {currentChallengeIndex + 1}/{challenges.length}
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Pip comes from the workspace runner (`pip/WorkspacePip.tsx`): the dock above, the scene and choices as its region. */}
        <PipDock />
        <PipWorkspace className="space-y-4">
        {/* ── SVG Scene ────────────────────────────────────────── */}
        <div className="relative rounded-xl overflow-hidden border border-white/10">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="w-full"
            style={{ background: getThemeBackground(theme) }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          >
            <defs>
              <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={drawSun && sunAltitude > 30 ? '#13294f' : '#0b1226'} />
                <stop offset="100%" stopColor={drawSun && sunAltitude > 30 ? '#2c5a94' : '#1b2740'} />
              </linearGradient>
              <linearGradient id="groundGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme === 'playground' ? '#3a7a52' : '#5a6678'} />
                <stop offset="100%" stopColor={theme === 'playground' ? '#12301f' : '#1c2533'} />
              </linearGradient>
              <linearGradient id="roundShade" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#fff" stopOpacity="0.28" /><stop offset="0.35" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#020617" stopOpacity="0.5" />
              </linearGradient>
              <radialGradient id="crownFill" cx="0.38" cy="0.28" r="0.8"><stop offset="0" stopColor="#4fae5f" /><stop offset="1" stopColor="#14532d" /></radialGradient>
              <radialGradient id="faceFill" cx="0.4" cy="0.32" r="0.8"><stop offset="0" stopColor="#e2a878" /><stop offset="1" stopColor="#8a5433" /></radialGradient>
            </defs>

            <rect x={0} y={0} width={SVG_WIDTH} height={GROUND_Y} fill="url(#skyGrad)" />

            {/* Sun arc guide (dashed) — perception scaffold, withdrawn at hard */}
            {showSunPath && (
              <ellipse cx={SUN_ARC_CX} cy={SUN_ARC_CY} rx={SUN_ARC_RX} ry={SUN_ARC_RY}
                fill="none" stroke="rgba(255,255,255,0.08)" strokeDasharray="4 8" />
            )}

            {/* Observe: the times on the sun's path, where the dragged sun snaps */}
            {marks.map((m) => {
              const p = sunToSvg(m.altitude, m.azimuth);
              return (
                <g key={m.time}>
                  <circle cx={p.x} cy={p.y} r={6} fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth={1.5} />
                  <text x={p.x} y={p.y - 12} textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize={12} fontFamily="sans-serif">{m.time}</text>
                </g>
              );
            })}

            <rect x={0} y={GROUND_Y} width={SVG_WIDTH} height={SVG_HEIGHT - GROUND_Y} fill="url(#groundGrad)" />

            {/* Direction labels — perception scaffold, withdrawn at medium+hard */}
            {showDirectionLabels && (
              <>
                <text x={30} y={GROUND_Y + 20} fill="rgba(255,255,255,0.4)" fontSize={13} fontFamily="sans-serif">E (East)</text>
                <text x={SVG_WIDTH - 80} y={GROUND_Y + 20} fill="rgba(255,255,255,0.4)" fontSize={13} fontFamily="sans-serif">W (West)</text>
              </>
            )}

            {/* shadow_zones lever: where a short shadow ends and a long one begins, the same on both sides, no words */}
            {leverOn(SHADOW_ZONES_LEVER) && ZONE_EDGES.flatMap((d) => [-1, 1].map((side) => (
              <line key={`${d}-${side}`} data-lever="zone-mark" x1={OBJECT_X + side * d} x2={OBJECT_X + side * d}
                y1={GROUND_Y - 6} y2={GROUND_Y + 14} stroke="rgba(255,255,255,0.55)" strokeWidth={2} />
            )))}

            {/* Shadow — predict draws none until the prediction is right */}
            {drawShadow && (
              <>
                <line x1={OBJECT_X} y1={GROUND_Y} x2={shadow.tipX} y2={GROUND_Y}
                  stroke="rgba(0,0,0,0.5)" strokeWidth={Math.max(objVisual.width * 0.6, 8)} strokeLinecap="round"
                  opacity={sunAltitude < 5 ? 0.2 : 0.6} />
                <line x1={OBJECT_X} y1={GROUND_Y} x2={shadow.tipX} y2={GROUND_Y}
                  stroke="rgba(0,0,0,0.2)" strokeWidth={Math.max(objVisual.width * 0.9, 14)} strokeLinecap="round"
                  opacity={sunAltitude < 20 ? 0.4 : 0.2} />
              </>
            )}

            {/* Object */}
            {primaryObject.type === 'tree' ? (
              <g>
                {[['#6b4426', 1], ['url(#roundShade)', 2]].map(([fill, k]) => (
                  <path key={k} fill={fill as string} d={`M${OBJECT_X - 7} ${GROUND_Y} Q${OBJECT_X - 3} ${GROUND_Y - 6} ${OBJECT_X - 3} ${GROUND_Y - objectHeightPx} H${OBJECT_X + 3} Q${OBJECT_X + 3} ${GROUND_Y - 6} ${OBJECT_X + 7} ${GROUND_Y} Z`} />
                ))}
                {[[-11, -9, 12], [11, -8, 12], [-6, -22, 13], [7, -23, 12], [0, -14, 14]].map(([dx, dy, r]) => (
                  <circle key={`${dx}${dy}`} cx={OBJECT_X + dx} cy={GROUND_Y - objectHeightPx + dy} r={r} fill="url(#crownFill)" />
                ))}
              </g>
            ) : primaryObject.type === 'stick_figure' ? (
              <g>
                <Child x={OBJECT_X} ground={GROUND_Y} neck={GROUND_Y - objectHeightPx * 0.4 - 3} />
              </g>
            ) : primaryObject.type === 'building' ? (
              <g>
                <rect x={OBJECT_X - 15} y={GROUND_Y - objectHeightPx} width={30} height={objectHeightPx} fill="#7b6a8f" rx={1} />
                {Array.from({ length: Math.max(1, Math.floor((objectHeightPx - 14) / 13)) }, (_, row) => [-10, -2.5, 5].map((dx) => (
                  <rect key={`${row}${dx}`} x={OBJECT_X + dx} y={GROUND_Y - objectHeightPx + 6 + row * 13} width={5} height={7} rx={0.5} fill="#22304a" stroke="#a89abb" strokeWidth={0.6} />
                )))}
                <rect x={OBJECT_X - 15} y={GROUND_Y - objectHeightPx} width={30} height={objectHeightPx} fill="url(#roundShade)" rx={1} />
                <rect x={OBJECT_X - 17} y={GROUND_Y - objectHeightPx} width={34} height={3} rx={1} fill="#a89abb" />
              </g>
            ) : (
              <g>
                <rect x={OBJECT_X - 1.5} y={GROUND_Y - objectHeightPx} width={3} height={objectHeightPx} rx={1} fill="#aab6c6" />
                <rect x={OBJECT_X - 1.5} y={GROUND_Y - objectHeightPx} width={3} height={objectHeightPx} rx={1} fill="url(#roundShade)" />
                {['#c2413f', 'url(#roundShade)'].map((fill) => (
                  <path key={fill} fill={fill} d={`M${OBJECT_X + 1} ${GROUND_Y - objectHeightPx + 1} q5 -3 9 0 t9 0 v11 q-5 3 -9 0 t-9 0 Z`} />
                ))}
              </g>
            )}

            {/* Sun — apply hides it until the time is answered */}
            {drawSun && <Sun x={sunSvg.x} y={sunSvg.y} isDragging={isDragging} />}

            {/* Clock */}
            {clockText && (
              <text x={SVG_WIDTH / 2} y={25} textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize={14} fontFamily="sans-serif">
                {clockText}
              </text>
            )}

            {/* Shadow readout: only after a right answer or once the lab is done, never while working */}
            {drawShadow && (allChallengesComplete || solved) && (
              <text
                x={shadow.tipX > OBJECT_X ? shadow.tipX + 10 : shadow.tipX - 10}
                y={GROUND_Y - 8}
                textAnchor={shadow.tipX > OBJECT_X ? 'start' : 'end'}
                fill="rgba(255,255,255,0.5)"
                fontSize={11}
                fontFamily="sans-serif"
              >
                Shadow: {currentRelLen}, {shadow.direction}
              </text>
            )}
          </svg>

          {currentChallenge?.type === 'observe' && !solved && !allChallengesComplete && (
            <div className="absolute top-2 right-2 bg-black/50 text-slate-300 text-xs px-2 py-1 rounded">
              Drag the sun to explore
            </div>
          )}
        </div>

        {/* Help levers: fixed models beside the scene */}
        {leverOn(SIDE_MODEL_LEVER) && <SideModel />}
        {leverOn(HEIGHT_MODEL_LEVER) && <HeightModel />}

        {/* ── Challenge / Question Area ────────────────────────── */}
        {!allChallengesComplete && currentChallenge && (
          <div className="space-y-3">
            {practice ? <div className="text-center text-xs text-amber-300" data-practice>Practice</div> : null}
            <div className="bg-white/5 border border-white/10 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" className="border-white/20 text-slate-300 text-xs">
                  <LuminaIcon text={PHASE_TYPE_CONFIG[currentChallenge.type]?.icon} /> {PHASE_TYPE_CONFIG[currentChallenge.type]?.label}
                </Badge>
              </div>
              <p className="text-slate-200 text-sm font-medium">{currentChallenge.instruction}</p>
            </div>

            {/* MC options; `option-<i>` is the choice's place on screen, which the journey taps */}
            {!solved && (
              <div className="grid grid-cols-2 gap-2">
                {mcOptions.map((option, i) => (
                  <Button
                    key={option}
                    data-pip-object={`option-${i}`}
                    variant="ghost"
                    className={`bg-white/5 border border-white/20 hover:bg-white/10 text-slate-200 text-sm h-auto py-2 px-3 text-left justify-start ${
                      selectedMcAnswer === option ? 'ring-2 ring-blue-400 bg-blue-500/10' : ''
                    }`}
                    onClick={() => handleChoose(option)}
                  >
                    {option}
                  </Button>
                ))}
              </div>
            )}

            {/* Check: the runtime owns Try again and Next */}
            {!solved && (
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  className="bg-blue-500/20 border border-blue-400/30 hover:bg-blue-500/30 text-blue-200"
                  onClick={handleCheckAnswer}
                  disabled={!selectedMcAnswer}
                >
                  Check Answer
                </Button>
              </div>
            )}

            {feedback && (
              <div className={`rounded-lg p-3 text-sm ${
                feedback.correct
                  ? 'bg-emerald-500/10 border border-emerald-400/20 text-emerald-200'
                  : 'bg-amber-500/10 border border-amber-400/20 text-amber-200'
              }`}>
                {feedback.message}
              </div>
            )}
          </div>
        )}

        </PipWorkspace>

        {/* ── Phase Summary ────────────────────────────────────── */}
        {allChallengesComplete && phaseResults.length > 0 && (
          <PhaseSummaryPanel
            phases={phaseResults}
            overallScore={practiceScore(progress.practiceSummary) ?? (submittedResult?.score ?? 0)}
            durationMs={evaluation.elapsedMs}
            heading="Shadow Lab Complete!"
            celebrationMessage="You explored how light and shadows work!"
            className="mb-6"
          />
        )}
      </CardContent>
    </Card>
  );
};

const LightShadowLab = withWorkspaceOnly<LightShadowLabProps>('light-shadow-lab', LightShadowLabSurface, props => props.data.title);

export default LightShadowLab;
