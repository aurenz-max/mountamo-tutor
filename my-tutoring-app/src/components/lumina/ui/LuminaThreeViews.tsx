'use client';

import React, { useState } from 'react';
import type { PictureView } from '../service/pictures/look';
import { viewedThing } from '../things/views';
import { SoundManager } from '../utils/SoundManager';
import { LuminaButton } from './LuminaButton';
import { PictureNames } from './LuminaLabeledPicture';

const TABS: { value: PictureView; label: string }[] = [
  { value: 'whole', label: 'See it' }, { value: 'parts', label: 'Name the parts' }, { value: 'inside', label: 'Look inside' },
];
/** The most height the picture takes, in rem. */
const TALL = 38;
/** The room round the thing for its names, as a share of the picture. */
const ROOM = { x: 0.13, y: 0.09 };

/**
 * One thing in Lumina's three views. The child goes from the whole machine to its coloured parts to its inside, and the picture
 * fades in place, because all three are the same model seen from the same spot. `thing` is an id from `viewedThingIn`; anything
 * else shows nothing.
 */
export const LuminaThreeViews: React.FC<{ thing: string; className?: string }> = ({ thing, className = '' }) => {
  const [view, setView] = useState<PictureView>('whole');
  const it = viewedThing(thing);
  if (!it) return null;
  const tabs = TABS.filter(t => it.views[t.value]), now = it.views[view];
  const place = (l: { x: number; y: number }) => ({ x: (ROOM.x + (l.x / 100) * (1 - 2 * ROOM.x)) * 100, y: (ROOM.y + (l.y / 100) * (1 - 2 * ROOM.y)) * 100 });
  const ratio = (it.width / (1 - 2 * ROOM.x)) / (it.height / (1 - 2 * ROOM.y));
  return (
    <figure data-three-views={it.id} className={`mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-white/10 ${className}`} style={{ background: 'radial-gradient(110% 100% at 50% 45%,#0e1830,#0b1224 70%)' }}>
      {/* A tall thing (a plant, a raised ladder) is held to a height that fits the screen with the buttons under it. */}
      <div className="relative mx-auto w-full" style={{ aspectRatio: ratio, maxWidth: `${Math.round(ratio * TALL)}rem` }}>
        {tabs.map(({ value }) => (
          <img key={value} src={`/views/${it.views[value]!.file}`} alt={value === view ? it.views[value]!.says : ''} aria-hidden={value !== view} draggable={false}
            className="absolute transition-opacity duration-700 ease-in-out motion-reduce:transition-none"
            style={{ left: `${ROOM.x * 100}%`, top: `${ROOM.y * 100}%`, width: `${(1 - 2 * ROOM.x) * 100}%`, height: `${(1 - 2 * ROOM.y) * 100}%`, opacity: value === view ? 1 : 0 }} />
        ))}
        {now && <PictureNames key={view} labels={now.labels.map(l => ({ ...l, ...place(l), put: l.put && place(l.put) }))} />}
      </div>
      <figcaption className="space-y-3 border-t border-white/10 px-4 py-3">
        <div className="flex flex-wrap gap-2">
          {tabs.map(({ value, label }) => (
            <LuminaButton key={value} tone={value === view ? 'primary' : 'ghost'} aria-pressed={value === view} className={`min-h-11 ${value === view ? 'hover:text-cyan-100' : 'hover:text-slate-100'}`} onClick={() => { SoundManager.select(); setView(value); }}>{label}</LuminaButton>
          ))}
        </div>
        <p aria-live="polite" className="text-base text-slate-200">{now?.says}</p>
      </figcaption>
    </figure>
  );
};
