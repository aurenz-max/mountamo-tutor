'use client';
/**
 * The board changes in place (Chris, 2026-12-28: "lively animations, not just a screen flash and new primitive").
 * One component moves the board from one thing to the next for every tutor session: the beta's pieces and the
 * waiting board, the director's activities.
 *
 * - The new layer is on the board, readable and tappable, from its first frame. Only a short slide and fade
 *   play over it, so nothing waits for the animation. The runtime's visibility acknowledgement, and Pip's voice
 *   that follows it, are not held back.
 * - The old layer stays where it was, under the new one, and drifts away. It takes no taps and is hidden from
 *   screen readers.
 * - A thing on both boards (`data-board-thing`, the library id of the main picture) flies from where it was to
 *   where it is now, so the excavator the child just met becomes the excavator in the comparison.
 * - With reduced motion, the board swaps at once and nothing flies.
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';

export interface BoardLayer {
  key: string;
  node: React.ReactNode;
  /** Stays mounted while hidden, so its work survives coming back (an activity). Otherwise it unmounts once gone. */
  keep?: boolean;
}

const EASE = [0.22, 0.9, 0.3, 1] as const;
const LEAVE_MS = 600;
/** How long to look for the same thing on the new board: a picture drawn on first show can take a moment. */
const FIND_MS = 1500;

/** The main picture of a board, by thing. */
export const boardThings = (root: Element | null): Map<string, HTMLElement> => {
  const found = new Map<string, HTMLElement>();
  root?.querySelectorAll<HTMLElement>('[data-board-thing]').forEach(el => {
    const key = el.dataset.boardThing?.trim().toLowerCase();
    const box = el.getBoundingClientRect();
    if (key && box.width > 8 && box.height > 8 && !found.has(key)) found.set(key, el);
  });
  return found;
};

interface Flight { id: number; src: string; from: DOMRect; to: DOMRect | null }

/** The picture in flight, above everything and taking no taps. Lands on `to`, or fades where it was if the new board has no place for it. */
const Flying: React.FC<{ flight: Flight; onDone: () => void }> = ({ flight, onDone }) => {
  const { from, to } = flight;
  const end = to ?? from;
  return createPortal(
    // eslint-disable-next-line @next/next/no-img-element
    <motion.img src={flight.src} alt="" aria-hidden="true" data-board-flight
      className="pointer-events-none fixed z-[60] select-none object-contain drop-shadow-[0_0_24px_rgba(103,232,249,0.45)]"
      style={{ left: 0, top: 0, transformOrigin: '0 0' }}
      initial={{ x: from.left, y: from.top, width: from.width, height: from.height, opacity: 1 }}
      animate={{ x: end.left, y: end.top, width: end.width, height: end.height, opacity: to ? 1 : 0 }}
      transition={{ duration: to ? 0.75 : 0.4, ease: EASE }}
      onAnimationComplete={onDone} />,
    document.body,
  );
};

const show = (els: HTMLElement[]) => els.forEach(el => { el.style.visibility = ''; });

/** Picture source of a board thing: an <img>, or the first <img> inside it. */
const srcOf = (el: HTMLElement): string | null =>
  el instanceof HTMLImageElement ? el.currentSrc || el.src : el.querySelector('img')?.currentSrc || el.querySelector('img')?.src || null;

export const BoardLayers: React.FC<{ current: string | null; layers: BoardLayer[]; className?: string }> = ({ current, layers, className }) => {
  const still = useReducedMotion();
  const refs = useRef(new Map<string, HTMLDivElement>());
  const [flight, setFlight] = useState<Flight | null>(null);
  // The thing's two places, hidden while the picture flies between them (never twice on screen), shown again when it lands.
  const hidden = useRef<HTMLElement[]>([]);
  const wrap = useRef<HTMLDivElement | null>(null);
  // The board that was on before this one, held in the same render the change arrives in, so the old layer never
  // blinks out for a frame before it starts to drift.
  const [shownNow, setShownNow] = useState(current);
  const [leaving, setLeaving] = useState<string | null>(null);
  if (shownNow !== current) {
    setShownNow(current);
    setLeaving(still ? null : shownNow);
  }

  useLayoutEffect(() => {
    if (!leaving) return;
    const from = leaving;
    const done = window.setTimeout(() => setLeaving(l => (l === from ? null : l)), LEAVE_MS);
    // The old board's things, measured where the child saw them.
    const before = boardThings(refs.current.get(from) ?? null);
    const rects = new Map(Array.from(before, ([k, el]) => [k, el.getBoundingClientRect()] as const));
    if (!rects.size || !current) return () => window.clearTimeout(done);
    const started = performance.now();
    let frame = 0;
    const look = () => {
      const now = boardThings(refs.current.get(current) ?? null);
      const key = Array.from(rects.keys()).find(k => now.has(k));
      if (key) {
        const fromEl = before.get(key)!, toEl = now.get(key)!, src = srcOf(fromEl);
        if (src) {
          show(hidden.current);
          hidden.current = [fromEl, toEl];
          hidden.current.forEach(el => { el.style.visibility = 'hidden'; });
          // Where it will stand once the new board has slid into place: its box now, less the slide still under way.
          const layer = refs.current.get(current)!.getBoundingClientRect(), home = wrap.current!.getBoundingClientRect();
          const at = toEl.getBoundingClientRect();
          setFlight({ id: started, src, from: rects.get(key)!, to: new DOMRect(at.left - (layer.left - home.left), at.top - (layer.top - home.top), at.width, at.height) });
        }
        return;
      }
      if (performance.now() - started < FIND_MS) frame = requestAnimationFrame(look);
    };
    frame = requestAnimationFrame(look);
    return () => { window.clearTimeout(done); cancelAnimationFrame(frame); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  // A thing that was hidden for its flight shows again if the board moves on before it lands.
  useEffect(() => () => show(hidden.current), []);
  const landed = () => {
    show(hidden.current);
    hidden.current = [];
    setFlight(null);
  };

  return (
    <div ref={wrap} className={`relative ${className ?? ''}`} data-board-layers={current ?? ''}>
      {layers.map(layer => {
        const on = layer.key === current, going = layer.key === leaving;
        if (!on && !going && !layer.keep) return null;
        return (
          <motion.div key={layer.key} ref={el => { if (el) refs.current.set(layer.key, el); else refs.current.delete(layer.key); }}
            data-board-layer={layer.key} data-board-layer-state={on ? 'on' : going ? 'leaving' : 'off'}
            aria-hidden={on ? undefined : true}
            className={going ? 'pointer-events-none absolute inset-x-0 top-0 z-0' : on ? 'relative z-10' : ''}
            style={{ display: on || going ? 'block' : 'none' }}
            initial={false}
            animate={still ? { opacity: on ? 1 : 0, x: 0, scale: 1 }
              : on ? { opacity: [0.6, 1], x: [48, 0], scale: [0.985, 1] }
                : going ? { opacity: 0, x: -40, scale: 0.96 } : { opacity: 0 }}
            transition={on ? { duration: 0.55, ease: EASE } : { duration: LEAVE_MS / 1000, ease: 'easeInOut' }}>
            {layer.node}
          </motion.div>
        );
      })}
      {flight && <Flying key={flight.id} flight={flight} onDone={landed} />}
    </div>
  );
};
