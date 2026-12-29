'use client';
/**
 * The beta tutor's board while no activity is on it: something real to look at and tap, never a bare spinner (Chris,
 * 2026-12-28). What it shows is chosen in `service/director/beta/board.ts`. Every tap answers at once on screen; the
 * session decides when Pip speaks.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { WaitingBoard as Board } from '../../service/director/beta/board';
import { drawnSet } from '../../things/things';
import { LuminaDrawn } from '../../ui/LuminaDrawn';
import { SoundManager } from '../../utils/SoundManager';
import { TutorStage } from './TutorStage';

/** Things to count: each tap gives the next number, and the same thing is never counted twice. */
const CountBoard: React.FC<{ board: Extract<Board, { show: 'count' }>; onTap: (number: string) => void }> = ({ board, onTap }) => {
  const [counted, setCounted] = useState<number[]>([]);
  const set = useMemo(() => drawnSet([board.emoji]), [board.emoji]);
  const all = counted.length === board.count;
  // All counted: they can be counted again, so the board is never finished before the activity comes.
  useEffect(() => { if (!all) return; const t = setTimeout(() => setCounted([]), 2500); return () => clearTimeout(t); }, [all]);
  return (
    <div className="flex min-h-[64vh] flex-wrap items-center justify-center gap-8" data-waiting-count={counted.length}>
      {Array.from({ length: board.count }, (_, i) => {
        const at = counted.indexOf(i);
        return (
          <button key={i} type="button" aria-label={at >= 0 ? `${board.one}, number ${at + 1}` : board.one} data-waiting-thing={i}
            onClick={() => { SoundManager.select(); onTap(String((at >= 0 ? at : counted.length) + 1)); if (at < 0) setCounted(c => (c.includes(i) ? c : [...c, i])); }}
            className={`relative flex h-40 w-40 items-center justify-center rounded-3xl border-2 text-[6rem] transition-all ${
              at >= 0 ? 'border-cyan-300/80 bg-cyan-400/15' : 'border-white/10 bg-slate-900/40 hover:border-cyan-300/40'}`}>
            <LuminaDrawn set={set} emoji={board.emoji} lift />
            {at >= 0 && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}
              className="absolute -right-3 -top-3 flex h-14 w-14 items-center justify-center rounded-full bg-cyan-300 text-3xl font-bold text-slate-950">{at + 1}</motion.span>}
          </button>
        );
      })}
    </div>
  );
};

export const WaitingBoard: React.FC<{
  board: Board;
  /** What Pip is telling about now: it lights up. */
  about: string | null;
  /** The child tapped a part or a thing. */
  onTap: (name: string) => void;
  /** The child cannot read yet: a card's sentence is said when it is tapped, not printed. */
  preReader?: boolean;
}> = ({ board, about, onTap, preReader = false }) => {
  const wonderSet = useMemo(() => (board.show === 'wonders' ? drawnSet(board.wonders.map(w => w.emoji)) : board.show === 'letters' ? drawnSet(board.letters.map(l => l.emoji ?? '')) : null), [board]);
  if (board.show === 'parts') {
    return <TutorStage thing={board.thing} done={[]} cards={[]} onCard={() => {}} onPart={name => { if (name) onTap(name); }}
      view={{ show: 'stage', focus: null, glow: about ? [about] : [], roadmap: false, cards: false, activity: null }} />;
  }
  if (board.show === 'letters') {
    const card = 'flex h-64 w-64 items-center justify-center rounded-3xl border-2 transition-colors';
    const tap = (name: string) => () => { SoundManager.select(); onTap(name); };
    return (
      <div className="flex min-h-[64vh] flex-wrap items-center justify-center gap-10">
        {board.letters.map(({ letter, word, emoji }) => {
          const big = letter.toUpperCase();
          return (
            <div key={letter} className="flex items-center gap-4">
              <motion.button type="button" aria-label={`The letter ${big}`} data-waiting-thing={big} whileTap={{ scale: 1.12 }} onClick={tap(big)}
                className={cn(card, about === big ? 'border-cyan-300/80 bg-cyan-400/15' : 'border-white/10 bg-slate-900/40 hover:border-cyan-300/40')}>
                <span className="text-[8.5rem] font-bold leading-none text-slate-50">{big}<span className="ml-2 text-cyan-200">{letter}</span></span>
              </motion.button>
              {word && (
                <motion.button type="button" aria-label={word} data-waiting-thing={word} whileTap={{ scale: 1.12 }} onClick={tap(word)}
                  className={cn(card, 'border-white/10 bg-slate-900/40 text-[8rem] leading-none hover:border-cyan-300/40')}>
                  <LuminaDrawn set={wonderSet} emoji={emoji!} lift />
                </motion.button>
              )}
            </div>
          );
        })}
      </div>
    );
  }
  if (board.show === 'count') return <CountBoard board={board} onTap={onTap} />;
  if (board.show === 'things') {
    return (
      <div className="flex min-h-[64vh] flex-wrap items-center justify-center gap-8">
        {board.things.map(({ name, drawn }) => (
          <motion.button key={drawn.id} type="button" aria-label={name} data-waiting-thing={name} whileTap={{ scale: 1.15 }}
            onClick={() => { SoundManager.select(); onTap(name); }}
            className={`flex h-72 w-72 items-center justify-center rounded-3xl border-2 p-6 transition-colors ${about === name ? 'border-cyan-300/80 bg-cyan-400/15' : 'border-white/10 bg-slate-900/40 hover:border-cyan-300/40'}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={drawn.src} alt={name} data-board-thing={drawn.id} draggable={false} className="max-h-full max-w-full select-none" />
          </motion.button>
        ))}
      </div>
    );
  }
  return (
    <div className="flex min-h-[64vh] flex-wrap items-center justify-center gap-8">
      {board.wonders.map(w => (
        <motion.button key={w.text} type="button" aria-label={w.text} data-waiting-thing={w.text} whileTap={{ scale: 1.08 }}
          onClick={() => { SoundManager.select(); onTap(w.text); }}
          className="flex min-h-72 w-72 flex-col items-center justify-center gap-5 rounded-3xl border-2 border-white/10 bg-slate-900/40 p-6 text-center transition-colors hover:border-cyan-300/40">
          <span className="text-[6rem] leading-none" aria-hidden="true"><LuminaDrawn set={wonderSet} emoji={w.emoji} grow={1.2} /></span>
          {!preReader && <span className="text-base text-slate-300">{w.text}</span>}
        </motion.button>
      ))}
    </div>
  );
};
