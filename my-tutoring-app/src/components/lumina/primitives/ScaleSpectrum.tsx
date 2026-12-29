'use client';
/**
 * Scale spectrum the child places (PRINCIPLES.md principle 1), as the tutor teaches it (the shared workspace;
 * DESIGN_PRINCIPLES.md: the tutor runs the session, the app does the wiring). One item at a time, in an order that does
 * not give the answer away: the child drags it onto the bar or taps the bar where it belongs. The activity judges the
 * placement by distance (`scaleSpectrumScoring.ts`). A close one shows where the item really sits and why; a far one
 * shows only where the child put it and which way to look, and waits for Try again. The tutor decides what Pip says
 * and when to move on: this surface sends no line and never advances by itself.
 */
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ScaleSpectrumData } from '../types';
import { SoundManager } from '../utils/SoundManager';
import { LuminaChip, LuminaFeedbackCard, LuminaPrompt } from '../ui';
import { usePrimitiveEvaluation, type ScaleSpectrumMetrics } from '../evaluation';
import type { TeachingWorkspace } from '../components/live-activity/runtime/useTeachingWorkspace';
import type { TeachingEvaluationResult } from '../components/live-activity/runtime/useWorkspaceRunner';
import { useWorkspaceProgressFor } from '../components/live-activity/runtime/useWorkspaceProgress';
import { withWorkspaceOnly } from '../components/live-activity/runtime/withTeachingWorkspace';
import { PipDock, PipWorkspace } from '../pip/WorkspacePip';
import { scaleSpectrumBoss, spectrumItems } from './scaleSpectrum.boss';
import { BAR_STEP, barSpots, barTarget, describePlacement, judgePlacement, positionFromX, spectrumMiss, summarize, type SpectrumPlacement } from './scaleSpectrumScoring';

const useSpectrumProgress = useWorkspaceProgressFor('scale-spectrum');

/** How far a press must move before it counts as a drag instead of a tap. */
const DRAG_START_PX = 6;
/** How far above or below the bar a drop still lands on it (a child's drop is rarely exact). */
const DROP_SLOP_Y_PX = 56;
const DROP_SLOP_X_PX = 24;

/** Pins a label to a position on the bar without letting the end labels run off the bar. */
const pinAt = (position: number): React.CSSProperties => ({
  left: `${position}%`,
  transform: position <= 5 ? 'translateX(0)' : position >= 95 ? 'translateX(-100%)' : 'translateX(-50%)',
});

interface ScaleSpectrumProps { data: ScaleSpectrumData; runtimePlanItemId?: string; runtimeEvalMode?: string; className?: string; instanceId?: string }

const SpectrumSurface: React.FC<ScaleSpectrumProps> = ({ data, runtimePlanItemId, className = '', instanceId: propId }) => {
  const workspace = useRef<TeachingWorkspace | null>(null);
  const items = useMemo(() => spectrumItems(data), [data]);
  const instanceId = useMemo(() => data.instanceId || propId || `scale-spectrum-${Date.now()}`, [data.instanceId, propId]);
  const [placed, setPlaced] = useState<SpectrumPlacement | null>(null);
  const [ghost, setGhost] = useState<{ x: number; y: number; overBar: boolean } | null>(null);
  const all = useRef<SpectrumPlacement[]>([]);
  const finish = useRef<(r: TeachingEvaluationResult) => void>(() => {});
  const barRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startX: number; startY: number; moved: boolean } | null>(null);
  const progress = useSpectrumProgress({
    challenges: items, getChallengeId: b => b.id,
    instanceId, objectiveId: data.objectiveId, planItemId: runtimePlanItemId,
    workspace, assignment: scaleSpectrumBoss.assignment,
    onItemOpened: () => setPlaced(null),
    onFinished: r => finish.current(r),
  });
  const { submitResult, hasSubmitted } = usePrimitiveEvaluation<ScaleSpectrumMetrics>({
    primitiveType: 'scale-spectrum', instanceId, skillId: data.skillId, subskillId: data.subskillId,
    objectiveId: data.objectiveId, exhibitId: data.exhibitId, onSubmit: data.onEvaluationSubmit,
  });
  const boss = items[progress.currentIndex] ?? null;
  const item = boss?.item ?? null;
  const open = !!item && progress.canAttempt !== false && placed === null;
  const ends = { leftLabel: data.spectrum.leftLabel, rightLabel: data.spectrum.rightLabel };

  const place = (position: number) => {
    if (!open || !item || !boss) return;
    const p = judgePlacement(item, position);
    setPlaced(p);
    all.current.push(p);
    if (p.within) SoundManager.playCorrect(); else SoundManager.playIncorrect();
    progress.commitCheck(describePlacement(p, ends), p.within, spectrumMiss(p));
  };

  finish.current = result => {
    if (hasSubmitted || progress.recordsEvaluation === false) return;
    // The record keeps each item's first placement: that is the judgment; later ones followed a hint.
    const firsts = items.map(b => all.current.find(p => p.itemId === b.item.id)).filter((p): p is SpectrumPlacement => !!p);
    const s = summarize(firsts, items.length);
    submitResult(result.passed, result.accuracy, {
      type: 'scale-spectrum', totalItems: s.totalItems, withinTolerance: s.withinTolerance, meanDistance: s.meanDistance, placements: all.current,
    }, { challengeResults: result.outcomes, learningResponses: result.learningResponses,
      teachingAttempts: result.teachingAttempts, assistanceProvenance: result.assistanceProvenance },
    undefined, result.diagnosisEvidence);
  };

  useLayoutEffect(() => {
    if (!boss || !item) return;
    workspace.current = {
      objects: [],
      facts: {
        kind: 'place on a spectrum',
        onScreen: `a bar from ${ends.leftLabel} to ${ends.rightLabel}`
          + (data.spectrum.anchors?.length ? `, marked ${data.spectrum.anchors.map(a => a.label).join(', ')}` : '') + `, and ${item.title} to place`,
        item: `${item.title}: ${item.description}`,
        constraints: 'answered by dragging the item onto the bar or tapping the bar; close enough is right',
        learnerWork: describePlacement(placed, ends),
      },
    };
  });

  const isOverBar = (x: number, y: number) => {
    const r = barRef.current?.getBoundingClientRect();
    return !!r && r.width > 0 && x >= r.left - DROP_SLOP_X_PX && x <= r.right + DROP_SLOP_X_PX && y >= r.top - DROP_SLOP_Y_PX && y <= r.bottom + DROP_SLOP_Y_PX;
  };
  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!open) return;
    drag.current = { startX: e.clientX, startY: e.clientY, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < DRAG_START_PX) return;
    d.moved = true;
    setGhost({ x: e.clientX, y: e.clientY, overBar: isOverBar(e.clientX, e.clientY) });
  };
  const onPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current, r = barRef.current?.getBoundingClientRect();
    drag.current = null;
    setGhost(null);
    if (d?.moved && r && isOverBar(e.clientX, e.clientY)) place(positionFromX(e.clientX, r));
  };

  if (!boss || !item) return null;
  const right = placed?.within === true;
  const lit = open;

  return (
    <div className={`mx-auto w-full max-w-4xl ${className}`} data-spectrum-surface={boss.id}>
      <div className="mb-4 text-center">
        <h2 className="mb-1 font-serif text-3xl font-bold text-slate-100">{data.title}</h2>
        {data.description && <p className="text-slate-400">{data.description}</p>}
      </div>
      <div className="mb-4 flex justify-center gap-2" aria-hidden="true">
        {items.map((b, i) => <span key={b.id} className={`h-1.5 w-8 rounded-full ${i < progress.currentIndex ? 'bg-emerald-400' : i === progress.currentIndex ? 'bg-sky-300' : 'bg-slate-700'}`} />)}
      </div>
      <PipDock />
      <PipWorkspace className="w-full">
        {/* The item to place: drag it onto the bar, or tap the bar where it belongs. */}
        <div className="mb-6 flex justify-center">
          <LuminaChip state={open ? 'selected' : 'idle'} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
            onPointerCancel={() => { drag.current = null; setGhost(null); }}
            className={`max-w-sm cursor-grab select-none flex-col items-start py-3 text-left active:cursor-grabbing ${ghost ? 'opacity-40' : ''}`} style={{ touchAction: 'none' }}>
            <span className="flex items-center gap-2 text-base font-semibold text-slate-100">
              {item.title}{item.metadata && <span className="text-xs font-normal text-slate-400">{item.metadata}</span>}
            </span>
            <span className="text-xs font-normal leading-snug text-slate-400">{item.description}</span>
          </LuminaChip>
        </div>
        {open && <LuminaPrompt className="mb-4" center>Where does <strong>{item.title}</strong> go? Drag it onto the bar, or tap the bar.</LuminaPrompt>}

        {/* The bar: tapped at a spot every 5 points (`BAR_STEP`); the anchors are reference points only. */}
        <div className="px-6">
          <div className="mb-2 flex justify-between text-sm font-semibold text-slate-200"><span>{ends.leftLabel}</span><span>{ends.rightLabel}</span></div>
          <div ref={barRef} data-testid="spectrum-bar" aria-label="The spectrum"
            className={`relative h-14 rounded-full border-2 transition-all ${lit ? 'border-sky-300 shadow-[0_0_24px_rgba(125,211,252,0.35)]' : 'border-white/15'}`}
            style={{ background: `linear-gradient(to right, ${data.spectrum.leftColor}, ${data.spectrum.rightColor})` }}>
            {data.spectrum.anchors?.map(a => <div key={a.position} className="pointer-events-none absolute bottom-0 top-0 w-0.5 bg-white/40" style={{ left: `${a.position}%` }} />)}
            {barSpots().map(p => (
              <button key={p} type="button" data-pip-object={barTarget(p)} aria-label={`Place it at ${p} of 100`} disabled={!open}
                onClick={() => place(p)} className="absolute bottom-0 top-0 cursor-crosshair rounded-full opacity-0 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-sky-300"
                style={{ left: `${p - BAR_STEP / 2}%`, width: `${BAR_STEP}%` }} />
            ))}
            {placed && (
              <div className="pointer-events-none absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white" style={{ left: `${placed.placed}%` }} data-testid="mark-placed" />
            )}
            {right && placed && (
              <div className="pointer-events-none absolute -bottom-1 -top-1 w-1.5 -translate-x-1/2 rounded-full bg-slate-950 ring-2 ring-white" style={{ left: `${placed.truePosition}%` }} data-testid="mark-true" />
            )}
          </div>
          <div className="relative mt-2 h-14">
            {data.spectrum.anchors?.map(a => (
              <div key={a.position} className="absolute top-0 w-max max-w-[8rem] text-center" style={pinAt(a.position)}>
                <div className="text-xs font-semibold leading-tight text-slate-300">{a.label}</div>
                <div className="text-[11px] leading-tight text-slate-500">{a.example}</div>
              </div>
            ))}
          </div>
        </div>

        {placed && (
          <LuminaFeedbackCard className="mt-2" status={right ? 'correct' : 'insight'} data-testid="explanation"
            label={right ? `${item.title}: close` : `${item.title} sits further ${placed.truePosition > placed.placed ? 'right' : 'left'}`}>
            {right ? item.explanation : 'Think about it once more, then try again.'}
          </LuminaFeedbackCard>
        )}
      </PipWorkspace>
      {ghost && (
        <div className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-lg border border-sky-300 bg-slate-900/90 px-4 py-2 text-sm font-semibold text-slate-100 shadow-xl" style={{ left: ghost.x, top: ghost.y }}>
          {item.title}
        </div>
      )}
    </div>
  );
};

/** Taught only on the shared tutor/JEV workspace (its boss: `scaleSpectrum.boss.ts`). */
const ScaleSpectrum = withWorkspaceOnly<ScaleSpectrumProps>('scale-spectrum', SpectrumSurface, props => props.data.title);
export default ScaleSpectrum;
