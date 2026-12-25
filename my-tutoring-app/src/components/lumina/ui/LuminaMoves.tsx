'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { MovingFile, Over } from '../things/moving';

// One picture moves at a time. Every picture that wants to and can be seen waits in line, and the newest one moves.
let line: readonly symbol[] = [];
const watchers = new Set<() => void>();
const watch = (f: () => void) => { watchers.add(f); return () => { watchers.delete(f); }; };
const setLine = (next: readonly symbol[]) => { line = next; watchers.forEach(f => f()); };

const lessMotion = () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null);
const watchLess = (f: () => void) => { const q = lessMotion(); q?.addEventListener?.('change', f); return () => q?.removeEventListener?.('change', f); };
/** Whether the device asks for less motion. */
export const useLessMotion = (): boolean => useSyncExternalStore(watchLess, () => !!lessMotion()?.matches, () => false);

/** Whether this picture's turn to move has come: it wants to, half of it is on the screen, and no newer one is moving. */
function useTurn(wants: boolean, at: React.RefObject<HTMLElement>): boolean {
  const [me] = useState(() => Symbol('picture'));
  useEffect(() => {
    if (!wants) return;
    const leave = () => { if (line.includes(me)) setLine(line.filter(s => s !== me)); };
    const join = () => { if (!line.includes(me)) setLine([...line, me]); };
    if (typeof IntersectionObserver === 'undefined' || !at.current) { join(); return leave; }
    const eye = new IntersectionObserver(seen => (seen[seen.length - 1].isIntersecting ? join() : leave()), { threshold: 0.5 });
    eye.observe(at.current);
    return () => { eye.disconnect(); leave(); };
  }, [wants, me, at]);
  return useSyncExternalStore(watch, () => line[line.length - 1] === me, () => false) && wants;
}

/** Shrinks a picture whose movement needs more space than there is (an excavator reaches far out), so that nothing is cut off. */
export function fitted([x, y, w, h]: Over, room: readonly [number, number]): string | undefined {
  const [left, top, right, bottom] = [Math.min(0, x), Math.min(0, y), Math.max(1, x + w), Math.max(1, y + h)];
  if (left >= -room[0] && right <= 1 + room[0] && top >= -room[1] && bottom <= 1 + room[1]) return undefined;
  const k = Math.min(1, (1 + 2 * room[0]) / (right - left), (1 + 2 * room[1]) / (bottom - top));
  // As near its own place as the space allows.
  const slide = (from: number, to: number, r: number) => { const a = 0.5 + (from - 0.5) * k, b = 0.5 + (to - 0.5) * k; return a < -r ? -r - a : b > 1 + r ? 1 + r - b : 0; };
  return `translate(${(slide(left, right, room[0]) * 100).toFixed(1)}%, ${(slide(top, bottom, room[1]) * 100).toFixed(1)}%) scale(${k.toFixed(3)})`;
}

export interface LuminaMovesProps {
  moving: MovingFile;
  wants: boolean;
  /** Free space round the picture that the movement may use, as shares of its width and height. */
  room?: readonly [number, number];
  /** Someone else keeps whether the child has stopped it. Left out, a tap stops this picture and another starts it again. */
  onTap?: () => void;
  /** Told when the moving form takes over, and when the still one is back. */
  onMoving?: (on: boolean) => void;
  className?: string;
  style?: React.CSSProperties;
  /** The still picture. It fills the box. */
  children: React.ReactNode;
}

/** A still drawing that its moving form takes the place of, in the same spot. The still one shows until the moving one has arrived. */
export const LuminaMoves: React.FC<LuminaMovesProps> = ({ moving, wants, room = [0.15, 0.15], onTap, onMoving, className = '', style, children }) => {
  const at = useRef<HTMLSpanElement>(null), less = useLessMotion();
  const [stopped, setStopped] = useState(false), [ready, setReady] = useState(''), [failed, setFailed] = useState('');
  // The next time it is asked to move, it does.
  useEffect(() => { if (!wants) setStopped(false); }, [wants]);
  const asked = wants && !less && failed !== moving.src, on = useTurn(asked && !stopped, at), alive = on && ready === moving.src;
  const tell = useRef(onMoving);
  tell.current = onMoving;
  useEffect(() => { if (!alive) return; tell.current?.(true); return () => tell.current?.(false); }, [alive]);
  const [x, y, w, h] = moving.over, share = (n: number) => `${n * 100}%`;
  return (
    <span ref={at} data-moving={alive ? 'on' : 'off'} onClick={onTap ?? (asked ? () => setStopped(s => !s) : undefined)} className={`relative inline-block ${className}`} style={style}>
      <span className="absolute inset-0 transition-transform duration-500 motion-reduce:transition-none" style={{ transform: alive ? fitted(moving.over, room) : undefined }}>
        <span className={`absolute inset-0 block ${alive ? 'opacity-0 transition-opacity duration-300' : ''}`}>{children}</span>
        {on && (
          <img src={moving.src} alt="" draggable={false} data-picture="moving" onLoad={() => setReady(moving.src)} onError={() => setFailed(moving.src)}
            className={`pointer-events-none absolute max-w-none select-none transition-opacity duration-300 ${alive ? '' : 'opacity-0'}`}
            style={{ left: share(x), top: share(y), width: share(w), height: share(h) }} />
        )}
      </span>
    </span>
  );
};
