'use client';
/**
 * Motion for every workspace activity, wired once in the shell (`LiveRuntimeSurface`): the next item slides in, and
 * a right answer gets a short burst (Chris, 2026-12-28: "lively animations, not just a screen flash"). Nothing here
 * delays the item or blocks a tap. The new item is on screen and answerable from its first frame, the burst takes
 * no pointer events, and reduced motion turns both off.
 */
import React, { useEffect, useRef, useState } from 'react';
import { animate, motion, useReducedMotion } from 'framer-motion';

const EASE = [0.22, 0.9, 0.3, 1] as const;
const SPARKS = 10;

/** A ring and sparks from the middle of the activity, over it and never in the way. */
const SolvedBurst: React.FC = () => (
  <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-visible" aria-hidden="true" data-solved-burst>
    <motion.span className="absolute h-40 w-40 rounded-full border-4 border-emerald-300/80"
      initial={{ scale: 0.3, opacity: 0.9 }} animate={{ scale: 2.4, opacity: 0 }} transition={{ duration: 0.8, ease: EASE }} />
    {Array.from({ length: SPARKS }, (_, i) => {
      const a = (i / SPARKS) * Math.PI * 2;
      return <motion.span key={i} className={`absolute h-3 w-3 rounded-full ${i % 2 ? 'bg-emerald-300' : 'bg-cyan-200'}`}
        initial={{ x: 0, y: 0, scale: 1, opacity: 1 }} animate={{ x: Math.cos(a) * 150, y: Math.sin(a) * 110, scale: 0.3, opacity: 0 }}
        transition={{ duration: 0.75, ease: EASE, delay: 0.04 }} />;
    })}
  </div>
);

export const ItemMotion: React.FC<{
  /** The item on screen; a new one slides in. */
  itemId: string | null;
  /** Right answers on this item so far; each new one bursts. */
  solved: number;
  children: React.ReactNode;
}> = ({ itemId, solved, children }) => {
  const still = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const lastItem = useRef(itemId);
  const lastSolved = useRef(solved);
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    const was = lastItem.current;
    lastItem.current = itemId;
    if (still || !ref.current || !was || !itemId || was === itemId) return;
    const run = animate(ref.current, { opacity: [0.55, 1], x: [44, 0] }, { duration: 0.45, ease: EASE });
    return () => run.stop();
  }, [itemId, still]);

  useEffect(() => {
    const more = solved > lastSolved.current;
    lastSolved.current = solved;
    if (more && !still) setBurst(b => b + 1);
  }, [solved, still]);

  useEffect(() => {
    if (!burst) return;
    const t = window.setTimeout(() => setBurst(0), 900);
    return () => window.clearTimeout(t);
  }, [burst]);

  return (
    <div className="relative" data-item-motion={itemId ?? ''}>
      <div ref={ref}>{children}</div>
      {burst > 0 && <SolvedBurst key={burst} />}
    </div>
  );
};
