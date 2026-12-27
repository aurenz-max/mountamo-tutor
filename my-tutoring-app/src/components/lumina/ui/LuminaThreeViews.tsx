'use client';

import React, { useEffect, useRef, useState } from 'react';
import { registerViews } from '../components/live-activity/runtime/viewControl';
import type { PictureView } from '../service/pictures/look';
import { movingFile, movingInside } from '../things/moving';
import { viewedThing, type ViewedThing } from '../things/views';
import { SoundManager } from '../utils/SoundManager';
import { LuminaButton } from './LuminaButton';
import { PictureNames } from './LuminaLabeledPicture';
import { LuminaMoves, useLessMotion } from './LuminaMoves';

const TABS: { value: PictureView; label: string }[] = [
  { value: 'whole', label: 'See it' }, { value: 'parts', label: 'Name the parts' }, { value: 'inside', label: 'Look inside' },
];
/** The most height the picture takes, in rem. */
const TALL = 38;
/** The room round the thing for its names, as a share of the picture. */
const ROOM = { x: 0.13, y: 0.09 };

/** Where a thing's picture and its labels go in a box that leaves that room: the box's shape, the picture in it, and a spot on the picture as percent of the box. */
export const framed = (it: Pick<ViewedThing, 'width' | 'height'>) => ({
  ratio: (it.width / (1 - 2 * ROOM.x)) / (it.height / (1 - 2 * ROOM.y)),
  box: { left: `${ROOM.x * 100}%`, top: `${ROOM.y * 100}%`, width: `${(1 - 2 * ROOM.x) * 100}%`, height: `${(1 - 2 * ROOM.y) * 100}%` },
  place: (l: { x: number; y: number }) => ({ x: (ROOM.x + (l.x / 100) * (1 - 2 * ROOM.x)) * 100, y: (ROOM.y + (l.y / 100) * (1 - 2 * ROOM.y)) * 100 }),
});

/**
 * One thing in Lumina's three views. The child goes from the whole machine to its coloured parts to its inside, and the picture
 * fades in place, because all three are the same model seen from the same spot. The whole thing and its inside move by themselves
 * when the library has them moving, and a tap holds them still. `thing` is an id from `viewedThingIn`; anything
 * else shows nothing.
 */
export const LuminaThreeViews: React.FC<{ thing: string; className?: string }> = ({ thing, className = '' }) => {
  const [view, setView] = useState<PictureView>('whole'), [held, setHeld] = useState(false), [working, setWorking] = useState(false), less = useLessMotion();
  const it = viewedThing(thing);
  // The live tutor can turn the views as it teaches (`show_view`), so a pre-reader need not find the tabs.
  const viewRef = useRef(view); viewRef.current = view;
  const ids = it ? TABS.filter(t => it.views[t.value]).map(t => t.value).join() : '';
  useEffect(() => {
    if (!it) return;
    return registerViews({ views: TABS.filter(t => it.views[t.value]).map(t => ({ id: t.value, label: t.label })),
      current: () => viewRef.current, show: id => setView(id as PictureView) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thing, ids]);
  if (!it) return null;
  const tabs = TABS.filter(t => it.views[t.value]), now = it.views[view];
  const { place, ratio, box } = framed(it);
  const inside = movingInside(it.id), films = { whole: movingFile(it.id, 'view', 'by-itself'), parts: null, inside }, moves = !!films[view] && !less;
  // A name cannot point to a part that has gone somewhere else, so these names wait until the picture holds still.
  const away = view === 'inside' && working && !!inside?.travels;
  const hold = () => { SoundManager.select(); setHeld(!held); };
  return (
    <figure data-three-views={it.id} className={`mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-white/10 ${className}`} style={{ background: 'radial-gradient(110% 100% at 50% 45%,#0e1830,#0b1224 70%)' }}>
      {/* A tall thing (a plant, a raised ladder) is held to a height that fits the screen with the buttons under it. */}
      <div className="relative mx-auto w-full" style={{ aspectRatio: ratio, maxWidth: `${Math.round(ratio * TALL)}rem` }}>
        {tabs.map(({ value }) => {
          const open = value === view, film = films[value], place = 'absolute transition-opacity duration-700 ease-in-out motion-reduce:transition-none';
          const still = <img key={value} src={`/views/${it.views[value]!.file}`} alt={open ? it.views[value]!.says : ''} aria-hidden={!open} draggable={false} className={film ? 'h-full w-full' : place} style={film ? undefined : { ...box, opacity: open ? 1 : 0 }} />;
          if (!film) return still;
          return (
            <span key={value} className={`${place} ${open ? 'cursor-pointer' : 'pointer-events-none'}`} style={{ ...box, opacity: open ? 1 : 0 }}>
              <LuminaMoves moving={film} wants={open && !held} onTap={hold} onMoving={value === 'inside' ? setWorking : undefined} className="h-full w-full" room={[ROOM.x / (1 - 2 * ROOM.x), ROOM.y / (1 - 2 * ROOM.y)]}>{still}</LuminaMoves>
            </span>
          );
        })}
        {now && !away && <PictureNames key={view} labels={now.labels.map(l => ({ ...l, ...place(l), put: l.put && place(l.put) }))} />}
      </div>
      <figcaption className="space-y-3 border-t border-white/10 px-4 py-3">
        <div className="flex flex-wrap gap-2">
          {tabs.map(({ value, label }) => (
            <LuminaButton key={value} tone={value === view ? 'primary' : 'ghost'} aria-pressed={value === view} className={`min-h-11 ${value === view ? 'hover:text-cyan-100' : 'hover:text-slate-100'}`} onClick={() => { SoundManager.select(); setView(value); }}>{label}</LuminaButton>
          ))}
          {moves && <LuminaButton tone="ghost" className="ml-auto min-h-11 hover:text-slate-100" onClick={hold}>{held ? 'Make it move' : view === 'inside' && inside?.travels ? 'Stop and show the names' : 'Hold it still'}</LuminaButton>}
        </div>
        <p aria-live="polite" className="text-base text-slate-200">{now?.says}</p>
      </figcaption>
    </figure>
  );
};
