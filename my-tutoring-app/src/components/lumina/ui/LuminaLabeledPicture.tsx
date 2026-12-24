'use client';

import React from 'react';
import type { PartSpot } from '../service/pictures/look';

export interface PictureLabel extends PartSpot { color: string; active?: boolean }

/** Where each name is written, in percent: outward from the middle of the parts, inside the frame, and never over another name. */
export function placeNames(labels: readonly PartSpot[]): { x: number; y: number }[] {
  const mid = { x: labels.reduce((a, l) => a + l.x, 0) / (labels.length || 1), y: labels.reduce((a, l) => a + l.y, 0) / (labels.length || 1) };
  const halfWidth = (name: string) => Math.min(24, name.length * 0.95 + 1.5), HEIGHT = 9;
  const out: { x: number; y: number }[] = [];
  labels.forEach((l) => {
    if (l.put) { out.push(l.put); return; }
    const w = halfWidth(l.name), dx = l.x - mid.x, dy = l.y - mid.y, d = Math.hypot(dx, dy) || 1;
    // The way out from the middle first, then the turns nearest to it.
    const start = Math.atan2(d > 1 ? dy / d : -1, d > 1 ? dx / d : 0);
    let best = { x: l.x, y: l.y }, cost = Infinity;
    for (const far of [16, 22, 28]) for (let k = 0; k < 16; k++) {
      const turn = ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI) / 8;
      const x = Math.max(w + 1, Math.min(99 - w, l.x + Math.cos(start + turn) * far)), y = Math.max(6, Math.min(94, l.y + Math.sin(start + turn) * far));
      const hits = out.filter((o, i) => Math.abs(o.x - x) < w + halfWidth(labels[i].name) && Math.abs(o.y - y) < HEIGHT).length;
      const covers = labels.filter(p => Math.abs(p.x - x) < w + 1 && Math.abs(p.y - y) < HEIGHT * 0.7).length;
      const c = hits * 100 + covers * 40 + Math.abs(turn) * 6 + (far - 16) * 0.5;
      if (c < cost) { cost = c; best = { x, y }; }
    }
    out.push(best);
  });
  return out;
}

/** The names over a picture, each with a line to its part. Fills the picture's own box. */
export const PictureNames: React.FC<{ labels: readonly PictureLabel[] }> = ({ labels }) => {
  const at = placeNames(labels);
  return (
    <>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
        {labels.map((l, i) => <line key={l.name} x1={at[i].x} y1={at[i].y} x2={l.x} y2={l.y} stroke={l.color} strokeWidth={l.active ? 3 : 1.75} vectorEffect="non-scaling-stroke" />)}
      </svg>
      {labels.map((l, i) => (
        <React.Fragment key={l.name}>
          <span aria-hidden="true" className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-slate-950/60" style={{ left: `${l.x}%`, top: `${l.y}%`, backgroundColor: l.color }} />
          <span data-picture-label="" className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-950/75 px-2 py-0.5 text-xs font-semibold sm:text-sm ${l.active ? 'text-white' : 'text-slate-200'}`}
            style={{ left: `${at[i].x}%`, top: `${at[i].y}%`, ...(l.active ? { boxShadow: `0 0 0 1.5px ${l.color}` } : {}) }}>{l.name}</span>
        </React.Fragment>
      ))}
    </>
  );
};

/** A 16:9 lesson picture with names the app writes over it, each with a line to its part. `labels` come from `findParts`. */
export const LuminaLabeledPicture: React.FC<{ src: string; alt: string; labels: readonly PictureLabel[]; className?: string }> = ({ src, alt, labels, className = '' }) => (
  <div className={`relative aspect-video w-full ${className}`}>
    <img src={src} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
    <PictureNames labels={labels} />
  </div>
);
