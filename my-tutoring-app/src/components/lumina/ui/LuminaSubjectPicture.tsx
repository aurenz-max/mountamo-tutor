'use client';

import React, { useState } from 'react';
import { movingFile } from '../things/moving';
import { drawnThingNamed, drawnThingsNamed, type DrawnThing } from '../things/things';
import { LuminaMoves } from './LuminaMoves';

/**
 * The main picture of an activity about one named thing (a profile of the owl, the bulldozer): Lumina's drawing of it, moving
 * by itself where it can. A picture is asked of the image model only when the library has none (PRINCIPLES.md 8), so an
 * activity shows this first and keeps its own picture request as the fallback.
 */
export function useSubjectDrawing(name: string | undefined) {
  return React.useMemo(() => drawnThingNamed(name), [name]);
}

export interface LuminaSubjectPictureProps {
  name: string | undefined;
  /** Shown when the library has no drawing of this name, or its file does not load. */
  fallback?: React.ReactNode;
  /** The room the picture has, such as "h-64". The drawing keeps its shape inside it. */
  className?: string;
}

export const LuminaSubjectPicture: React.FC<LuminaSubjectPictureProps> = ({ name, fallback = null, className = 'h-64' }) => {
  const thing = useSubjectDrawing(name), [failed, setFailed] = useState(false);
  if (!thing || failed) return <>{fallback}</>;
  const moving = movingFile(thing.id, 'thing', 'by-itself'), ratio = thing.w / thing.h;
  const still = <img src={thing.src} alt={name} draggable={false} data-thing={thing.id} onError={() => setFailed(true)}
    className={`${moving ? 'h-full w-full' : 'h-full w-full object-contain'} select-none`} />;
  return (
    <div className={`${className} flex w-full items-center justify-center p-4`} style={{ containerType: 'size' }} data-subject-picture={thing.id}>
      {moving
        ? <LuminaMoves moving={moving} wants style={{ width: `min(100cqw, ${100 * ratio}cqh)`, aspectRatio: ratio }}>{still}</LuminaMoves>
        : still}
    </div>
  );
};

/**
 * The drawings for named things shown together (the cards of a sorter, the animals of a food web), by name: all of them or
 * none, since one drawing among plain names is a hint.
 */
export function useNamedDrawings(names: readonly string[]): ReadonlyMap<string, DrawnThing> | null {
  const key = names.join('\n');
  return React.useMemo(() => {
    const found = drawnThingsNamed(names);
    return found ? new Map(names.map((n, i) => [n, found[i]])) : null;
    // `key` names the names.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

/** One of those drawings, still, at the size the class gives it. */
export const LuminaNamedDrawing: React.FC<{ drawings: ReadonlyMap<string, DrawnThing> | null; name: string; className?: string }> = ({ drawings, name, className = 'h-14' }) => {
  const thing = drawings?.get(name);
  return thing ? <img src={thing.src} alt="" draggable={false} data-thing={thing.id} className={`${className} mx-auto w-auto select-none object-contain`} /> : null;
};
