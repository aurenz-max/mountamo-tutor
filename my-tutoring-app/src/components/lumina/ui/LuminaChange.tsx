'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { changeOf } from '../things/changes';
import { SoundManager } from '../utils/SoundManager';
import { LuminaButton } from './LuminaButton';
import { LuminaMoves, useLessMotion } from './LuminaMoves';

/** The most height the picture takes, in rem. */
const TALL = 26;

/**
 * A change that plays once, stays at its end, and plays again at a tap: a seed grows into a flower. The line under it says what is
 * happening. On a device that asks for less motion the end is shown, with all the steps in words. `change` is an id from
 * `changeIn`; anything else shows nothing. Never show it beside a question about the order of the steps. `bare`: only the picture,
 * filling the height of its box, for a film that has its own words.
 */
export const LuminaChange: React.FC<{ change: string; className?: string; bare?: boolean }> = ({ change, className = '', bare = false }) => {
  const it = useMemo(() => changeOf(change), [change]), less = useLessMotion();
  const [film, setFilm] = useState<Blob | null>(null), [src, setSrc] = useState(''), [run, setRun] = useState(1), [live, setLive] = useState(false), [over, setOver] = useState(false), [step, setStep] = useState(0);
  const file = it?.file;
  useEffect(() => {
    if (!file || less) return;
    let gone = false;
    setFilm(null); setOver(false); setRun(1); setStep(0);
    fetch(`/changes/${file}`).then(r => (r.ok ? r.blob() : null)).then(b => { if (b && !gone) setFilm(new Blob([b], { type: 'image/svg+xml' })); }).catch(() => undefined);
    return () => { gone = true; };
  }, [file, less]);
  // A browser plays such a picture once for each address and then keeps its end, so every run gets an address of its own.
  useEffect(() => {
    if (!film) { setSrc(''); return; }
    const url = URL.createObjectURL(film);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [film, run]);
  useEffect(() => {
    if (!live || !it) return;
    setStep(0);
    const waits = it.steps.map(([from], i) => setTimeout(() => setStep(i), from * it.seconds * 1000));
    waits.push(setTimeout(() => setOver(true), it.seconds * 1000 + 200));
    // Stopped halfway (scrolled away, or another picture's turn), it begins again when it comes back.
    return () => { waits.forEach(clearTimeout); setRun(r => r + 1); };
  }, [live, it]);
  if (!it) return null;
  const again = () => { SoundManager.select(); if (over) setOver(false); else setLive(false); };
  const still = <img src={`/changes/${it.still}`} alt={it.says} draggable={false} className="h-full w-full" />;
  const picture = src && !less ? <LuminaMoves key={src} moving={{ src, over: [0, 0, 1, 1] }} wants={!over} onTap={again} onMoving={setLive} className="h-full w-full">{still}</LuminaMoves> : still;
  if (bare) return <div data-change={it.id} className={`h-full max-w-full ${className}`} style={{ aspectRatio: it.ratio }}>{picture}</div>;
  return (
    <figure data-change={it.id} className={`mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-white/10 ${className}`} style={{ background: '#0b1224' }}>
      <div className="mx-auto w-full p-4" style={{ maxWidth: `${Math.round(it.ratio * TALL) + 2}rem` }}>
        <div className={`relative w-full ${src ? 'cursor-pointer' : ''}`} style={{ aspectRatio: it.ratio }}>
          {picture}
        </div>
      </div>
      <figcaption className="flex min-h-[4.5rem] flex-wrap items-center gap-3 border-t border-white/10 px-4 py-3">
        <p className="min-w-0 flex-1 text-base text-slate-200">{less ? it.steps.map(s => s[1]).join(' ') : live ? it.steps[step][1] : it.says}</p>
        {src && !less && <LuminaButton tone="ghost" className="min-h-11 hover:text-slate-100" onClick={again}>Play again</LuminaButton>}
      </figcaption>
    </figure>
  );
};
