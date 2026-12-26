'use client';

import React, { useRef } from 'react';
import { partSpots, type PartView } from '../../things/partQuestions';
import { viewedThing } from '../../things/views';
import { framed } from '../../ui/LuminaThreeViews';
import { PictureNames, placeNames } from '../../ui/LuminaLabeledPicture';

/** How far from a part's spot a touch still means that part: a fingertip in pixels, and never more than this share of the picture. */
const REACH = 44, REACH_SHARE = 0.1;
/** A part's colour counts only this near its spot, as a share of the picture's width: a tone far off belongs to something unnamed. */
const COLOUR_REACH = 0.3;

const hueOf = (r: number, g: number, b: number): { hue: number; strong: boolean } => {
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = !d ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { hue: (h * 60 + 360) % 360, strong: max > 50 && d / (max || 1) > 0.45 };
};
const apart = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
const hexHue = (hex: string) => hueOf(...([1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number])).hue;

/** The labels whose colour a pixel of the drawing may have. Shading brings two neighbouring hues (a boom, an engine cover) together, so there can be more than one. */
export function labelsOfPixel<T extends { color: string }>(rgba: ArrayLike<number>, labels: readonly T[]): T[] {
  const { hue, strong } = hueOf(rgba[0], rgba[1], rgba[2]);
  if (rgba[3] < 128 || !strong) return [];
  const by = labels.map(l => ({ l, d: apart(hue, hexHue(l.color)) })), best = Math.min(...by.map(x => x.d));
  return best < 20 ? by.filter(x => x.d <= best + 10).map(x => x.l) : [];
}

export interface PartPictureProps {
  thing: string;
  view: PartView;
  /** The parts to touch: `text` is the drawing's own label for it. `id` is the letter printed beside it. */
  options: readonly { id: string; text: string }[];
  /** Tapped and not yet answered for, greyed out, and the credited part, by option id. */
  tappedId?: string | null;
  droppedIds?: readonly string[];
  /** Set once the answer is credited. The parts' names show then, and never before: a name can give the part away. */
  rightId?: string | null;
  open: boolean;
  onPick: (id: string) => void;
}

/** A drawing of a thing whose parts are the choices. The child touches the part itself, or the letter beside it. */
export const PartPicture: React.FC<PartPictureProps> = ({ thing, view, options, tappedId, droppedIds = [], rightId, open, onPick }) => {
  const img = useRef<HTMLImageElement>(null), pixels = useRef<CanvasRenderingContext2D | null>(null);
  const it = viewedThing(thing), shown = it?.views[view], spots = partSpots(thing, view, options.map(o => o.text));
  if (!it || !shown || !spots.length) return null;
  const frame = framed(it);
  const labels = spots.map(s => ({ ...s, ...frame.place(s), put: s.put && frame.place(s.put) }));
  const at = placeNames(labels);
  const pick = (id: string) => { if (open && !droppedIds.includes(id)) onPick(id); };
  /** The part whose colour is under the finger, so a touch anywhere on a big part counts. */
  const colourAt = (x: number, y: number): string | null => {
    const el = img.current, r = el?.getBoundingClientRect();
    if (!el?.naturalWidth || !r?.width) return null;
    if (!pixels.current) {
      const canvas = document.createElement('canvas');
      canvas.width = el.naturalWidth; canvas.height = el.naturalHeight;
      pixels.current = canvas.getContext('2d', { willReadFrequently: true });
      pixels.current?.drawImage(el, 0, 0);
    }
    const px = (x - r.left) / r.width, py = (y - r.top) / r.height;
    if (!pixels.current || px < 0 || py < 0 || px >= 1 || py >= 1) return null;
    const away = (l: { x: number; y: number }) => Math.hypot(l.x / 100 - px, ((l.y / 100 - py) * r.height) / r.width);
    const [near] = labelsOfPixel(pixels.current.getImageData(Math.floor(px * el.naturalWidth), Math.floor(py * el.naturalHeight), 1, 1).data, shown.labels)
      .sort((a, b) => away(a) - away(b));
    return near && away(near) <= COLOUR_REACH ? near.name : null;
  };
  const touch = (e: React.MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const colour = colourAt(e.clientX, e.clientY);
    if (colour) {
      const hit = options.find(o => o.text === colour);
      if (hit) pick(hit.id);
      return;
    }
    const near = labels.map((l, i) => ({ id: options[i].id, d: Math.hypot(box.left + (l.x / 100) * box.width - e.clientX, box.top + (l.y / 100) * box.height - e.clientY) }))
      .sort((a, b) => a.d - b.d)[0];
    if (near.d <= Math.min(REACH, box.width * REACH_SHARE)) pick(near.id);
  };
  return (
    <div data-part-picture={thing} onClick={touch} className={`relative mx-auto w-full ${open ? 'cursor-pointer' : ''}`} style={{ aspectRatio: frame.ratio, maxWidth: '40rem' }}>
      <img ref={img} src={`/views/${shown.file}`} alt={`The ${thing.replace(/-/g, ' ')}${view === 'inside' ? ', seen inside' : ''}`} draggable={false} className="absolute select-none" style={frame.box} />
      {rightId ? <PictureNames labels={labels.map((l, i) => ({ ...l, active: options[i].id === rightId }))} /> : (
        <>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            {labels.map((l, i) => <line key={options[i].id} x1={at[i].x} y1={at[i].y} x2={l.x} y2={l.y} stroke="#e2e8f0" strokeOpacity={droppedIds.includes(options[i].id) ? 0.2 : 0.8} strokeWidth={2} vectorEffect="non-scaling-stroke" />)}
          </svg>
          {labels.map((l, i) => {
            const { id } = options[i], dropped = droppedIds.includes(id), tapped = tappedId === id;
            return (
              <React.Fragment key={id}>
                <span aria-hidden="true" className={`pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-2 ring-slate-950/70 ${dropped ? 'opacity-30' : ''}`} style={{ left: `${l.x}%`, top: `${l.y}%` }} />
                <button type="button" data-pip-object={`option-${id}`} data-dropped={dropped || undefined} data-lever={dropped ? 'drop-far-choice' : undefined}
                  aria-label={`Part ${id}`} aria-pressed={tapped} disabled={!open || dropped} onClick={e => { e.stopPropagation(); pick(id); }}
                  className={`absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-lg font-bold transition-colors
                    ${dropped ? 'border-white/10 bg-slate-900 text-slate-500 line-through opacity-40' : tapped ? 'border-blue-300 bg-blue-600 text-white' : 'border-white/50 bg-slate-900 text-white hover:border-white'}`}
                  style={{ left: `${at[i].x}%`, top: `${at[i].y}%` }}>{id}</button>
              </React.Fragment>
            );
          })}
        </>
      )}
    </div>
  );
};
