'use client';
/**
 * The stage of a tutor session: one drawing of the lesson's thing that stays on the board from Pip's first word to her last,
 * and changes in place to show what she is saying (Chris, 12-28: "why didn't the first card just transform and visually
 * show what we're trying to accomplish?"). The roadmap lights its parts one after another, the wonder cards sit beside
 * their parts, teaching zooms to a part and lights it, and every tap leaves a mark and names the part under the finger.
 *
 * Which part is under a finger comes from the drawing's parts view: the same 3D model drawn with one colour per part
 * (`things/views.ts`), so the answer is exact and two parts never share a spot. The 12-28 Live run used the picture
 * finder's boxes instead; the arm's box held the bucket's, so one tap in the middle passed for both.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { viewedThing } from '../../things/views';
import { framed } from '../../ui/LuminaThreeViews';
import { labelsOfPixel } from '../../primitives/problem-primitives/PartPicture';
import { SoundManager } from '../../utils/SoundManager';
import type { StageView } from '../../service/director/runner';

/** The parts map is read at this width: fine enough for a fingertip, quick to build. */
const MAP_W = 420;
/** A part's colour counts only this near its spot, as a share of the picture's width (as in PartPicture). */
const COLOUR_REACH = 0.3;
/** In the roadmap, the next part lights up after this long. */
const ROADMAP_STEP_MS = 1400;

interface PartMap {
  w: number;
  h: number;
  /** Label index + 1 at each cell, 0 for none. */
  cells: Uint8Array;
  /** Each part's shape, as a white-on-clear picture for a CSS mask. */
  masks: string[];
  /** Each part's bounds, as fractions of the drawing. */
  bounds: { x: number; y: number; w: number; h: number }[];
}

/** Reads the parts view once: which part each spot of the drawing belongs to. */
function usePartMap(src: string | null, labels: { name: string; color: string; x: number; y: number }[]): PartMap | null {
  const [map, setMap] = useState<PartMap | null>(null);
  useEffect(() => {
    if (!src || !labels.length) return;
    let live = true;
    const img = new Image();
    img.onload = () => {
      if (!live || !img.naturalWidth) return;
      const w = MAP_W, h = Math.round((MAP_W * img.naturalHeight) / img.naturalWidth);
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      const cells = new Uint8Array(w * h);
      // Where each part's cells fall, by column and row: its bounds are taken between the 4th and 96th percent of them, so a
      // few stray cells of a similar colour do not stretch them (the arm's zoom sat off to one side, lab run 12-28).
      const cols = labels.map(() => new Uint32Array(w)), rows = labels.map(() => new Uint32Array(h));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const found = labelsOfPixel([data[i], data[i + 1], data[i + 2], data[i + 3]], labels);
        if (!found.length) continue;
        const px = x / w, py = y / h;
        const away = (l: { x: number; y: number }) => Math.hypot(l.x / 100 - px, ((l.y / 100 - py) * h) / w);
        const near = found.sort((a, b) => away(a) - away(b))[0];
        if (away(near) > COLOUR_REACH) continue;
        const k = labels.indexOf(near);
        cells[y * w + x] = k + 1;
        cols[k][x]++; rows[k][y]++;
      }
      const span = (counts: Uint32Array) => {
        const total = counts.reduce((a, b) => a + b, 0);
        if (!total) return null;
        let seen = 0, lo = 0, hi = counts.length - 1;
        for (let i = 0; i < counts.length; i++) { seen += counts[i]; if (seen >= total * 0.04) { lo = i; break; } }
        seen = 0;
        for (let i = counts.length - 1; i >= 0; i--) { seen += counts[i]; if (seen >= total * 0.04) { hi = i; break; } }
        return [lo / counts.length, (hi + 1) / counts.length] as const;
      };
      const masks = labels.map((_, k) => {
        const out = ctx.createImageData(w, h);
        for (let c = 0; c < cells.length; c++) if (cells[c] === k + 1) { out.data[c * 4] = out.data[c * 4 + 1] = out.data[c * 4 + 2] = 255; out.data[c * 4 + 3] = 255; }
        const m = document.createElement('canvas');
        m.width = w; m.height = h;
        m.getContext('2d')!.putImageData(out, 0, 0);
        return m.toDataURL('image/png');
      });
      setMap({ w, h, cells, masks, bounds: labels.map((_, k) => {
        const sx = span(cols[k]), sy = span(rows[k]);
        return sx && sy ? { x: sx[0], y: sy[0], w: sx[1] - sx[0], h: sy[1] - sy[0] } : { x: 0, y: 0, w: 1, h: 1 };
      }) });
    };
    img.src = src;
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, labels.length]);
  return map;
}

export interface StageCard { index: number; text: string; part: string | null }

interface Mark { id: number; x: number; y: number; name: string | null }

export const TutorStage: React.FC<{
  thing: string;
  view: StageView;
  /** Parts whose part of the lesson is done: a check mark. */
  done: string[];
  cards: StageCard[];
  /** The child tapped the drawing: the part under the finger, or null. */
  onPart: (name: string | null) => void;
  onCard: (card: StageCard) => void;
  /** Smaller, beside an activity. */
  compact?: boolean;
  /** Parts whose names stay on the drawing: the child has labelled them. */
  named?: string[];
  /** A small dot on each part, also a button (`data-pip-object`): what can be tapped, and a way in without a mouse. */
  pins?: { name: string; object: string }[];
  /** The drawing is only to look at: a tap names nothing (the lit part's name is the question). */
  silent?: boolean;
  /** The drawing has loaded and its parts are known. */
  onReady?: () => void;
}> = ({ thing, view, done, cards, onPart, onCard, compact = false, onReady, named = [], pins, silent = false }) => {
  const it = viewedThing(thing);
  const whole = it?.views.whole, parts = it?.views.parts;
  const labels = useMemo(() => parts?.labels ?? [], [parts]);
  const map = usePartMap(parts ? `/views/${parts.file}` : null, labels);
  const pictureRef = useRef<HTMLImageElement>(null);
  const outerRef = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [flash, setFlash] = useState<string | null>(null);
  const readyRef = useRef(onReady); readyRef.current = onReady;
  useEffect(() => { if (map) readyRef.current?.(); }, [map]);

  // The roadmap lights the stops one after another, and they stay lit.
  const [stepNo, setStepNo] = useState(0);
  const roadmapKey = view.roadmap ? view.glow.join('|') : '';
  useEffect(() => {
    setStepNo(0);
    if (!roadmapKey) return;
    const timer = setInterval(() => setStepNo(n => n + 1), ROADMAP_STEP_MS);
    return () => clearInterval(timer);
  }, [roadmapKey]);
  const glowing = view.roadmap ? view.glow.slice(0, stepNo + 1) : view.glow;

  if (!it || !whole || !parts) return null;
  const frame = framed(it);
  const indexOf = (name: string) => labels.findIndex(l => l.name === name);
  const spot = (name: string) => { const l = labels[indexOf(name)]; return l ? frame.place(l) : null; };

  // Zoom: the focused part in the middle, big enough to see well, with some of the machine round it.
  let transform = 'none';
  // With the cards out, the drawing steps up and back so the cards sit under it, not over its tracks (lab run 12-28).
  const shrink = view.cards && !view.focus ? 0.8 : 1;
  const lift = (at: { x: number; y: number }) => ({ x: 50 + (at.x - 50) * shrink, y: at.y * shrink });
  if (shrink !== 1) transform = `translate(${(1 - shrink) * 50}%, 0%) scale(${shrink})`;
  const focus = view.focus ? indexOf(view.focus) : -1;
  if (focus >= 0 && map) {
    const b = map.bounds[focus];
    const inner = { x: 0.13 + b.x * 0.74, y: 0.09 + b.y * 0.82, w: b.w * 0.74, h: b.h * 0.82 };
    const k = Math.max(1, Math.min(2.2, 0.55 / Math.max(inner.w, inner.h)));
    const cx = inner.x + inner.w / 2, cy = inner.y + inner.h / 2;
    transform = `translate(50%, 50%) scale(${k}) translate(${-cx * 100}%, ${-cy * 100}%)`;
  }

  const tap = (e: React.PointerEvent) => {
    if (silent) return;
    const outer = outerRef.current?.getBoundingClientRect();
    const pic = pictureRef.current?.getBoundingClientRect();
    if (!outer || !pic) return;
    let name: string | null = null;
    const px = (e.clientX - pic.left) / pic.width, py = (e.clientY - pic.top) / pic.height;
    if (map && px >= 0 && px < 1 && py >= 0 && py < 1) {
      const k = map.cells[Math.floor(py * map.h) * map.w + Math.floor(px * map.w)];
      name = k ? labels[k - 1].name : null;
    }
    SoundManager.select();
    const mark = { id: Date.now(), x: ((e.clientX - outer.left) / outer.width) * 100, y: ((e.clientY - outer.top) / outer.height) * 100, name };
    setMarks(m => [...m.slice(-3), mark]);
    setTimeout(() => setMarks(m => m.filter(x => x.id !== mark.id)), 1600);
    if (name) { setFlash(name); setTimeout(() => setFlash(f => (f === name ? null : f)), 1600); }
    onPart(name);
  };

  const lit = new Set([...glowing, ...(flash ? [flash] : [])]);
  return (
    <div ref={outerRef} data-stage={thing} data-stage-focus={view.focus ?? ''} data-stage-glow={glowing.join('|')}
      className={`relative mx-auto w-full overflow-hidden rounded-3xl ${compact ? 'max-w-md' : 'max-w-4xl'}`}
      style={{ aspectRatio: frame.ratio, background: 'radial-gradient(110% 100% at 50% 45%,#0e1830,#0b1224 70%)' }}>
      <div className="absolute inset-0 cursor-pointer select-none" onPointerDown={tap}
        style={{ transform, transformOrigin: '0 0', transition: 'transform 0.9s cubic-bezier(0.22, 0.9, 0.3, 1)' }}>
        <img ref={pictureRef} data-board-thing={thing} src={`/views/${whole.file}`} alt={whole.says} draggable={false} className="absolute" style={frame.box} />
        {/* Lit parts: the part's own shape, glowing over the drawing. */}
        {map && labels.map((l, k) => (
          <div key={l.name} aria-hidden="true" data-stage-lit={lit.has(l.name) ? l.name : undefined}
            className="pointer-events-none absolute transition-opacity duration-500"
            style={{ ...frame.box, opacity: lit.has(l.name) ? 0.8 : 0, background: flash === l.name && !glowing.includes(l.name) ? '#fde68a' : '#67e8f9',
              WebkitMaskImage: `url(${map.masks[k]})`, maskImage: `url(${map.masks[k]})`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%',
              filter: 'drop-shadow(0 0 10px rgba(103,232,249,0.9))', mixBlendMode: 'screen' }} />
        ))}
      </div>

      {/* Done stops get a check by their part; roadmap stops get their title. */}
      {done.map(name => { const at = spot(name); return at && (
        <span key={`done-${name}`} className="pointer-events-none absolute flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-emerald-500 shadow-lg"
          style={{ left: `${at.x}%`, top: `${at.y}%` }} data-stage-done={name}><Check className="h-5 w-5 text-white" /></span>); })}
      <AnimatePresence>
        {view.roadmap && glowing.map(name => { const at = spot(name); return at && (
          <motion.span key={`title-${name}`} initial={{ opacity: 0, y: 8, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0 }}
            data-stage-title={name} className="pointer-events-none absolute rounded-full border border-cyan-300/60 bg-slate-950/80 px-3 py-1 text-base font-semibold text-cyan-50"
            style={{ left: `${at.x}%`, top: `calc(${at.y}% - 44px)` }}>{name}</motion.span>); })}
      </AnimatePresence>

      {!silent && pins?.map(({ name, object }, i) => { const at = spot(name); return at && (
        <button key={`pin-${name}`} type="button" data-pip-object={object} aria-label={`Part ${i + 1}`} onPointerDown={e => e.stopPropagation()}
          onClick={() => { SoundManager.select(); setFlash(name); setTimeout(() => setFlash(f => (f === name ? null : f)), 1600); onPart(name); }}
          className={`absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-950/70 bg-white/90 ${named.includes(name) ? 'opacity-0' : ''}`}
          style={{ left: `${at.x}%`, top: `${at.y}%` }} />); })}
      {named.map(name => { const at = spot(name); return at && (
        <motion.span key={`named-${name}`} initial={{ opacity: 0, scale: 0.6, x: '-50%', y: '-50%' }} animate={{ opacity: 1, scale: 1, x: '-50%', y: '-50%' }} data-stage-named={name}
          className="pointer-events-none absolute rounded-full border border-emerald-300/70 bg-slate-950/85 px-3 py-1 text-lg font-semibold text-emerald-50"
          style={{ left: `${at.x}%`, top: `${at.y}%` }}>{name}</motion.span>); })}

      {/* The wonder cards: a row along the foot of the drawing, in the order of their parts from left to right, each with a
          line up to its part, so no card covers another (they did when each sat on its part, lab run 12-28). */}
      <AnimatePresence>
        {view.cards && (() => {
          const placed = cards.map(c => { const at = c.part ? spot(c.part) : null; return { c, at: at && lift(at) }; }).sort((a, b) => (a.at?.x ?? 50) - (b.at?.x ?? 50));
          const slot = (i: number) => ((i + 0.5) / placed.length) * 100;
          return (
            <>
              <motion.svg key="card-lines" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} viewBox="0 0 100 100" preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
                {placed.map(({ c, at }, i) => at && <line key={c.index} x1={slot(i)} y1={80} x2={at.x} y2={at.y} stroke="#67e8f9" strokeWidth={2.5} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />)}
              </motion.svg>
              {placed.map(({ c, at }, i) => (
                <motion.button key={`card-${c.index}`} type="button" data-stage-card={c.index}
                  initial={{ opacity: 0, y: 20, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 20, x: '-50%' }} transition={{ delay: i * 0.15 }}
                  onPointerDown={e => e.stopPropagation()} onClick={() => { SoundManager.select(); onCard(c); }}
                  className="absolute z-10 rounded-2xl border-2 border-cyan-300/60 bg-slate-950/90 px-4 py-3 text-center text-lg font-semibold leading-snug text-slate-50 shadow-[0_0_24px_rgba(103,232,249,0.3)] hover:border-cyan-200"
                  style={{ left: `${slot(i)}%`, top: '80%', width: `${Math.min(30, 92 / placed.length)}%` }} data-stage-card-part={at ? c.part ?? '' : ''}>
                  {c.text}
                </motion.button>
              ))}
            </>
          );
        })()}
      </AnimatePresence>

      {/* Every tap shows: a ripple where the finger landed, and the name of the part it touched. */}
      {marks.map(m => (
        <React.Fragment key={m.id}>
          <motion.span aria-hidden="true" initial={{ scale: 0.3, opacity: 0.9, x: '-50%', y: '-50%' }} animate={{ scale: 1.6, opacity: 0, x: '-50%', y: '-50%' }} transition={{ duration: 0.8 }}
            className={`pointer-events-none absolute h-14 w-14 rounded-full border-4 ${m.name ? 'border-amber-200' : 'border-slate-300/70'}`}
            style={{ left: `${m.x}%`, top: `${m.y}%` }} />
          {m.name && (
            <motion.span initial={{ opacity: 0, y: 6, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} data-stage-tapped={m.name}
              className="pointer-events-none absolute rounded-full bg-amber-200 px-3 py-1 text-base font-bold text-slate-900 shadow"
              style={{ left: `${m.x}%`, top: `calc(${m.y}% + 30px)` }}>{m.name}</motion.span>
          )}
        </React.Fragment>
      ))}
    </div>
  );
};
