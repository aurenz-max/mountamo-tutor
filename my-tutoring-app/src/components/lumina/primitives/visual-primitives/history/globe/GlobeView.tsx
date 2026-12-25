'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { geoContains, geoMercator, geoOrthographic, geoPath, geoRotation } from 'd3-geo';
import type { MultiPolygon } from 'geojson';
import { degreesApart, nameOf, placeOf, placesIn, type GlobeScope } from './atlas';
import { loadShapes, type GlobeShapes } from './shapes';
import { earthPainter, type EarthPainter } from './earthPainter';

/** Fills for neighbouring places, so no two that touch share one. A colour is not a name, so it gives nothing away. */
const FILLS = ['#f59e0b', '#22c55e', '#a855f7', '#38bdf8', '#f472b6', '#a3e635', '#fb7185', '#2dd4bf'];
/** A territory, or a place whose status is disputed: drawn in no country's colour. */
const PLAIN = '#94a3b8';
const CONTINENT_FILLS: Record<string, string> = { north_america: '#f59e0b', south_america: '#22c55e', europe: '#a855f7', africa: '#f97316',
  asia: '#ef4444', oceania: '#facc15', antarctica: '#e2e8f0' };
const GOLD = '#fde047';

/** Where the camera looks. `r`: degrees from the middle of the picture to its edge (90 shows the whole globe). */
export interface GlobeFrame { at: [number, number]; r: number; key: string }
export interface GlobePiece { id: string; color: string }

export interface GlobeViewProps {
  /** The places drawn with borders and taps. */
  scope: GlobeScope;
  frame: GlobeFrame;
  /** How strongly the scope's places are tinted, 0 to 1. None when a tint would show where a piece goes. */
  tint?: number;
  /** Which borders are drawn: all, none, or only dark gaps where `slots` are missing. */
  lines?: 'slots' | 'borders' | 'coast';
  slots?: readonly string[];
  /** Glowing gold: the place the ask is about. */
  lit?: readonly string[];
  /** A place's own colour, in place of its fill (the two places being compared). */
  colors?: Readonly<Record<string, string>>;
  /** Chosen so far (neighbors). */
  chosen?: readonly string[];
  /** Found earlier in the session: brighter, with a white edge. */
  found?: readonly string[];
  /** Places whose name is on the globe. */
  labels?: readonly string[];
  /** A pulsing ring on each. */
  rings?: readonly string[];
  flash?: { id: string; correct: boolean; key: string } | null;
  /** Puzzle pieces a finger can lift. One waits in the tray; one already on the globe can be lifted again. */
  pieces?: readonly GlobePiece[];
  /** Where each lifted piece lies now. Absent: in the tray. */
  laid?: Readonly<Record<string, [number, number]>>;
  disabled?: boolean;
  onTap?: (id: string | null, at: [number, number]) => void;
  onDrop?: (id: string, at: [number, number]) => void;
  /** Ids that get an unseen button, so a scripted run can choose a place as a finger would. */
  proxies?: readonly string[];
  className?: string;
  children?: React.ReactNode;
}

const clampLat = (v: number) => Math.max(-88, Math.min(88, v));
const wrap = (v: number) => ((v + 540) % 360) - 180;
const TAP_PX = 9;

/** The outline of a place moved so its centre lies at `to`, keeping its true size and staying upright. */
export function movedShape(geometry: MultiPolygon, from: [number, number], to: [number, number]): MultiPolygon {
  const lift = geoRotation([-from[0], -from[1]]), put = geoRotation([-to[0], -to[1]]);
  return { type: 'MultiPolygon', coordinates: geometry.coordinates.map(p => p.map(ring => ring.map(pt => put.invert!(lift(pt as [number, number]))))) };
}

function fillsFor(ids: readonly string[]): Map<string, string> {
  const out = new Map<string, string>();
  ids.forEach((id, i) => {
    if (CONTINENT_FILLS[id]) { out.set(id, CONTINENT_FILLS[id]); return; }
    if (!placeOf(id)?.ask) { out.set(id, PLAIN); return; }
    const taken = new Set((placeOf(id)?.near ?? []).map(n => out.get(n)));
    const start = i % 5;
    out.set(id, [...FILLS.slice(start), ...FILLS.slice(0, start)].find(f => !taken.has(f)) ?? FILLS[start]);
  });
  return out;
}

/** One place's outline, filling its box. */
export function PlaceOutline({ id, shapes, size, color, className }: { id: string; shapes: GlobeShapes | null; size: number; color: string; className?: string }) {
  const d = useMemo(() => {
    const f = shapes?.shape.get(id), p = placeOf(id);
    if (!f || !p) return '';
    const flat = geoOrthographic().rotate([-p.c[0], -p.c[1]]).clipAngle(90).precision(0.3);
    flat.fitExtent([[5, 5], [size - 5, size - 5]], f);
    return geoPath(flat)(f) ?? '';
  }, [id, shapes, size]);
  return <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className={className} aria-hidden="true">
    <path d={d} fill={color} stroke="#fff" strokeWidth={1.6} strokeLinejoin="round" /></svg>;
}

/** The flat wall map, with two places lit: how they look stretched on paper. */
export function WallMap({ ids, colors, className }: { ids: readonly string[]; colors: readonly string[]; className?: string }) {
  const shapes = useShapes();
  const { land, marks } = useMemo(() => {
    if (!shapes) return { land: '', marks: [] as string[] };
    const flat = geoPath(geoMercator().scale(300 / (2 * Math.PI)).translate([150, 126]).precision(0.3));
    return { land: ['north_america', 'south_america', 'europe', 'africa', 'asia', 'oceania', 'antarctica'].map(k => flat(shapes.shape.get(k)!) ?? '').join(''),
      marks: ids.map(id => flat(shapes.shape.get(id)!) ?? '') };
  }, [shapes, ids]);
  return <svg viewBox="0 0 300 216" className={className} role="img" aria-label="A flat wall map of the world with the two places lit">
    <rect width="300" height="216" fill="#14305c" />
    <path d={land} fill="#64748b" />
    {marks.map((d, i) => <path key={ids[i]} d={d} fill={colors[i]} stroke="#fff" strokeWidth={0.8} />)}
  </svg>;
}

export function useShapes(): GlobeShapes | null {
  const [shapes, setShapes] = useState<GlobeShapes | null>(null);
  useEffect(() => { let on = true; loadShapes().then(s => { if (on) setShapes(s); }).catch(e => console.warn('[WorldGlobe] outlines:', e)); return () => { on = false; }; }, []);
  return shapes;
}

/**
 * A globe a finger can spin. Earth is a photo from space (`earthPainter`); every border, name and puzzle piece is drawn
 * over it from true outlines, on the sphere, so a piece carried from the Arctic to the equator keeps its real size.
 * One finger spins, two fingers or the wheel zoom, a tap chooses, and the arrow keys with Enter do the same.
 */
export function GlobeView(props: GlobeViewProps) {
  const { scope, frame, pieces = [], laid = {}, disabled, proxies = [], className, children } = props;
  const shapes = useShapes();
  const box = useRef<HTMLDivElement>(null);
  const earthCanvas = useRef<HTMLCanvasElement>(null);
  const mapCanvas = useRef<HTMLCanvasElement>(null);
  const earth = useRef<EarthPainter | null>(null);
  const latest = useRef(props); latest.current = props;
  const cam = useRef({ lon: frame.at[0], lat: frame.at[1], r: frame.r });
  const size = useRef({ w: 0, h: 0, dpr: 1 });
  const raf = useRef(0);
  const fly = useRef<{ from: { lon: number; lat: number; r: number }; to: { lon: number; lat: number; r: number }; t0: number; ms: number } | null>(null);
  const spin = useRef({ x: 0, y: 0 });
  const [carried, setCarried] = useState<{ id: string; color: string; x: number; y: number; onGlobe: boolean } | null>(null);
  const held = useRef<{ id: string; color: string; x: number; y: number; at: [number, number] | null } | null>(null);
  const [failed, setFailed] = useState(false);

  const projection = useCallback(() => {
    const { w, h } = size.current, c = cam.current;
    return geoOrthographic().translate([w / 2, h / 2]).scale((Math.min(w, h) / 2 - 10) / Math.sin(Math.min(90, c.r) * Math.PI / 180))
      .rotate([-c.lon, -c.lat]).clipAngle(90).precision(0.6);
  }, []);

  /** Longitude and latitude under a point of the picture, or null in space. */
  const groundAt = useCallback((x: number, y: number): [number, number] | null => {
    const p = projection(), [cx, cy] = p.translate();
    return Math.hypot(x - cx, y - cy) > p.scale() ? null : p.invert!([x, y]) as [number, number];
  }, [projection]);

  const placeAt = useCallback((x: number, y: number): string | null => {
    const at = groundAt(x, y);
    if (!at || !shapes) return null;
    const list = placesIn(latest.current.scope), p = projection();
    // A small place wins a near miss, so an island does not need a perfect tap.
    const small = list.filter(q => q.r / 90 * p.scale() < 16 && degreesApart(q.c, at) < 90)
      .map(q => { const s = p(q.c)!; return { id: q.id, d: Math.hypot(s[0] - x, s[1] - y) }; }).filter(q => q.d < 14).sort((a, b) => a.d - b.d)[0];
    const hit = list.find(q => degreesApart(q.c, at) < 100 && geoContains(shapes.shape.get(q.id)!, at));
    if (hit || small) return (hit ?? small).id;
    // Land beside the lesson's places is still a place with a name, never "the ocean".
    const { kind, parent } = latest.current.scope;
    if (kind === 'continent' || !parent) return null;
    return placesIn({ kind: 'country', parent: null }).find(q => q.id !== parent && q.parent !== parent && degreesApart(q.c, at) < 100
      && geoContains(shapes.shape.get(q.id)!, at))?.id ?? null;
  }, [groundAt, projection, shapes]);

  // ── Drawing ──────────────────────────────────────────────────────────────────────────────────────
  const draw = useCallback(() => {
    const canvas = mapCanvas.current, ctx = canvas?.getContext('2d');
    const { w, h, dpr } = size.current;
    if (!canvas || !ctx || !w) return;
    const v = latest.current, p = projection(), path = geoPath(p, ctx), now = performance.now(), c = cam.current;
    const [cx, cy] = p.translate(), R = p.scale();
    earth.current?.paint({ x: cx * dpr, y: cy * dpr, r: R * dpr, lon: c.lon, lat: c.lat, px: dpr });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = 'round';
    if (!earth.current) { ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = '#14407a'; ctx.fill(); }
    if (!shapes) return;
    const seen = (at: [number, number], r = 0) => degreesApart([c.lon, c.lat], at) < Math.min(90, c.r * 1.5) + r;
    const shape = (id: string) => shapes.shape.get(id)!;
    const all = placesIn(v.scope), ids = all.filter(q => seen(q.c, q.r)).map(q => q.id);
    const fills = fillsFor(all.map(q => q.id));
    const lit = new Set(v.lit), found = new Set(v.found), chosen = new Set(v.chosen), slots = new Set(v.slots);
    const each = (list: Iterable<string>, paint: () => void) => { for (const id of Array.from(list)) { const f = shapes.shape.get(id); if (!f) continue; ctx.beginPath(); path(f); paint(); } };

    // Everything outside the lesson's places goes quiet.
    if (v.scope.parent || !earth.current) {
      ctx.beginPath(); path({ type: 'Sphere' }); for (const id of ids) path(shape(id));
      ctx.fillStyle = 'rgba(8,15,32,.5)'; ctx.fill('evenodd');
    }
    for (const id of ids) {
      const own = v.colors?.[id];
      const strong = !!own || lit.has(id) || chosen.has(id) || found.has(id);
      if (!v.tint && !strong && !slots.has(id)) continue;
      ctx.beginPath(); path(shape(id));
      if (slots.has(id)) { ctx.fillStyle = 'rgba(6,12,28,.8)'; ctx.fill(); continue; }
      ctx.globalAlpha = own ? 0.85 : lit.has(id) ? 0.92 : chosen.has(id) ? 0.85 : found.has(id) ? 0.82 : v.tint ?? 0;
      ctx.fillStyle = own ?? (lit.has(id) ? GOLD : fills.get(id)!); ctx.fill(); ctx.globalAlpha = 1;
    }
    if (v.lines !== 'coast') { ctx.beginPath(); path(shapes.borders(ids)); ctx.strokeStyle = 'rgba(255,255,255,.62)'; ctx.lineWidth = v.scope.kind === 'continent' ? 1.4 : 1; ctx.stroke(); }
    else { ctx.beginPath(); path(shapes.borders([v.scope.kind === 'state' ? v.scope.parent! : v.scope.parent ?? 'africa'])); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.4; ctx.stroke(); }
    each([...Array.from(found), ...Array.from(chosen)].filter(id => ids.includes(id)), () => { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2; ctx.stroke(); });
    each(Array.from(lit), () => { ctx.save(); ctx.shadowColor = GOLD; ctx.shadowBlur = 16 * dpr; ctx.strokeStyle = '#fff7c2'; ctx.lineWidth = 2.6; ctx.stroke(); ctx.restore(); });

    if (v.flash) each([v.flash.id], () => { ctx.fillStyle = v.flash!.correct ? 'rgba(255,255,255,.32)' : 'rgba(244,63,94,.75)'; ctx.fill(); });

    // Pieces lying on the globe, and the one being carried over it.
    const lying = (v.pieces ?? []).flatMap(q => (held.current?.id === q.id ? [] : v.laid?.[q.id] ? [{ ...q, at: v.laid[q.id], up: false }] : []));
    if (held.current?.at) lying.push({ id: held.current.id, color: held.current.color, at: held.current.at, up: true });
    for (const q of lying) {
      const from = placeOf(q.id)!.c;
      ctx.beginPath(); path(movedShape(shape(q.id).geometry, from, q.at));
      ctx.save();
      if (q.up) { ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 18 * dpr; ctx.shadowOffsetY = 8 * dpr; }
      ctx.globalAlpha = q.up ? 0.88 : 0.8; ctx.fillStyle = q.color; ctx.fill(); ctx.restore();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    }

    for (const id of v.rings ?? []) {
      const q = placeOf(id)!; if (!seen(q.c)) continue;
      const s = p(q.c); if (!s) continue;
      const beat = (Math.sin(now / 260) + 1) / 2;
      ctx.beginPath(); ctx.arc(s[0], s[1], Math.max(18, Math.min(60, q.r / 90 * R * 0.9)) + beat * 6, 0, 7);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.stroke();
    }

    // Names, the biggest first; one that would cover another waits until the camera is closer.
    const drawn: [number, number, number, number][] = [];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '700 15px Inter, system-ui, sans-serif';
    const names = [...(v.labels ?? [])].map(id => placeOf(id)!).filter(q => q && seen(q.c, -4))
      .sort((a, b) => Number(b.id === v.flash?.id) - Number(a.id === v.flash?.id) || b.km2 - a.km2);
    for (const q of names) {
      const s = p(q.c); if (!s) continue;
      const tw = ctx.measureText(q.name).width + 18, b: [number, number, number, number] = [s[0] - tw / 2, s[1] - 13, tw, 26];
      if (drawn.some(o => b[0] < o[0] + o[2] && o[0] < b[0] + b[2] && b[1] < o[1] + o[3] && o[1] < b[1] + b[3])) continue;
      drawn.push(b);
      ctx.beginPath(); ctx.roundRect(...b, 13); ctx.fillStyle = 'rgba(8,15,32,.86)'; ctx.fill();
      ctx.fillStyle = '#f8fafc'; ctx.fillText(q.name, s[0], s[1] + 1);
    }
  }, [projection, shapes]);

  /** Draw now, and keep drawing while something moves. */
  const wake = useCallback(() => {
    if (raf.current || typeof requestAnimationFrame === 'undefined') return;
    const tick = () => {
      raf.current = 0;
      let moving = false;
      const f = fly.current, c = cam.current;
      if (f) {
        const t = Math.min(1, (performance.now() - f.t0) / f.ms), e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
        c.lon = wrap(f.from.lon + wrap(f.to.lon - f.from.lon) * e); c.lat = f.from.lat + (f.to.lat - f.from.lat) * e;
        // Pull back a little on a long flight, so the child sees where the camera is going.
        const far = degreesApart([f.from.lon, f.from.lat], [f.to.lon, f.to.lat]);
        c.r = Math.min(90, f.from.r + (f.to.r - f.from.r) * e + Math.sin(Math.PI * e) * Math.min(35, far * 0.45));
        if (t >= 1) fly.current = null; else moving = true;
      } else if (Math.hypot(spin.current.x, spin.current.y) > 0.02) {
        c.lon = wrap(c.lon - spin.current.x); c.lat = clampLat(c.lat + spin.current.y);
        spin.current.x *= 0.94; spin.current.y *= 0.94; moving = true;
      }
      if (held.current && edgePush()) moving = true;
      if (latest.current.rings?.length) moving = true;
      draw();
      if (moving) wake();
    };
    raf.current = requestAnimationFrame(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw]);

  /** A piece carried to the rim turns the globe under it, so the far side can be reached without letting go. */
  function edgePush(): boolean {
    const g = held.current; if (!g) return false;
    const p = projection(), [cx, cy] = p.translate(), rim = Math.min(p.scale(), Math.min(size.current.w, size.current.h) / 2);
    const dx = g.x - cx, dy = g.y - cy, d = Math.hypot(dx, dy);
    if (d < rim * 0.88 || d > rim * 1.12) return false;
    const speed = 1.5 * Math.min(1, cam.current.r / 60);
    cam.current.lon = wrap(cam.current.lon + dx / d * speed); cam.current.lat = clampLat(cam.current.lat - dy / d * speed);
    g.at = groundAt(g.x, g.y);
    return true;
  }

  useEffect(() => {
    const el = box.current; if (!el) return;
    if (earthCanvas.current && !earth.current) { try { earth.current = earthPainter(earthCanvas.current, () => wake()); } catch { earth.current = null; } }
    const fit = () => {
      const w = el.clientWidth, h = el.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      size.current = { w, h, dpr };
      for (const c of [earthCanvas.current, mapCanvas.current]) if (c) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      draw();
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, [draw, wake]);
  useEffect(() => () => { cancelAnimationFrame(raf.current); raf.current = 0; earth.current?.dispose(); earth.current = null; }, []);
  useEffect(() => { loadShapes().catch(() => setFailed(true)); }, []);
  // Every prop is something drawn.
  useEffect(() => { wake(); });

  const flyTo = useCallback((lon: number, lat: number, r: number, ms = 1300) => {
    spin.current = { x: 0, y: 0 };
    const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm || !size.current.w) { cam.current = { lon, lat, r }; draw(); return; }
    fly.current = { from: { ...cam.current }, to: { lon, lat, r }, t0: performance.now(), ms };
    wake();
  }, [draw, wake]);
  useEffect(() => { flyTo(frame.at[0], clampLat(frame.at[1]), frame.r); }, [frame.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const zoom = useCallback((k: number, ms = 0) => {
    const r = Math.max(3, Math.min(90, cam.current.r * k));
    if (ms) flyTo(cam.current.lon, cam.current.lat, r, ms); else { fly.current = null; cam.current.r = r; wake(); }
  }, [flyTo, wake]);

  // The page must not scroll while a finger or the wheel is on the globe (React's own wheel listener is passive).
  useEffect(() => {
    const el = box.current; if (!el) return;
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [zoom]);

  // ── Fingers ──────────────────────────────────────────────────────────────────────────────────────
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const movedAt = useRef(0);
  const press = useRef<{ x: number; y: number; moved: boolean; t: number } | null>(null);
  const local = (e: { clientX: number; clientY: number }) => { const b = box.current!.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };

  const lift = (piece: GlobePiece, e: React.PointerEvent) => {
    if (disabled) return;
    e.preventDefault(); e.stopPropagation();
    const start = local(e);
    const update = (x: number, y: number) => {
      const at = groundAt(x, y);
      held.current = { ...piece, x, y, at };
      setCarried({ ...piece, x, y, onGlobe: !!at });
      wake();
    };
    update(start.x, start.y);
    let moved = false;
    const id = e.pointerId;
    const move = (ev: PointerEvent) => { if (ev.pointerId !== id) return; const q = local(ev); if (Math.hypot(q.x - start.x, q.y - start.y) > TAP_PX) moved = true; update(q.x, q.y); };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end);
      const at = held.current?.at ?? null;
      held.current = null; setCarried(null); wake();
      if (ev.type === 'pointerup' && moved && at) latest.current.onDrop?.(piece.id, at);
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  };

  const down = (e: React.PointerEvent) => {
    const q = local(e);
    // A piece already on the globe is lifted by its own land.
    if (shapes && !disabled) {
      const at = groundAt(q.x, q.y);
      const on = at && pieces.find(pc => laid[pc.id] && geoContains(movedShape(shapes.shape.get(pc.id)!.geometry, placeOf(pc.id)!.c, laid[pc.id]), at));
      if (on) { lift(on, e); return; }
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
    fly.current = null; spin.current = { x: 0, y: 0 };
    fingers.current.set(e.pointerId, q);
    press.current = fingers.current.size === 1 ? { ...q, moved: false, t: performance.now() } : null;
  };
  const move = (e: React.PointerEvent) => {
    const was = fingers.current.get(e.pointerId); if (!was) return;
    const q = local(e);
    if (fingers.current.size === 2) {
      const other = Array.from(fingers.current.entries()).find(([id]) => id !== e.pointerId)![1];
      const d0 = Math.hypot(was.x - other.x, was.y - other.y), d1 = Math.hypot(q.x - other.x, q.y - other.y);
      if (d0 > 0 && d1 > 0) zoom(d0 / d1);
      fingers.current.set(e.pointerId, q); return;
    }
    if (press.current && !press.current.moved) {
      if (Math.hypot(q.x - press.current.x, q.y - press.current.y) < TAP_PX) return;
      press.current.moved = true;
    }
    const k = 180 / Math.PI / projection().scale(), dx = (q.x - was.x) * k / Math.max(0.35, Math.cos(cam.current.lat * Math.PI / 180)), dy = (q.y - was.y) * k;
    cam.current.lon = wrap(cam.current.lon - dx); cam.current.lat = clampLat(cam.current.lat + dy);
    // The glide after a flick: at most a sixth of the view, and none after the finger has rested.
    const most = Math.min(90, cam.current.r) / 100;
    spin.current = { x: Math.max(-most, Math.min(most, dx * 0.4)), y: Math.max(-most, Math.min(most, dy * 0.4)) };
    movedAt.current = performance.now();
    fingers.current.set(e.pointerId, q);
    draw();
  };
  const up = (e: React.PointerEvent) => {
    if (!fingers.current.delete(e.pointerId)) return;
    const was = press.current; press.current = null;
    if (e.type === 'pointercancel' || !was) return;
    if (was.moved) { if (performance.now() - movedAt.current > 60) spin.current = { x: 0, y: 0 }; wake(); return; }
    spin.current = { x: 0, y: 0 };
    const at = groundAt(was.x, was.y);
    if (at && shapes && !disabled) latest.current.onTap?.(placeAt(was.x, was.y), at);
  };
  const key = (e: React.KeyboardEvent) => {
    const step = cam.current.r / 6, turn: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (turn[e.key]) { e.preventDefault(); fly.current = null; cam.current.lon = wrap(cam.current.lon + turn[e.key][0]); cam.current.lat = clampLat(cam.current.lat + turn[e.key][1]); wake(); }
    else if (e.key === '+' || e.key === '=') zoom(0.8, 200);
    else if (e.key === '-') zoom(1.25, 200);
    else if (e.key === 'Enter' && !disabled && shapes && e.target === e.currentTarget) { const { w, h } = size.current; latest.current.onTap?.(placeAt(w / 2, h / 2), [cam.current.lon, cam.current.lat]); }
  };

  const inTray = pieces.filter(p => !laid[p.id] && carried?.id !== p.id);
  return (
    <div className={`relative select-none overflow-hidden rounded-2xl border border-white/10 bg-[#0b1224] ${className ?? ''}`}>
      <div ref={box} data-world-globe={shapes ? 'ready' : 'loading'} tabIndex={0} role="application"
        aria-label="A globe. Drag or use the arrow keys to spin it. Tap a place, or press Enter to choose the place in the middle."
        className="absolute inset-0 cursor-grab touch-none outline-none focus-visible:ring-2 focus-visible:ring-blue-400 active:cursor-grabbing"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
        <canvas ref={earthCanvas} className="absolute inset-0 h-full w-full" />
        <canvas ref={mapCanvas} className="absolute inset-0 h-full w-full" />
      </div>
      {failed && <p className="absolute inset-x-6 top-1/2 text-center text-slate-200">The map did not load. Check the connection and open this again.</p>}
      <div className="absolute right-3 top-3 flex flex-col gap-2">
        {([['Zoom in', '+', () => zoom(0.7, 300)], ['Zoom out', '−', () => zoom(1.45, 300)], ['Back to the start', '⌂', () => flyTo(frame.at[0], clampLat(frame.at[1]), frame.r, 900)]] as const).map(([label, sign, go]) => (
          <button key={label} type="button" aria-label={label} onClick={go}
            className="h-11 w-11 rounded-full border border-white/20 bg-slate-900/80 text-2xl leading-none text-slate-100 hover:bg-slate-800">{sign}</button>))}
      </div>
      {inTray.length > 0 && (
        <div className="absolute bottom-3 left-3 flex flex-col gap-2">
          {inTray.map(p => (
            <div key={p.id} role="img" aria-label={`The ${nameOf(p.id)} piece`} data-globe-piece={p.id} onPointerDown={e => lift(p, e)}
              className={`touch-none rounded-2xl border border-white/20 bg-slate-900/85 p-2 text-center ${disabled ? 'opacity-50' : 'cursor-grab'}`}>
              <PlaceOutline id={p.id} shapes={shapes} size={96} color={p.color} className="mx-auto" />
              <span className="block max-w-[110px] text-sm font-semibold text-slate-100">{nameOf(p.id)}</span>
            </div>))}
        </div>
      )}
      {carried && !carried.onGlobe && (
        <div className="pointer-events-none absolute" style={{ left: carried.x - 48, top: carried.y - 48 }}><PlaceOutline id={carried.id} shapes={shapes} size={96} color={carried.color} /></div>
      )}
      {children}
      {/* Unseen and out of the tab order: a scripted run chooses a place here the way a finger does on the canvas. */}
      <div hidden aria-hidden="true">
        {proxies.map(id => <button key={id} type="button" tabIndex={-1} data-pip-object={`place-${id}`} disabled={disabled}
          onClick={() => latest.current.onTap?.(id, placeOf(id)!.c)} />)}
      </div>
    </div>
  );
}
