'use client';

import React, { useEffect, useId, useState } from 'react';
import { viewedThing } from '../things/views';

interface Shapes { box: [number, number, number, number]; views: Record<string, { file: string; labels: { name: string; area?: string }[] }> }
const known = new Map<string, Promise<Shapes | null>>();
const shapesOf = (thing: string) => {
  let it = known.get(thing);
  if (!it) { it = fetch(`/views/${thing}.json`).then(r => (r.ok ? r.json() : null)).catch(() => null); known.set(thing, it); }
  return it;
};

export interface LuminaPartInPlaceProps {
  thing: string;
  /** The part, as the drawing labels it. */
  part: string;
  className?: string;
}

/**
 * The whole thing with one part lit, so a child sees where the piece they are looking at belongs (`things/partPictures.ts` has
 * the piece). A part inside it is lit in the view of its inside. Nothing when we have no such part.
 */
export const LuminaPartInPlace: React.FC<LuminaPartInPlaceProps> = ({ thing, part, className = 'h-40' }) => {
  const [shapes, setShapes] = useState<Shapes | null>(null), clip = useId();
  useEffect(() => { let open = true; setShapes(null); void shapesOf(thing).then(s => { if (open) setShapes(s); }); return () => { open = false; }; }, [thing]);
  const it = viewedThing(thing);
  if (!it) return null;
  const view = (['parts', 'inside'] as const).find(v => it.views[v]?.labels.some(l => l.name === part)), file = it.views[view === 'inside' ? 'inside' : 'whole']?.file;
  if (!view || !file) return null;
  const area = shapes?.views[view]?.labels.find(l => l.name === part)?.area, [x, y, width, height] = shapes?.box ?? [0, 0, it.width, it.height], picture = { href: `/views/${file}`, x, y, width, height };
  return (
    <svg viewBox={`${x} ${y} ${width} ${height}`} className={`${className} max-w-full select-none`} role="img" aria-label={`${part}, on the ${thing.replace(/-/g, ' ')}`} data-part-in-place={`${thing}/${part}`}>
      <image {...picture} opacity={area ? 0.4 : 1} style={{ transition: 'opacity 0.5s' }} />
      {area && <>
        <clipPath id={clip}><path d={area} /></clipPath>
        <image {...picture} clipPath={`url(#${clip})`} />
        <path d={area} fill="none" stroke="#67e8f9" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" style={{ filter: 'drop-shadow(0 0 6px #67e8f9)' }} />
      </>}
    </svg>
  );
};
