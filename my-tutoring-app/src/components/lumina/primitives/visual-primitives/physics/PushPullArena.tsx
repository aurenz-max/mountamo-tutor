'use client';

/**
 * PushPullArena — forces in a sim arena, every answer spoken. Wired to the live tutor by its boss
 * (`pushPullArena.card.ts` + `pushPullArena.boss.ts`, the spoken preset): it runs only on the shared
 * tutor/JEV teaching workspace. The observer judges the spoken answer and the runtime owns
 * progression. An unbound mount shows the shared "needs the tutor" card.
 *
 * WHAT THE CHILD DOES, PER MODE.
 *  - observe: taps Go, watches the preset force move the object, and SAYS
 *    whether that was a push or a pull.
 *  - predict: answers "moves, or stays?" BEFORE anything moves; the sim runs
 *    the push once the answer is credited, so the physics confirms it.
 *  - compare: two objects get the same push; the child says WHICH ONE slides
 *    farther (by name); the sim runs once the answer is credited.
 *  - design: full controls (direction, force slider, Go) — the child
 *    experiments freely, then says whether the goal needs a big or little
 *    push.
 *
 * WHAT CHANGED (the judged-loop DI port, and this primitive's Lumina-kit
 * migration — it was raw shadcn). Deleted: the
 * four MC answer chips (they PRINTED the answer — word-flip's chips in a
 * physics costume), the answer-checking and advancing buttons, the
 * show-the-answer reveal after three attempts, and the labeled Push/Pull
 * toggle outside design mode (a child who taps a button labeled "Push" is
 * reading, not observing, when asked "push or pull?"). All answers are now
 * CODE-COMPUTED from the sim's own physics and judged from the child's
 * speech in-band.
 *
 * ANSWER-LEAK RULE. The arena, the arrow, and the motion are the stimulus.
 * The force word / outcome / object name is the answer: nothing prints it,
 * and instructions are code-owned neutral asks (a generated "Push the
 * ball!" names the answer of an observe item).
 *
 * DOCTRINE HELD: open mic, never push-to-talk; direct manipulation first —
 * Go and the design controls are the experiment surface, never the commit;
 * the tutor is quiet by default; no visible timers; no advance affordance.
 */

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  LuminaCard,
  LuminaCardContent,
  LuminaCardHeader,
  LuminaCardTitle,
  LuminaBadge,
  LuminaButton,
  LuminaChallengeCounter,
  LuminaSlider,
  LuminaBackdrop, LuminaDrawn, loadDrawn, standDrawn,
} from '../../../ui';
import { drawnSet } from '../../../things/things';
import { usePrimitiveEvaluation } from '../../../evaluation';
import type { PushPullArenaMetrics } from '../../../evaluation/types';
import type { TeachingWorkspace } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import { withWorkspaceOnly } from '../../../components/live-activity/runtime/withTeachingWorkspace';
import { useWorkspaceRunner, type TeachingEvaluationResult }
  from '../../../components/live-activity/runtime/useWorkspaceRunner';
import { leverScene } from '../../../components/live-activity/bossLevers';
import { pushPullArenaScene, type ArenaItem } from './pushPullArenaDomain';
import {
  ARENA_LEVERS, FORCE_MODEL, FORCE_MODEL_LEVER, GRIP_BUMPS, HAND_LEVER, SAME_PUSH_MODEL_LEVER, SETUP_LEVER,
  arenaPracticeItem, samePushModel,
} from './pushPullArenaLevers';
import { pushPullArenaBoss, pushPullArenaItems } from './pushPullArena.boss';
import PhaseSummaryPanel, { type PhaseResult } from '../../../components/PhaseSummaryPanel';
import { PipDock, PipWorkspace } from '../../../pip/WorkspacePip';
import { phaseResultsFromSummary, practiceScore } from '../../../hooks/usePhaseResults';
import { SoundManager } from '../../../utils/SoundManager';

// =============================================================================
// Data Interface — Single Source of Truth
// =============================================================================

export type ArenaSurface = 'ice' | 'wood' | 'carpet' | 'grass';
export type PushPullDirection = 'push' | 'pull';
export type PushPullChallengeType = 'observe' | 'predict' | 'compare' | 'design';
export type ArenaTheme = 'playground' | 'toys' | 'sports' | 'animals';

export interface PushPullChallenge {
  id: string;
  type: PushPullChallengeType;
  /** Code-owned neutral ask (the generator overwrites any LLM instruction
   *  that names the answer). */
  instruction: string;
  // Primary object
  objectName: string;
  objectWeight: number; // 1-10
  objectEmoji: string;
  // Second object (compare mode only)
  object2Name?: string;
  object2Weight?: number;
  object2Emoji?: string;
  // Environment
  surface: ArenaSurface;
  // Force settings (preset for observe/predict/compare; starting point for design)
  pushStrength?: number; // 1-10
  pushDirection?: PushPullDirection;
  // Design mode
  goalDescription?: string;
  // ── Within-mode support tier scaffolds (display-only) ──
  showForceArrows?: boolean;
  showMotionReadout?: boolean;
}

export interface PushPullArenaData {
  title: string;
  description: string;
  theme: ArenaTheme;
  challenges: PushPullChallenge[];
  supportTier?: 'easy' | 'medium' | 'hard';

  // Evaluation props (auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: unknown) => void;
}

interface PushPullArenaProps {
  data: PushPullArenaData;
  className?: string;
  runtimePlanItemId?: string;
  /** The RESOLVED plan mode, kept exactly as mounted. */
  runtimeEvalMode?: string;
}

// =============================================================================
// Constants
// =============================================================================

const CANVAS_W = 700;
const CANVAS_H = 300;
const GROUND_Y = CANVAS_H - 60;
/** Canvas pixels per scene unit. The scene is stretched to its box, which on a wide window is about 1.6 times its own size, so it is painted that much finer. */
const pixelsPerUnit = () => (window.devicePixelRatio || 1) * 1.6;
const OBJECT_Y = GROUND_Y - 5; // objects sit on ground

const FRICTION_COEFFICIENTS: Record<ArenaSurface, number> = {
  ice: 0.03,
  wood: 0.20,
  carpet: 0.50,
  grass: 0.40,
};

/** Each surface as it is: its top and bottom colours, its marks, and the place it is found in. */
const SURFACE_COLORS: Record<ArenaSurface, { ground: [string, string]; mark: string; place: string; label: string }> = {
  ice: { ground: ['#cdeaf8', '#4f8fb3'], mark: 'rgba(255,255,255,0.75)', place: 'snow', label: 'Ice' },
  wood: { ground: ['#b57d48', '#5e3819'], mark: 'rgba(40,20,6,0.55)', place: 'room', label: 'Wood Floor' },
  carpet: { ground: ['#7a3f63', '#3c1b33'], mark: 'rgba(255,214,236,0.28)', place: 'room', label: 'Carpet' },
  grass: { ground: ['#3f8f50', '#133a22'], mark: 'rgba(150,235,140,0.6)', place: 'meadow', label: 'Grass' },
};

/** The marks that tell the surfaces apart: slide streaks on ice, planks, the carpet's pile, blades of grass. */
function markSurface(ctx: CanvasRenderingContext2D, surface: ArenaSurface, w: number, h: number) {
  ctx.strokeStyle = SURFACE_COLORS[surface].mark; ctx.lineWidth = 1.2; ctx.beginPath();
  if (surface === 'ice') for (let i = 0; i < 9; i++) { const x = (i * 97) % w, y = GROUND_Y + 14 + (i * 23) % Math.max(1, h - GROUND_Y - 20); ctx.moveTo(x, y); ctx.lineTo(x + 34, y - 5); }
  if (surface === 'wood') for (let y = GROUND_Y + 14, r = 0; y < h; y += 14, r++) { ctx.moveTo(0, y); ctx.lineTo(w, y); for (let x = (r % 2) * 60 + 40; x < w; x += 120) { ctx.moveTo(x, y - 14); ctx.lineTo(x, y); } }
  if (surface === 'carpet') for (let y = GROUND_Y + 5, r = 0; y < h; y += 7, r++) for (let x = (r % 2) * 4; x < w; x += 8) { ctx.moveTo(x, y); ctx.lineTo(x + 1.5, y - 4); }
  if (surface === 'grass') for (let i = 0; i < w / 5; i++) { const x = i * 5 + (i * 7) % 4, y = GROUND_Y + 2 + ((i * 13) % 5) * 9; ctx.moveTo(x, y); ctx.lineTo(x + (i % 3) - 1, y - 7 - (i % 3) * 2); }
  ctx.stroke();
}

const PHASE_TYPE_CONFIG: Record<string, { label: string; icon: string }> = {
  observe: { label: 'Observe', icon: '👀' },
  predict: { label: 'Predict', icon: '🔮' },
  compare: { label: 'Compare', icon: '⚖️' },
  design:  { label: 'Design',  icon: '🎯' },
};

// Force scaling: pushStrength 1-10 maps to Newtons
const FORCE_SCALE = 8; // 1 pushStrength = 8N

// =============================================================================
// Physics Engine (unchanged — the living simulation is the product)
// =============================================================================

interface PhysicsObject {
  x: number;
  v: number;
  mass: number;
  radius: number;
  emoji: string;
  name: string;
  color: string;
}

interface PhysicsState {
  objects: PhysicsObject[];
  appliedForce: number; // positive = right (push), negative = left (pull)
  surface: ArenaSurface;
  isRunning: boolean;
  forceActive: boolean;
  forceAppliedDuration: number; // frames the force has been active
  trailPoints: Array<{ x: number; y: number; alpha: number }>;
}

function objectRadius(weight: number): number {
  return 16 + weight * 3; // 19px for 1kg, 46px for 10kg
}

function objectColor(weight: number): string {
  // Heavier = darker orange/red
  const r = Math.min(255, 180 + weight * 8);
  const g = Math.max(60, 160 - weight * 10);
  const b = 60;
  return `rgb(${r}, ${g}, ${b})`;
}

function stepPhysics(state: PhysicsState, dt: number): PhysicsState {
  const mu = FRICTION_COEFFICIENTS[state.surface];
  const next = { ...state, objects: state.objects.map(o => ({ ...o })), trailPoints: [...state.trailPoints] };

  for (const obj of next.objects) {
    // Applied force (only while forceActive, apply for 0.5s then release)
    let fApplied = 0;
    if (state.forceActive && state.forceAppliedDuration < 30) {
      fApplied = state.appliedForce;
    }

    // Friction opposes motion (or prevents starting if static friction > applied)
    const fFriction = mu * obj.mass * 9.8;
    let fNet: number;

    if (Math.abs(obj.v) < 0.01 && Math.abs(fApplied) < fFriction) {
      // Static friction holds — object doesn't move
      fNet = 0;
      obj.v = 0;
    } else {
      // Kinetic friction opposes motion direction
      const frictionDir = obj.v !== 0 ? -Math.sign(obj.v) : Math.sign(fApplied);
      fNet = fApplied + frictionDir * fFriction;

      // Prevent friction from reversing direction
      if (fApplied === 0 && Math.sign(fNet) !== Math.sign(obj.v) && obj.v !== 0) {
        fNet = 0;
        obj.v = 0;
      }
    }

    const a = fNet / obj.mass;
    obj.v += a * dt;
    obj.x += obj.v * dt;

    // Clamp to canvas bounds
    const minX = obj.radius + 20;
    const maxX = CANVAS_W - obj.radius - 20;
    if (obj.x < minX) { obj.x = minX; obj.v = Math.abs(obj.v) * 0.3; }
    if (obj.x > maxX) { obj.x = maxX; obj.v = -Math.abs(obj.v) * 0.3; }

    // Trail
    if (Math.abs(obj.v) > 0.5) {
      next.trailPoints.push({ x: obj.x, y: OBJECT_Y - obj.radius / 2, alpha: 0.5 });
    }
  }

  // Fade trail
  next.trailPoints = next.trailPoints
    .map(p => ({ ...p, alpha: p.alpha - 0.01 }))
    .filter(p => p.alpha > 0);

  if (state.forceActive) {
    next.forceAppliedDuration = state.forceAppliedDuration + 1;
    // Auto-release force after 30 frames (0.5s)
    if (next.forceAppliedDuration >= 30) {
      next.forceActive = false;
    }
  }

  // Check if simulation is done (all objects near-stopped and no force)
  const allStopped = next.objects.every(o => Math.abs(o.v) < 0.05);
  if (allStopped && !next.forceActive) {
    next.isRunning = false;
    next.objects.forEach(o => { o.v = 0; });
  }

  return next;
}

// =============================================================================
// Canvas Drawing (unchanged)
// =============================================================================

function drawArena(
  ctx: CanvasRenderingContext2D,
  state: PhysicsState,
  dpr: number,
  showForceArrows: boolean,
  showMotionReadout: boolean = true,
) {
  const w = CANVAS_W;
  const h = CANVAS_H;

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const surfaceStyle = SURFACE_COLORS[state.surface];

  // Ground. The place behind it is painted under the canvas (LuminaBackdrop).
  const soil = ctx.createLinearGradient(0, GROUND_Y, 0, h);
  soil.addColorStop(0, surfaceStyle.ground[0]);
  soil.addColorStop(1, surfaceStyle.ground[1]);
  ctx.fillStyle = soil;
  ctx.fillRect(0, GROUND_Y, w, h - GROUND_Y);
  markSurface(ctx, state.surface, w, h);

  // Ground texture line
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(w, GROUND_Y);
  ctx.stroke();

  // Surface label
  ctx.fillStyle = 'rgba(15,23,42,0.7)';
  ctx.beginPath(); ctx.roundRect(w - 84, h - 24, 80, 19, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(surfaceStyle.label, w - 10, h - 10);

  // Distance markers (motion self-check aid — withdrawn at the hard tier)
  if (showMotionReadout) {
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'center';
    for (let x = 100; x < w; x += 100) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y);
      ctx.lineTo(x, GROUND_Y + 8);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.stroke();
    }
  }

  // Trail
  for (const t of state.trailPoints) {
    ctx.fillStyle = `rgba(255, 200, 100, ${t.alpha})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Objects, all of them drawn or none
  const set = drawnSet(state.objects.map(o => o.emoji));
  for (const obj of state.objects) {
    const r = obj.radius;
    const cx = obj.x;
    const cy = OBJECT_Y - r;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(cx, OBJECT_Y + 2, r * 0.8, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // The thing itself, standing on the ground, as wide as the ball it moves as
    standDrawn(ctx, set, obj.emoji, cx, OBJECT_Y + 1, r * 2.1);

    // Weight label
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(11,18,36,0.85)';
    ctx.lineWidth = 3;
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.strokeText(`${obj.name} (${obj.mass}kg)`, cx, cy + r + 6);
    ctx.fillText(`${obj.name} (${obj.mass}kg)`, cx, cy + r + 6);

    // Force arrow
    if (showForceArrows && state.forceActive && state.appliedForce !== 0) {
      const arrowLen = Math.abs(state.appliedForce) * 2.5;
      const dir = Math.sign(state.appliedForce);
      const startX = cx + dir * (r + 5);
      const endX = startX + dir * arrowLen;
      const arrowY = cy;

      // Arrow shaft
      ctx.strokeStyle = dir > 0 ? '#60A5FA' : '#F97316';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(startX, arrowY);
      ctx.lineTo(endX, arrowY);
      ctx.stroke();

      // Arrowhead
      ctx.fillStyle = dir > 0 ? '#60A5FA' : '#F97316';
      ctx.beginPath();
      ctx.moveTo(endX, arrowY);
      ctx.lineTo(endX - dir * 10, arrowY - 6);
      ctx.lineTo(endX - dir * 10, arrowY + 6);
      ctx.closePath();
      ctx.fill();

      // Force label
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        `${Math.abs(state.appliedForce).toFixed(0)}N ${dir > 0 ? '→' : '←'}`,
        (startX + endX) / 2,
        arrowY - 8,
      );
    }

    // Velocity indicator (motion self-check aid — withdrawn at the hard tier)
    if (showMotionReadout && Math.abs(obj.v) > 1) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        `${Math.abs(obj.v).toFixed(1)} m/s ${obj.v > 0 ? '→' : '←'}`,
        cx,
        cy - r - 6,
      );
    }
  }

  ctx.restore();
}

// =============================================================================
// Main Component
// =============================================================================

function PushPullArenaSurface({ data, className = '', runtimePlanItemId }: PushPullArenaProps) {
  const {
    title,
    description,
    challenges,
    instanceId,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
  } = data;

  const resolvedInstanceId = instanceId || 'push-pull-arena-default';
  const workspace = useRef<TeachingWorkspace | null>(null);

  const { submitResult, hasSubmitted, submittedResult, elapsedMs } =
    usePrimitiveEvaluation<PushPullArenaMetrics>({
      primitiveType: 'push-pull-arena',
      instanceId: resolvedInstanceId,
      skillId,
      subskillId,
      objectiveId,
      exhibitId,
    });

  // ── The pack ─────────────────────────────────────────────────────
  // ONE builder, shared with the headless DI harness — and it now GATES: a
  // challenge whose answer is not decisive (a predict sitting on the friction
  // boundary, a compare whose two objects weigh the same, a design inside
  // `designPushSize`'s murky band) is dropped rather than asked.
  const items = useMemo<ArenaItem[]>(() => pushPullArenaItems(data), [data]);

  /**
   * Items can now DROP, so nothing may bind a challenge by position again:
   * `challenges[runner.currentIndex]` counts challenges while the runner's index
   * counts items, and one dropped item slides the arena one object out of step
   * with the ask for the rest of the run. Bind by id.
   */
  const challengeById = useMemo(() => {
    const map = new Map<string, PushPullChallenge>();
    for (const ch of challenges) map.set(ch.id, ch);
    return map;
  }, [challenges]);

  const finish = (summary: TeachingEvaluationResult) => {
    const metrics: PushPullArenaMetrics = {
      type: 'push-pull-arena',
      // The mode actually ASKED — a dropped first challenge would otherwise
      // stamp the evaluation with a mode this run never ran.
      evalMode: items[0]?.kind,
      challengesCompleted: summary.outcomes.length,
      challengesCorrect: summary.solvedCount,
      totalAttempts: summary.attemptsCount,
      accuracy: summary.accuracy,
      averageAttemptsPerChallenge:
        summary.attemptsCount / Math.max(summary.outcomes.length, 1),
    };
    submitResult(summary.accuracy >= 70, summary.accuracy, metrics, { learningResponses: summary.learningResponses,
      ...(summary.teachingAttempts ? { teachingAttempts: summary.teachingAttempts, assistanceProvenance: summary.assistanceProvenance } : {}) },
      undefined, summary.diagnosisEvidence);
  };

  // ── Canvas & physics state ───────────────────────────────────────
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const physicsRef = useRef<PhysicsState>({
    objects: [],
    appliedForce: 0,
    surface: 'wood',
    isRunning: false,
    forceActive: false,
    forceAppliedDuration: 0,
    trailPoints: [],
  });
  const animFrameRef = useRef<number>(0);
  const [simRunning, setSimRunning] = useState(false);
  const [forceStrength, setForceStrength] = useState(5);
  const [forceDirection, setForceDirection] = useState<PushPullDirection>('push');
  /** The reveal ran for this item (predict/compare run the push once credited). */
  const revealRanRef = useRef(false);
  /** observe: the learner pressed Go and watched the preset force. */
  const [observed, setObserved] = useState(false);
  // In-item levers (`pushPullArenaLevers.ts`), keyed by the session item they were pulled on, and the easier
  // practice item a simplify lever put in the arena in its place.
  const [leverState, setLeverState] = useState<{ item: string; pulled: string[] }>({ item: '', pulled: [] });
  const [practice, setPractice] = useState<{ challenge: PushPullChallenge; item: ArenaItem } | null>(null);

  const initPhysics = useCallback((challenge: PushPullChallenge) => {
    const objs: PhysicsObject[] = [];
    const isCompare = challenge.type === 'compare';

    objs.push({
      x: isCompare ? CANVAS_W * 0.3 : CANVAS_W * 0.35,
      v: 0,
      mass: challenge.objectWeight,
      radius: objectRadius(challenge.objectWeight),
      emoji: challenge.objectEmoji,
      name: challenge.objectName,
      color: objectColor(challenge.objectWeight),
    });

    if (isCompare && challenge.object2Name && challenge.object2Weight && challenge.object2Emoji) {
      objs.push({
        x: CANVAS_W * 0.7,
        v: 0,
        mass: challenge.object2Weight,
        radius: objectRadius(challenge.object2Weight),
        emoji: challenge.object2Emoji,
        name: challenge.object2Name,
        color: objectColor(challenge.object2Weight),
      });
    }

    physicsRef.current = {
      objects: objs,
      appliedForce: 0,
      surface: challenge.surface,
      isRunning: false,
      forceActive: false,
      forceAppliedDuration: 0,
      trailPoints: [],
    };
  }, []);

  /** Put a challenge in the arena, nothing run yet: a new item, a practice item, or the full item back after one. */
  const resetArena = (challenge: PushPullChallenge | undefined) => {
    if (!challenge) return;
    revealRanRef.current = false;
    setObserved(false);
    initPhysics(challenge);
    setForceStrength(challenge.pushStrength ?? 5);
    setForceDirection(challenge.pushDirection ?? 'push');
    setSimRunning(false);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      drawArena(ctx, physicsRef.current, pixelsPerUnit(),
        challenge.showForceArrows ?? true, challenge.showMotionReadout ?? true);
    }
  };

  // ── The runner ───────────────────────────────────────────────────
  const runner = useWorkspaceRunner<ArenaItem>({
    primitiveId: 'push-pull-arena',
    assignment: pushPullArenaBoss.assignment,
    items,
    workspace,
    objectiveId,
    planItemId: runtimePlanItemId,
    // The SESSION's mode, from the mount: a mount's identity must not change while the workspace owns it.
    instanceId: resolvedInstanceId,
    onFinished: finish,
    onItemOpened: (item) => resetArena(challengeById.get(item.id)),
    // Try again keeps the arena as it is: nothing moved before the answer, and observe's run stays seen.
    onCorrectionRetry: () => {},
    // The full item back after its practice item: the practice objects leave the arena.
    onPracticeClosed: (item) => resetArena(challengeById.get(item.id)),
    onAffirmed: (item) => {
      // predict/compare: the sim is the reveal, run once the answer is credited, so a
      // Try again never sees the physics before answering again.
      if ((item.kind === 'predict' || item.kind === 'compare') && !revealRanRef.current) {
        revealRanRef.current = true;
        runPresetForceRef.current();
      }
    },
  });
  const showSummary = hasSubmitted || !!runner.practiceSummary;

  const sessionItem = runner.currentItem;
  const sessionChallenge = sessionItem ? challengeById.get(sessionItem.id) ?? null : null;
  /** What is in the arena: the practice item while a simplify lever holds it, else the session item. */
  const currentChallenge = practice?.challenge ?? sessionChallenge;
  const currentArenaItem = practice?.item ?? sessionItem;
  const currentKind = currentArenaItem?.kind;
  const pulledLevers = practice || leverState.item !== sessionItem?.id ? [] : leverState.pulled;
  const showHand = pulledLevers.includes(HAND_LEVER);
  const showForceModel = pulledLevers.includes(FORCE_MODEL_LEVER);
  const showSetup = pulledLevers.includes(SETUP_LEVER);
  const pushModel = pulledLevers.includes(SAME_PUSH_MODEL_LEVER) ? samePushModel(challenges) : null;
  const leverCtx = useMemo(() => ({ challenges }), [challenges]);
  const showForceArrows = currentChallenge?.showForceArrows ?? true;
  const showMotionReadout = currentChallenge?.showMotionReadout ?? true;

  // ── Sim runs — the experiment surface, never the commit ──────────
  const applyForce = useCallback((strength: number, direction: PushPullDirection) => {
    if (!currentChallenge) return;
    SoundManager.tap();
    initPhysics(currentChallenge);
    const dir = direction === 'push' ? 1 : -1;
    physicsRef.current.appliedForce = strength * FORCE_SCALE * dir;
    physicsRef.current.forceActive = true;
    physicsRef.current.forceAppliedDuration = 0;
    physicsRef.current.isRunning = true;
    physicsRef.current.trailPoints = [];
    setSimRunning(true);
  }, [currentChallenge, initPhysics]);

  /** Run the item's PRESET force (observe's Go, predict/compare's reveal). */
  const runPresetForce = useCallback(() => {
    if (!currentChallenge) return;
    if (currentChallenge.type === 'observe') setObserved(true);
    applyForce(currentChallenge.pushStrength ?? 5, currentChallenge.pushDirection ?? 'push');
  }, [applyForce, currentChallenge]);

  // What the tutor and the observer are shown, republished every render. W1 offers no
  // demonstration targets and no presentation; observe is ready once the learner pressed Go.
  useLayoutEffect(() => {
    const item = currentArenaItem;
    if (!item || !sessionItem) return;
    // No lever on an easier item: it is practice, and the full item's levers come back with it.
    const levers = practice ? [] : ARENA_LEVERS.declare(sessionItem, leverCtx, pulledLevers);
    const scene = pushPullArenaScene(item, { goal: currentChallenge?.goalDescription, observed, practice: !!practice });
    workspace.current = {
      ...leverScene(scene, {
        support: practice ? '' : ARENA_LEVERS.support(sessionItem, leverCtx),
        onScreen: practice ? '' : ARENA_LEVERS.onScreen(sessionItem, leverCtx, pulledLevers) }),
      readyForResponse: item.kind !== 'observe' || observed,
      levers,
      // A synchronous commit (the workspace runs it inside flushSync): the arena changes before this returns.
      pullLever: id => {
        const lever = levers.find(l => l.id === id);
        if (!lever) return `No lever ${id} on this item.`;
        if (lever.pulled) return `${id} is already pulled.`;
        if (!sessionChallenge) return 'There is no item in the arena.';
        if (lever.kind === 'simplify') {
          // The lever set offers the practice item; the arena also needs the challenge it is built from.
          const simpler = ARENA_LEVERS.simpler(sessionItem, leverCtx, id) && arenaPracticeItem(sessionChallenge, challenges);
          if (!simpler) return 'There is no easier item here.';
          setLeverState({ item: sessionItem.id, pulled: [...pulledLevers, id] });
          setPractice(simpler);
          resetArena(simpler.challenge);
          return { practice: pushPullArenaBoss.assignment(simpler.item) };
        }
        setLeverState({ item: sessionItem.id, pulled: [...pulledLevers, id] });
        return true;
      },
      endPractice: () => setPractice(null),
    };
  });
  const runPresetForceRef = useRef(runPresetForce);
  const sceneSurface = currentChallenge?.surface;
  // A drawing arrives a moment after the arena is first painted: paint the arena again as it stands.
  const sceneEmoji = [currentChallenge?.objectEmoji, currentChallenge?.object2Emoji].filter(Boolean).join(' ');
  useEffect(() => loadDrawn(drawnSet(sceneEmoji ? sceneEmoji.split(' ') : []), () => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) drawArena(ctx, physicsRef.current, pixelsPerUnit(), showForceArrows, showMotionReadout);
  }), [sceneEmoji, showForceArrows, showMotionReadout]);

  runPresetForceRef.current = runPresetForce;

  // ── Canvas setup & animation loop (unchanged) ────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = pixelsPerUnit();
    canvas.width = CANVAS_W * dpr;
    canvas.height = CANVAS_H * dpr;
    const first = items[0] ? challengeById.get(items[0].id) : undefined;
    if (first) initPhysics(first);
    const ctx = canvas.getContext('2d');
    if (ctx) drawArena(ctx, physicsRef.current, dpr, showForceArrows, showMotionReadout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!simRunning) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = pixelsPerUnit();

    let running = true;
    const loop = () => {
      if (!running) return;
      physicsRef.current = stepPhysics(physicsRef.current, 1 / 60);
      drawArena(ctx, physicsRef.current, dpr, showForceArrows, showMotionReadout);

      if (!physicsRef.current.isRunning) {
        setSimRunning(false);
      } else {
        animFrameRef.current = requestAnimationFrame(loop);
      }
    };
    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [simRunning, showForceArrows, showMotionReadout]);

  // ── Phase summary ────────────────────────────────────────────────
  const phaseResults = useMemo<PhaseResult[]>(() => {
    if (!runner.practiceSummary) return [];
    // Over ITEMS, not challenges: a challenge the build gate dropped was never
    // asked, so a summary row for it would report a 0 against a child who was
    // never shown it.
    return phaseResultsFromSummary(items, runner.practiceSummary, (item) => {
      const config = PHASE_TYPE_CONFIG[item.kind] ?? { label: item.kind, icon: '🧲' };
      return { label: `${config.label} — ${item.objectName}`, icon: config.icon };
    });
  }, [runner.practiceSummary, items]);

  // =============================================================================
  // Render
  // =============================================================================

  // design = the child's own experiment; observe = tap Go to run the preset.
  const showDesignControls = currentKind === 'design';
  const showGoButton = currentKind === 'observe' || currentKind === 'design';
  const stageWord = runner.stage === 'affirmed'
    ? 'yes!'
    : runner.stage === 'asking'
      ? (currentKind === 'observe' ? 'push, or pull?' : 'what do you say?')
      : 'get ready';

  return (
    <LuminaCard className={className}>
      <LuminaCardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <LuminaCardTitle className="text-lg">{title}</LuminaCardTitle>
            <p className="text-slate-400 text-sm">{description}</p>
          </div>
          <LuminaBadge accent="cyan" className="text-xs">Say it out loud</LuminaBadge>
        </div>
      </LuminaCardHeader>

      <LuminaCardContent className="space-y-4">
        {!showSummary && (
          <>
            {items.length > 0 && (
              <div className="mb-2 flex justify-center">
                <LuminaChallengeCounter
                  current={Math.min(runner.currentIndex + 1, items.length)}
                  total={items.length}
                  variant="dots"
                />
              </div>
            )}

            {/* Canvas arena — the stimulus and the experiment */}
            {/* Every answer is spoken: Pip outlines the arena as a whole and watches it, and never runs it. */}
            <PipDock />
            <PipWorkspace>
            <div data-pip-object="stimulus" className="relative rounded-lg overflow-hidden border border-white/10">
              {sceneSurface && <LuminaBackdrop place={SURFACE_COLORS[sceneSurface].place} w={CANVAS_W} h={CANVAS_H} ground={GROUND_Y} style={{ width: '100%', height: '100%' }} />}
              <canvas
                ref={canvasRef}
                className="relative block w-full"
                style={{ aspectRatio: `${CANVAS_W}/${CANVAS_H}` }}
              />
              {/* mark_the_hand: where every force comes from, the same picture on a push and a pull item. */}
              {showHand && (
                <div data-lever="hand" aria-label="a hand" className="absolute left-1 bottom-[22%] text-4xl select-none pointer-events-none">✋</div>
              )}
            </div>
            </PipWorkspace>

            {(showForceModel || showSetup || pushModel) && currentChallenge && (
              <ArenaLeverStrip challenge={currentChallenge} forceModel={showForceModel} setup={showSetup} pushModel={pushModel} />
            )}

            {/* Code-owned neutral instruction */}
            {currentChallenge?.instruction && (
              <div className="rounded-lg bg-white/5 border border-white/10 p-3">
                <p className="text-slate-200 text-sm font-medium">{currentChallenge.instruction}</p>
                {currentKind === 'design' && currentChallenge.goalDescription && (
                  <p className="text-slate-400 text-xs mt-1">Goal: {currentChallenge.goalDescription}</p>
                )}
              </div>
            )}

            {/* Experiment controls. design: full controls (the manipulative).
                observe: one Go that fires the ITEM's preset force — a labeled
                Push/Pull toggle would print the answer. predict/compare: no
                controls; the sim auto-runs when the answer is committed. */}
            {(showDesignControls || showGoButton) && (
              <div className="flex flex-wrap items-center justify-center gap-4">
                {showDesignControls && (
                  <>
                    <div className="flex gap-1">
                      <LuminaButton
                        tone={forceDirection === 'pull' ? 'primary' : 'subtle'}
                        className="text-xs"
                        onClick={() => { SoundManager.select(); setForceDirection('pull'); }}
                      >
                        ← Pull
                      </LuminaButton>
                      <LuminaButton
                        tone={forceDirection === 'push' ? 'primary' : 'subtle'}
                        className="text-xs"
                        onClick={() => { SoundManager.select(); setForceDirection('push'); }}
                      >
                        Push →
                      </LuminaButton>
                    </div>
                    <div className="flex-1 min-w-[160px] flex items-center gap-2">
                      <span className="text-xs text-slate-400">Force:</span>
                      <LuminaSlider
                        value={[forceStrength]}
                        onValueChange={([v]) => setForceStrength(v)}
                        min={1}
                        max={10}
                        step={1}
                        className="flex-1"
                      />
                      <span className="text-xs text-slate-300 w-8 text-right">{forceStrength}</span>
                    </div>
                  </>
                )}
                <LuminaButton
                  tone="primary"
                  className="text-sm"
                  onClick={() => showDesignControls
                    ? applyForce(forceStrength, forceDirection)
                    : runPresetForce()}
                  disabled={simRunning}
                >
                  {simRunning ? 'Moving…' : 'Go!'}
                </LuminaButton>
              </div>
            )}

            <div className="text-center text-xs uppercase tracking-[0.25em] text-cyan-300">{stageWord}</div>

          </>
        )}

        {showSummary && (
          <PhaseSummaryPanel
            phases={phaseResults}
            overallScore={practiceScore(runner.practiceSummary) ?? (submittedResult?.score ?? runner.teachingResult?.accuracy)}
            durationMs={elapsedMs}
            heading="Challenge Complete!"
            celebrationMessage="You explored pushes and pulls out loud!"
          />
        )}
      </LuminaCardContent>
    </LuminaCard>
  );
}

// =============================================================================
// Lever pictures (`pushPullArenaLevers.ts`): what is drawn, never which way it comes out
// =============================================================================

const WeightBlocks: React.FC<{ count: number }> = ({ count }) => (
  <span data-lever="weight-blocks" data-count={count} aria-label={`${count} weight blocks`} className="inline-flex flex-wrap gap-0.5 max-w-[120px]">
    {Array.from({ length: count }, (_, i) => <span key={i} data-block className="inline-block w-2.5 h-2.5 rounded-sm bg-amber-400/80" />)}
  </span>
);

function ArenaLeverStrip({ challenge, forceModel, setup, pushModel }: {
  challenge: PushPullChallenge; forceModel: boolean; setup: boolean;
  pushModel: ReturnType<typeof samePushModel>;
}) {
  return (
    <div className="flex flex-wrap justify-center gap-3">
      {forceModel && (
        <div data-lever="force-model" aria-label="Push and pull model" className="flex gap-3 rounded-lg bg-white/5 border border-white/10 p-2 text-slate-200">
          <div className="flex flex-col items-center"><span className="text-2xl">✋ {FORCE_MODEL.push.emoji} ➡️</span><span className="text-xs">push</span></div>
          <div className="flex flex-col items-center"><span className="text-2xl">✋ ⬅️ {FORCE_MODEL.pull.emoji}</span><span className="text-xs">pull</span></div>
        </div>
      )}
      {setup && (
        <div data-lever="setup" aria-label="The setup" className="flex flex-wrap items-center gap-3 rounded-lg bg-white/5 border border-white/10 p-2">
          <span className="flex items-center gap-1"><span className="text-xl">{challenge.objectEmoji}</span><WeightBlocks count={challenge.objectWeight} /></span>
          {challenge.type === 'compare' && challenge.object2Emoji && (
            <span className="flex items-center gap-1"><span className="text-xl">{challenge.object2Emoji}</span><WeightBlocks count={challenge.object2Weight ?? 0} /></span>
          )}
          {challenge.type !== 'compare' && (
            <span data-lever="grip" data-bumps={GRIP_BUMPS[challenge.surface]} aria-label={`${GRIP_BUMPS[challenge.surface]} bumps`}
              className="flex items-end gap-0.5 h-4 min-w-[48px] border-b-2 border-slate-300">
              {Array.from({ length: GRIP_BUMPS[challenge.surface] }, (_, i) => <span key={i} className="inline-block w-2 h-2 rounded-t-full bg-slate-300" />)}
            </span>
          )}
          {challenge.type === 'predict' && (
            <span data-lever="push-marks" data-count={challenge.pushStrength ?? 5} aria-label={`${challenge.pushStrength ?? 5} push marks`} className="flex items-center gap-0.5 text-sky-300">
              {Array.from({ length: challenge.pushStrength ?? 5 }, (_, i) => <span key={i} className="inline-block w-1 h-3 bg-sky-300" />)}
              <span className="ml-0.5">➤</span>
            </span>
          )}
        </div>
      )}
      {pushModel && (
        <div data-lever="same-push-model" aria-label="Same push model" className="flex flex-col gap-1 rounded-lg bg-white/5 border border-white/10 p-2">
          {[{ thing: pushModel.light, track: 'w-28' }, { thing: pushModel.heavy, track: 'w-6' }].map(({ thing, track }) => (
            <div key={thing.name} className="flex items-center gap-2">
              <span className="text-xl"><LuminaDrawn set={drawnSet([pushModel.light.emoji, pushModel.heavy.emoji])} emoji={thing.emoji} grow={1.3} /></span><WeightBlocks count={thing.weight} />
              <span data-track className={`inline-block h-1 rounded bg-amber-300 ${track}`} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// The teaching workspace is the only path: an unbound mount shows the "needs the tutor" card.
const PushPullArena = withWorkspaceOnly<PushPullArenaProps>('push-pull-arena', PushPullArenaSurface, props => props.data.title);

export default PushPullArena;
