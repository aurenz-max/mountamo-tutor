import React, { useCallback, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ScaleSpectrumData, SpectrumItem } from '../types';
import { SoundManager } from '../utils/SoundManager';
import { LuminaButton, LuminaChip, LuminaChipBank, LuminaFeedbackCard, LuminaPanel, LuminaPrompt } from '../ui';
import { usePrimitiveEvaluation, type PrimitiveEvaluationResult, type ScaleSpectrumMetrics } from '../evaluation';
import { judgePlacement, positionFromX, summarize, trayOrder, type SpectrumPlacement } from './scaleSpectrumScoring';

interface ScaleSpectrumProps {
  data: ScaleSpectrumData;
  className?: string;
  instanceId?: string;
}

/** How far a press must move before it counts as a drag instead of a tap. */
const DRAG_START_PX = 6;
/** How far above or below the bar a drop still lands on it (a child's drop is rarely exact). */
const DROP_SLOP_Y_PX = 56;
const DROP_SLOP_X_PX = 24;

const hexToRgb = (hex: string) => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '');
  return m ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) } : { r: 148, g: 163, b: 184 };
};

/** Pins a label to a position on the bar without letting the end labels run off the bar. */
const pinAt = (position: number): React.CSSProperties => ({
  left: `${position}%`,
  transform: position <= 5 ? 'translateX(0)' : position >= 95 ? 'translateX(-100%)' : 'translateX(-50%)',
});

/**
 * Scale spectrum the child places (PRINCIPLES.md principle 1: the child acts). Items wait in a tray in an order that
 * does not give the answer away; the child drags each one onto the bar (or taps it, then taps the bar). Dropping it
 * shows where it really sits, beside where the child put it, and opens its explanation. Judged by distance with the
 * item's own tolerance held to 10-20 points (`scaleSpectrumScoring.ts`). The last placement finishes the activity
 * and submits the record: no Check button (principle 2), and nothing is ever disabled while the tutor talks (3).
 */
export default function ScaleSpectrum({ data, className = '', instanceId }: ScaleSpectrumProps) {
  const items = data.items ?? [];
  const tray = useMemo(() => trayOrder(items), [items]);
  const byId = useMemo(() => new Map(items.map(i => [i.id, i])), [items]);

  const [placements, setPlacements] = useState<SpectrumPlacement[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [ghost, setGhost] = useState<{ id: number; x: number; y: number; overBar: boolean } | null>(null);

  const barRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; startX: number; startY: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const placedIds = useMemo(() => new Set(placements.map(p => p.itemId)), [placements]);
  const waiting = tray.filter(i => !placedIds.has(i.id));
  const done = items.length > 0 && placements.length === items.length;

  const resolvedInstanceId = data.instanceId || instanceId || 'scale-spectrum';
  const { submitResult, hasSubmitted, resetAttempt } = usePrimitiveEvaluation<ScaleSpectrumMetrics>({
    primitiveType: 'scale-spectrum',
    instanceId: resolvedInstanceId,
    skillId: data.skillId,
    subskillId: data.subskillId,
    objectiveId: data.objectiveId,
    exhibitId: data.exhibitId,
    onSubmit: data.onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  const colorAt = (position: number) => {
    const l = hexToRgb(data.spectrum.leftColor);
    const r = hexToRgb(data.spectrum.rightColor);
    const f = position / 100;
    return `rgb(${Math.round(l.r + (r.r - l.r) * f)}, ${Math.round(l.g + (r.g - l.g) * f)}, ${Math.round(l.b + (r.b - l.b) * f)})`;
  };

  const finish = useCallback((all: SpectrumPlacement[]) => {
    if (hasSubmitted) return;
    const s = summarize(all, items.length);
    submitResult(s.success, s.score, {
      type: 'scale-spectrum',
      totalItems: s.totalItems,
      withinTolerance: s.withinTolerance,
      meanDistance: s.meanDistance,
      placements: all,
    }, { placements: all });
  }, [hasSubmitted, items.length, submitResult]);

  const place = (item: SpectrumItem, position: number) => {
    if (placedIds.has(item.id)) return;
    const p = judgePlacement(item, position);
    const all = [...placements, p];
    setPlacements(all);
    setSelectedId(null);
    setOpenId(item.id);
    if (p.within) SoundManager.playCorrect(); else SoundManager.pop();
    if (all.length === items.length) finish(all);
  };

  const barRect = () => barRef.current?.getBoundingClientRect();
  const isOverBar = (x: number, y: number) => {
    const r = barRect();
    return !!r && r.width > 0 && x >= r.left - DROP_SLOP_X_PX && x <= r.right + DROP_SLOP_X_PX
      && y >= r.top - DROP_SLOP_Y_PX && y <= r.bottom + DROP_SLOP_Y_PX;
  };

  // --- Drag (mouse, pen and touch through pointer events) ---
  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>, id: number) => {
    drag.current = { id, startX: e.clientX, startY: e.clientY, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < DRAG_START_PX) return;
    d.moved = true;
    setGhost({ id: d.id, x: e.clientX, y: e.clientY, overBar: isOverBar(e.clientX, e.clientY) });
  };
  const onPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    drag.current = null;
    setGhost(null);
    if (!d?.moved) return;
    suppressClick.current = true; // the click that follows a drag is not a tap
    const item = byId.get(d.id);
    const r = barRect();
    if (item && r && isOverBar(e.clientX, e.clientY)) place(item, positionFromX(e.clientX, r));
  };
  const onPointerCancel = () => { drag.current = null; setGhost(null); };

  // --- Tap the item, then tap the bar ---
  const onChipClick = (id: number) => {
    if (suppressClick.current) { suppressClick.current = false; return; }
    SoundManager.select();
    setSelectedId(cur => (cur === id ? null : id));
  };
  const onBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const item = selectedId !== null ? byId.get(selectedId) : undefined;
    const r = barRect();
    if (!item || !r) return;
    place(item, positionFromX(e.clientX, r));
  };

  const restart = () => {
    setPlacements([]);
    setSelectedId(null);
    setOpenId(null);
    resetAttempt();
  };

  const summary = summarize(placements, items.length);
  const open = placements.find(p => p.itemId === openId);
  const openItem = open ? byId.get(open.itemId) : undefined;
  const selected = selectedId !== null ? byId.get(selectedId) : undefined;
  const ghostItem = ghost ? byId.get(ghost.id) : undefined;
  const barLit = !!selected || !!ghost?.overBar;

  return (
    <div className={`w-full max-w-4xl mx-auto ${className}`}>
      <div className="text-center mb-6">
        <h2 className="text-3xl font-serif font-bold text-slate-100 mb-2">{data.title}</h2>
        {data.description && <p className="text-slate-400">{data.description}</p>}
      </div>

      {!done && (
        <LuminaPrompt className="mb-6" center>
          {selected
            ? <>Now tap the bar where <strong>{selected.title}</strong> belongs.</>
            : 'Drag each one onto the bar where you think it belongs, or tap it and then tap the bar.'}
        </LuminaPrompt>
      )}

      {/* The bar and its anchors. The anchors are reference points only; no item's place shows until it is placed. */}
      <div className="px-6">
        <div className="flex justify-between text-sm font-semibold text-slate-200 mb-2">
          <span>{data.spectrum.leftLabel}</span>
          <span>{data.spectrum.rightLabel}</span>
        </div>
        <div
          ref={barRef}
          data-testid="spectrum-bar"
          role={selected ? 'button' : undefined}
          aria-label={selected ? `Place ${selected.title} here` : 'The spectrum'}
          onClick={onBarClick}
          className={`relative h-14 rounded-full border-2 transition-all ${barLit ? 'border-sky-300 shadow-[0_0_24px_rgba(125,211,252,0.45)] cursor-crosshair' : 'border-white/15'}`}
          style={{ background: `linear-gradient(to right, ${data.spectrum.leftColor}, ${data.spectrum.rightColor})` }}
        >
          {data.spectrum.anchors?.map(a => (
            <div key={a.position} className="absolute top-0 bottom-0 w-0.5 bg-white/40 pointer-events-none" style={{ left: `${a.position}%` }} />
          ))}
          {/* The item just placed (or tapped below): where the child put it (ring) and where it really sits (pin). */}
          {open && (
            <>
              <div
                className="absolute top-1/2 w-6 h-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-transparent pointer-events-none"
                style={{ left: `${open.placed}%` }}
                data-testid="mark-placed"
              />
              <div
                className="absolute -top-1 -bottom-1 w-1.5 -translate-x-1/2 rounded-full bg-slate-950 ring-2 ring-white pointer-events-none"
                style={{ left: `${open.truePosition}%` }}
                data-testid="mark-true"
              />
            </>
          )}
        </div>
        <div className="relative h-14 mt-2">
          {data.spectrum.anchors?.map(a => (
            <div key={a.position} className="absolute top-0 max-w-[8rem] text-center" style={pinAt(a.position)}>
              <div className="text-xs font-semibold text-slate-300 leading-tight">{a.label}</div>
              <div className="text-[11px] text-slate-500 leading-tight">{a.example}</div>
            </div>
          ))}
        </div>
      </div>

      {/* The tray: items still to place. Always tappable, whether or not the tutor is talking. */}
      {waiting.length > 0 && (
        <LuminaChipBank label="Place these" className="mt-4">
          {waiting.map(item => (
            <LuminaChip
              key={item.id}
              data-item={item.id}
              state={selectedId === item.id ? 'selected' : 'idle'}
              aria-pressed={selectedId === item.id}
              onClick={() => onChipClick(item.id)}
              onPointerDown={e => onPointerDown(e, item.id)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerCancel}
              className={`flex-col items-start text-left max-w-xs py-3 cursor-grab active:cursor-grabbing select-none ${ghost?.id === item.id ? 'opacity-40' : ''}`}
              style={{ touchAction: 'none' }}
            >
              <span className="flex items-center gap-2 text-base font-semibold text-slate-100">
                {item.title}
                {item.metadata && <span className="text-xs font-normal text-slate-400">{item.metadata}</span>}
              </span>
              <span className="text-xs font-normal text-slate-400 leading-snug">{item.description}</span>
            </LuminaChip>
          ))}
        </LuminaChipBank>
      )}

      {ghost && ghostItem && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 rounded-lg border border-sky-300 bg-slate-900/90 px-4 py-2 text-sm font-semibold text-slate-100 shadow-xl"
          style={{ left: ghost.x, top: ghost.y }}
        >
          {ghostItem.title}
        </div>
      )}

      {/* What the child placed, in the order they placed it. Tap one to read why it sits where it does. */}
      {placements.length > 0 && (
        <div className="mt-6 flex flex-col gap-2" role="list" aria-label="Placed">
          {placements.map(p => {
            const isOpen = p.itemId === openId;
            return (
              <button
                key={p.itemId}
                type="button"
                role="listitem"
                onClick={() => setOpenId(isOpen ? null : p.itemId)}
                className={`w-full rounded-xl border px-4 py-2 text-left transition-colors ${isOpen ? 'border-sky-400/60 bg-sky-500/10' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'}`}
              >
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-100">{p.title}</span>
                  <span className={p.within ? 'text-emerald-300' : 'text-amber-300'}>{p.within ? 'Close' : 'Further off'}</span>
                </div>
                <div className="relative h-4 mt-1 mx-2">
                  <div className="absolute top-1/2 left-0 right-0 h-0.5 -translate-y-1/2 bg-white/10" />
                  <div
                    className="absolute top-1/2 h-1 -translate-y-1/2 rounded"
                    style={{ left: `${Math.min(p.placed, p.truePosition)}%`, width: `${Math.abs(p.placed - p.truePosition)}%`, backgroundColor: colorAt(p.truePosition), opacity: 0.6 }}
                  />
                  <div className="absolute top-1/2 w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white" style={{ left: `${p.placed}%` }} title="You" />
                  <div className="absolute top-1/2 w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white" style={{ left: `${p.truePosition}%`, backgroundColor: colorAt(p.truePosition) }} title="Where it sits" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {open && openItem && (
        <LuminaFeedbackCard
          className="mt-4"
          status={open.within ? 'correct' : 'insight'}
          label={open.within ? `${openItem.title}: close` : `${openItem.title} sits further ${open.truePosition > open.placed ? 'right' : 'left'}`}
          data-testid="explanation"
        >
          {openItem.explanation}
        </LuminaFeedbackCard>
      )}

      {done && (
        <LuminaPanel className="mt-6 p-6 flex flex-col sm:flex-row items-center justify-between gap-4" role="status">
          <span className="text-slate-200 text-lg">
            <strong className="text-white">{summary.withinTolerance} of {summary.totalItems}</strong> placed close to where they sit.
          </span>
          <LuminaButton tone="ghost" onClick={restart} className="flex items-center gap-2">
            <RotateCcw size={16} /> Place them again
          </LuminaButton>
        </LuminaPanel>
      )}
    </div>
  );
}
