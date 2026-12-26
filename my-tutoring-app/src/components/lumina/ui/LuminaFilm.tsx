'use client';

import React, { useEffect, useState } from 'react';
import { changeOf } from '../things/changes';
import { placeActors, STAGE, type FilmShot, type Placed } from '../things/film';
import { movingFile, movingInside } from '../things/moving';
import Art from '../things/placeArt';
import { drawnThing } from '../things/things';
import { viewedThing } from '../things/views';
import { LuminaChange } from './LuminaChange';
import { PictureNames } from './LuminaLabeledPicture';
import { LuminaMoves, useLessMotion } from './LuminaMoves';

const NIGHT = 'radial-gradient(100% 100% at 50% 42%,#13224a,#0b1224 72%)';
/** Library things face left, so they come in from the right and leave to the left. */
const CSS = `
@keyframes filmFade{from{opacity:0}}
@keyframes filmIn{from{transform:translateX(var(--in))}}
@keyframes filmOut{0%,18%{transform:none}to{transform:translateX(var(--out))}}
@keyframes filmNear{from{transform:scale(1)}to{transform:scale(1.07)}}
@keyframes filmPan{from{transform:scale(1.14) translateX(2.5%)}to{transform:scale(1.14) translateX(-2.5%)}}
.filmFade{animation:filmFade .35s ease-out both}
.filmIn{animation:filmIn 2.6s cubic-bezier(.2,.7,.3,1) both}
.filmOut{animation:filmOut 4.2s ease-in both}
.filmCross{animation:filmIn 6.5s cubic-bezier(.3,.3,.5,1) both}
.filmNear{animation:filmNear 9s ease-out both}
.filmPan{animation:filmPan 14s ease-in-out infinite alternate}
@media (prefers-reduced-motion: reduce){.filmFade,.filmIn,.filmOut,.filmCross,.filmNear,.filmPan{animation:none}}`;
const ACT = { stays: '', 'comes in': 'filmIn', 'goes away': 'filmOut', crosses: 'filmCross' } as const;

const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(2)}%`;

/** The painted place. It stays while the story stays there. */
const Place = React.memo(function Place({ place, time, weather, bare, sky }: { place: string; time?: 'day' | 'dusk' | 'night'; weather?: string; bare: boolean; /** The sun or the moon is one of the actors, so the place has none of its own. */ sky?: boolean }) {
  const Scene = Art.Scene as React.ComponentType<Record<string, unknown>>;
  return (
    <svg viewBox={`0 0 ${STAGE.w} ${STAGE.h}`} preserveAspectRatio="xMidYMid slice" aria-hidden className="filmFade absolute inset-0 h-full w-full">
      <Scene w={STAGE.w} h={STAGE.h} place={place} time={time} weather={weather} ground={STAGE.ground} clouds={2} life={!bare} decor={!bare} {...(sky ? { sun: false, moon: false } : {})} />
    </svg>
  );
});

const Actor: React.FC<{ it: Placed; shadow: boolean; moves: boolean }> = ({ it, shadow, moves }) => {
  const moving = it.star && moves ? movingFile(it.thing, 'thing', 'by-itself') : null;
  const still = <img src={it.src} alt="" draggable={false} data-thing={it.thing} className="h-full w-full select-none" />;
  const travel = { '--in': `${Math.ceil(((STAGE.w - it.x) / it.w) * 100) + 10}%`, '--out': `${-Math.ceil(((it.x + it.w) / it.w) * 100) - 10}%` } as React.CSSProperties;
  return (
    <div data-actor={it.thing} data-act={it.act} className="filmFade absolute transition-all duration-700 ease-in-out motion-reduce:transition-none"
      style={{ left: pct(it.x, STAGE.w), top: pct(it.y, STAGE.h), width: pct(it.w, STAGE.w), height: pct(it.h, STAGE.h) }}>
      <div key={it.act} className={`h-full w-full ${ACT[it.act]}`} style={travel}>
        {shadow && !it.up && !it.near && <span className="absolute inset-x-[4%] bottom-[-4%] h-[10%] rounded-[50%] bg-black/40 blur-[3px]" />}
        <span className="relative block h-full w-full">
          {moving ? <LuminaMoves moving={moving} wants room={[1, 1]} className="h-full w-full">{still}</LuminaMoves> : still}
        </span>
      </div>
    </div>
  );
};

/** One thing on a night background: whole, or fading from whole to its parts or its inside. */
const CloseUp: React.FC<{ thing: string; view: 'closeup' | 'parts' | 'inside'; moves: boolean; names: boolean }> = ({ thing, view, moves, names }) => {
  const viewed = viewedThing(thing), small = drawnThing(`:${thing}`), less = useLessMotion();
  const [open, setOpen] = useState(view === 'closeup');
  useEffect(() => {
    if (view === 'closeup') return;
    const wait = setTimeout(() => setOpen(true), 1100);
    return () => clearTimeout(wait);
  }, [view]);
  const ratio = viewed ? viewed.width / viewed.height : small ? small.w / small.h : 1;
  // The largest box of the thing's shape that leaves room round it for its names and its movement.
  const tall = viewed ? 74 : 62, wide = viewed ? 70 : 60;
  const box = { width: `min(${wide}cqw, ${(tall * ratio).toFixed(1)}cqh)`, aspectRatio: ratio };
  const now = viewed?.views[view === 'closeup' ? 'whole' : view], inside = view === 'inside' ? movingInside(thing) : null;
  const whole = viewed ? movingFile(thing, 'view', 'by-itself') : movingFile(thing, 'thing', 'by-itself');
  const src = viewed ? `/views/${viewed.views.whole!.file}` : small?.src;
  if (!src) return null;
  const still = <img src={src} alt="" draggable={false} data-thing={thing} className="h-full w-full select-none" />;
  return (
    <div data-closeup={thing} data-view={view} className="filmFade absolute inset-0 flex items-center justify-center" style={{ background: NIGHT, containerType: 'size' }}>
      <div className={`relative ${view === 'closeup' ? 'filmNear' : ''}`} style={box}>
        {view === 'closeup' && whole && moves
          ? <LuminaMoves moving={whole} wants room={[0.2, 0.15]} className="h-full w-full">{still}</LuminaMoves>
          : <span className="block h-full w-full transition-opacity duration-1000 motion-reduce:transition-none" style={{ opacity: open && now && view !== 'closeup' ? 0 : 1 }}>{still}</span>}
        {view !== 'closeup' && now && (
          <span className="absolute inset-0 transition-opacity duration-1000 motion-reduce:transition-none" style={{ opacity: open ? 1 : 0 }}>
            {inside && moves
              ? <LuminaMoves moving={inside} wants={open} room={[0.2, 0.15]} className="h-full w-full"><img src={`/views/${now.file}`} alt="" draggable={false} className="h-full w-full select-none" /></LuminaMoves>
              : <img src={`/views/${now.file}`} alt="" draggable={false} className="h-full w-full select-none" />}
          </span>
        )}
        {/* A name cannot point to a part that leaves its place. */}
        {names && open && now && view !== 'closeup' && !(inside?.travels && moves && !less) && <PictureNames labels={now.labels} />}
      </div>
    </div>
  );
};

export interface LuminaFilmProps {
  shot: FilmShot;
  /** Which moment of the film this is, so that a change begins anew. */
  at: number | string;
  /** The image model's picture, for `drawn` shots. `null`: it did not come. Left out: it is on its way. */
  picture?: string | null;
  /** Off: everything holds still, for the poster before the film. */
  moves?: boolean;
  /** Write the parts' names on them. Off for a child who cannot read. */
  names?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/**
 * One shot of a film, 16 by 9: things in a painted place, a close-up, a thing's parts or inside, a change, or a drawn picture.
 * Give it the next shot and it moves on: a place the story stays in does not change, and a thing in both shots walks to its new spot.
 */
export const LuminaFilm: React.FC<LuminaFilmProps> = ({ shot, at, picture, moves = true, names = true, className = '', children }) => {
  const actors = shot.actors ?? [], counted = actors.some(a => a.count > 1);
  const place = shot.place ?? 'meadow', shadow = place !== 'underwater' && place !== 'space';
  const seen = new Map<string, number>();
  return (
    <div data-film={shot.view} className={`relative isolate aspect-video w-full overflow-hidden rounded-2xl ${className}`} style={{ background: '#0b1224' }}>
      <style>{CSS}</style>
      {shot.view === 'scene' && (
        <div key="scene" className="absolute inset-0">
          <Place key={`${place}|${shot.time ?? 'day'}|${shot.weather ?? ''}`} place={place} time={shot.time} weather={shot.weather} bare={counted} sky={actors.some(a => a.thing === 'sun' || a.thing === 'moon')} />
          {placeActors(actors).map(it => {
            const n = seen.get(it.thing) ?? 0;
            seen.set(it.thing, n + 1);
            return <Actor key={`${it.thing}-${n}`} it={moves ? it : { ...it, act: 'stays' }} shadow={shadow} moves={moves} />;
          })}
        </div>
      )}
      {(shot.view === 'closeup' || shot.view === 'parts' || shot.view === 'inside') && shot.thing && (
        <CloseUp key={`${shot.thing}|${shot.view}`} thing={shot.thing} view={shot.view} moves={moves} names={names} />
      )}
      {shot.view === 'change' && shot.thing && (
        <div key={`${at}|${shot.thing}`} className="filmFade absolute inset-0 flex items-center justify-center p-[3%]" style={{ background: '#0b1224' }}>
          {moves ? <LuminaChange bare change={shot.thing} /> : <img src={`/changes/${changeOf(shot.thing)?.still}`} alt="" className="h-full object-contain" />}
        </div>
      )}
      {shot.view === 'drawn' && (picture
        ? <img src={picture} alt="" draggable={false} data-picture="drawn" className="filmPan absolute inset-0 h-full w-full select-none object-cover" />
        : (
          <div className="absolute inset-0" style={{ background: NIGHT }} data-picture={picture === null ? 'none' : 'coming'}>
            {picture !== null && <span className="absolute inset-0 animate-pulse bg-cyan-300/5 motion-reduce:animate-none" />}
          </div>
        ))}
      {children}
    </div>
  );
};

/** Fetches the moving pictures of a shot before it is shown, so that the page does not pause when they first appear. */
export function loadFilm(shots: readonly FilmShot[]): void {
  if (typeof Image === 'undefined') return;
  for (const s of shots) {
    const star = s.view === 'scene' ? s.actors?.[0]?.thing : undefined, one = s.view === 'closeup' ? s.thing : undefined;
    const file = star ? movingFile(star, 'thing', 'by-itself') : one ? movingFile(one, viewedThing(one) ? 'view' : 'thing', 'by-itself') : s.view === 'inside' && s.thing ? movingInside(s.thing) : null;
    if (file) new Image().src = file.src;
  }
}
