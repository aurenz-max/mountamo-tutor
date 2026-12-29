'use client';

import React, { useCallback, useRef, useState } from 'react';
import { CheckCircle2, Ruler } from 'lucide-react';
import type { DrawnThing } from '../../things/things';
import { LuminaPanel, LuminaPrompt, LuminaReadAloud } from '../../ui';
import { SoundManager } from '../../utils/SoundManager';
import {
  CHILD_METRES, childDrawing, formatMetres, judgeSize, sizeAt, trackOf,
  type SizeJudgement, type TrueSize,
} from './sizeItUpModel';

export interface SizeResult extends SizeJudgement {
  guessMetres: number;
  trueMetres: number;
}

export interface SizeItUpProps {
  /** What is being sized, as the profile names it. */
  name: string;
  size: TrueSize;
  /** The library drawing of it; null shows a plain block of the right shape. */
  drawing: DrawnThing | null;
  preReader: boolean;
  /** Called once, when the child lets go of the handle. */
  onDone: (result: SizeResult) => void;
  /** Sends a silent cue to the tutor (pre-readers hear the question and the result). */
  say?: (message: string) => void;
  /** Spoken with the result for a pre-reader instead of a number ("as tall as a door"). */
  comparison?: string | null;
  /**
   * On the tutor's runtime: false while the child may not answer. There a miss does not show the real size (Try again
   * remounts this act), and the speaker asks the tutor through `onHear` instead of `say`.
   */
  open?: boolean;
  onHear?: () => void;
}

/** The track's tap spots, every 2 points of 100: Pip can point at one, and the harness taps one. A tap goes through to the track. */
export const SIZE_SPOTS = Array.from({ length: 51 }, (_, i) => i * 2);
export const sizeSpotTarget = (n: number) => `size-${n}`;
/** The spot nearest a size. */
export const sizeSpotFor = (metres: number) => Math.round(trackOf(metres) * 50) * 2;

// The scene is a 600 by 300 box, in units, drawn with percentages so it fits any width.
const BOX_W = 600, BOX_H = 300, GROUND = 270, LEFT = 30, GAP = 40, TOP_ROOM = 240, RIGHT_ROOM = 20;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

interface Box { w: number; h: number }
function boxOf(metres: number, dimension: TrueSize['dimension'], aspect: number): Box {
  return dimension === 'height' ? { w: metres * aspect, h: metres } : { w: metres, h: metres / aspect };
}

/**
 * Size it up (PRINCIPLES.md principle 1): the child drags the handle to make the thing as big as they think, beside a
 * child figure. The view zooms out as the thing grows, so the child figure always shows the scale and the track's
 * range says nothing about the answer. On release the real size slides into place and the guess stays as an outline.
 * The handle never locks while the tutor talks; it locks only once the child has let go.
 */
export const SizeItUp: React.FC<SizeItUpProps> = ({ name, size, drawing, preReader, onDone, say, comparison, open = true, onHear }) => {
  const [guess, setGuess] = useState(CHILD_METRES);
  const [result, setResult] = useState<SizeResult | null>(null);
  const [dragging, setDragging] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const child = childDrawing();
  const aspect = drawing ? drawing.w / drawing.h : 1.4;
  const childBox: Box = { w: CHILD_METRES * (child ? child.w / child.h : 0.34), h: CHILD_METRES };
  const word = size.dimension === 'height' ? 'tall' : 'long';

  const commit = useCallback((metres: number) => {
    if (result || !open) return;
    const judged = judgeSize(metres, size.metres);
    const r: SizeResult = { ...judged, guessMetres: metres, trueMetres: size.metres };
    setResult(r);
    if (judged.withinTolerance) SoundManager.playCorrect(); else SoundManager.playIncorrect();
    if (preReader && say) {
      const way = judged.withinTolerance ? 'very close' : judged.ratio > 1 ? 'smaller than they made it' : 'bigger than they made it';
      say(`[SIZE_REVEAL] The child made the ${name} as big as they thought, and now the real size is showing: it is ${way}. `
        + `Say that in one short happy sentence${comparison ? `, then say "${comparison}"` : ''}. Never say a number.`);
    }
    onDone(r);
  }, [result, open, size.metres, preReader, say, name, comparison, onDone]);

  const fromPointer = (clientX: number): number | null => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return null;
    return sizeAt((clientX - rect.left) / rect.width);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (result || !open) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    setDragging(true);
    const m = fromPointer(e.clientX);
    if (m !== null) setGuess(m);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || result) return;
    const m = fromPointer(e.clientX);
    if (m !== null) setGuess(m);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || result) return;
    setDragging(false);
    commit(fromPointer(e.clientX) ?? guess);
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (result) return;
    const step = e.shiftKey ? 0.1 : 0.02;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setGuess(g => sizeAt(trackOf(g) + step)); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setGuess(g => sizeAt(trackOf(g) - step)); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); commit(guess); }
  };

  // The view fits the child figure, the thing as shown, and the kept guess. On the runtime a miss keeps the guess
  // and hides the real size, so Try again is a real try.
  const revealed = !!result && (result.withinTolerance || !onHear);
  const shownBox = boxOf(result ? (revealed ? result.trueMetres : result.guessMetres) : guess, size.dimension, aspect);
  const ghostBox = result && revealed ? boxOf(result.guessMetres, size.dimension, aspect) : null;
  const tallest = Math.max(childBox.h, shownBox.h, ghostBox?.h ?? 0);
  const widest = Math.max(shownBox.w, ghostBox?.w ?? 0);
  // Units per metre: as large as fits, so a 2 cm bug and a 70 m jet both fill the scene beside the child.
  const scale = Math.min(TOP_ROOM / tallest, (BOX_W - LEFT - GAP - RIGHT_ROOM) / (childBox.w + widest));
  const thingLeft = LEFT + childBox.w * scale + GAP;
  const place = (b: Box, left: number): React.CSSProperties => ({
    position: 'absolute', left: pct(left, BOX_W), bottom: pct(BOX_H - GROUND, BOX_H),
    width: pct(b.w * scale, BOX_W), height: pct(b.h * scale, BOX_H),
  });
  const moveSlowly = result ? 'transition-all duration-[1200ms] ease-out' : dragging ? '' : 'transition-all duration-150';
  const picture = (style: React.CSSProperties, extra: string, testId: string) => drawing
    ? <img src={drawing.src} alt="" draggable={false} data-testid={testId} className={`select-none object-fill ${extra}`} style={style} />
    : <div data-testid={testId} className={`rounded-xl bg-amber-300/30 border border-amber-200/40 ${extra}`} style={style} />;

  const verdict = !result ? null
    : result.withinTolerance ? 'That is close!'
    : result.ratio > 1 ? 'It is smaller than you made it.' : 'It is bigger than you made it.';

  return (
    <LuminaPanel className="space-y-4" data-testid="size-it-up">
      <div className="flex items-center gap-2">
        <Ruler className="w-5 h-5 text-amber-300" />
        {!preReader && <span className="font-bold text-amber-200">Size it up</span>}
        {preReader && onHear && (
          <LuminaReadAloud iconOnly size="sm" accent="cyan" aria-label="Hear the question again" onClick={() => { SoundManager.tap(); onHear(); }} />
        )}
        {preReader && say && !onHear && (
          <LuminaReadAloud iconOnly size="sm" accent="cyan" aria-label="Hear the question again"
            onClick={() => { SoundManager.tap(); say(`[SIZE_ASK] Ask the child again, in one short sentence: "How big is the ${name}? Drag to make it as big as you think." Never say how big it really is.`); }} />
        )}
      </div>
      {!preReader && !result && (
        <LuminaPrompt>
          How {word} is the {name}? Drag the handle to make it as {word} as you think. The child beside it is {formatMetres(CHILD_METRES)} tall.
        </LuminaPrompt>
      )}

      {/* The scene: the child figure, the thing, and after the release the kept guess as an outline. */}
      <div className="relative w-full overflow-hidden rounded-xl bg-gradient-to-b from-slate-900/60 to-slate-800/40 border border-white/10" style={{ aspectRatio: `${BOX_W} / ${BOX_H}` }}>
        <div className="absolute left-0 right-0 border-t border-emerald-300/30" style={{ top: pct(GROUND, BOX_H) }} />
        {child
          ? <img src={child.src} alt="" draggable={false} data-testid="size-child" className={`select-none ${moveSlowly}`} style={place(childBox, LEFT)} />
          : <div className={`rounded-full bg-sky-300/40 ${moveSlowly}`} style={place(childBox, LEFT)} />}
        {ghostBox && picture(place(ghostBox, thingLeft), `opacity-30 outline-dashed outline-2 outline-amber-200/70 ${moveSlowly}`, 'size-guess')}
        {picture(place(shownBox, thingLeft), moveSlowly, 'size-thing')}
      </div>

      {/* The handle: drag along the track, let go to answer. Never disabled while the tutor talks. */}
      <div className="px-2">
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label={`How big the ${preReader ? 'animal' : name} is`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(trackOf(guess) * 100)}
          aria-disabled={!!result}
          data-testid="size-track"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => setDragging(false)}
          onKeyDown={onKeyDown}
          className={`relative h-14 rounded-full bg-white/5 border border-white/15 touch-none select-none ${result ? 'opacity-50' : 'cursor-pointer'}`}
        >
          <div className="absolute inset-y-0 left-0 rounded-full bg-amber-400/20" style={{ width: `${trackOf(guess) * 100}%` }} />
          {SIZE_SPOTS.map(n => (
            <span key={n} data-pip-object={sizeSpotTarget(n)} onClick={() => commit(sizeAt(n / 100))} aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-[2%] -translate-x-1/2" style={{ left: `${n}%` }} />
          ))}
          <div
            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-12 w-12 rounded-full bg-amber-300 border-4 border-amber-100 shadow-lg ${dragging ? 'scale-110' : ''}`}
            style={{ left: `${trackOf(result ? result.guessMetres : guess) * 100}%` }}
          />
        </div>
        {!preReader && (
          <div className="flex justify-between text-xs text-slate-400 mt-1"><span>smaller</span><span>bigger</span></div>
        )}
      </div>

      {result && (
        <div role="status" className="text-center space-y-1">
          {preReader
            ? result.withinTolerance && <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-300" aria-label="Close" />
            : <p className={`text-lg font-bold ${result.withinTolerance ? 'text-emerald-300' : 'text-amber-200'}`}>{verdict}</p>}
          {!preReader && revealed && (
            <p className="text-slate-300 text-sm">
              You made it about {formatMetres(result.guessMetres)}. The real {name}: {size.text}
              {size.source === 'measure' ? '' : ` (about ${formatMetres(size.metres)})`}.
            </p>
          )}
        </div>
      )}
    </LuminaPanel>
  );
};

export default SizeItUp;
