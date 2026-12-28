'use client';
/**
 * The lesson director on the lesson page. It asks the director (`/api/lumina/director`) to plan the lesson once, then
 * runs the plan (`service/director/runner.ts`): it moves the page, rings a part of the picture while Pip teaches it,
 * judges the child's tap in code, sends Pip each line to say, and asks the director what to do when the child speaks.
 * Pip says only these lines: the session was opened in director mode (backend `director_voice`).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLuminaAIContext } from '@/contexts/LuminaAIContext';
import { useEvaluationContext } from '../../evaluation';
import { getPrimitive } from '../../config/primitiveRegistry';
import type { OrderedComponent } from '../../types';
import { isSectionDone } from '../../utils/sectionDone';
import { directorActivities } from '../../service/director/lessonActivities';
import { startRunner, step, type RunnerAction, type RunnerEvent } from '../../service/director/runner';
import type { DirectorMove, LessonPlan } from '../../service/director/plan';
import type { PartBox } from '../../service/director/partBoxes';
import { directorGoTo } from './goTo';
import { BRIEF_START_EVENT, BRIEF_WONDER_EVENT } from '../../primitives/curatorBriefWorkspace';

/** The director runs pre-reader lessons unless switched off: `?director=off` or localStorage `lumina.director=off`. */
export function directorWanted(): boolean {
  if (typeof window === 'undefined') return false;
  if (process.env.NEXT_PUBLIC_LUMINA_DIRECTOR === 'off') return false;
  if (new URLSearchParams(window.location.search).get('director') === 'off') return false;
  try { return window.localStorage.getItem('lumina.director') !== 'off'; } catch { return true; }
}

/** If Pip's voice never starts for a line, the lesson goes on after this long. */
const NO_VOICE_MS = 8000;
/** Her audio can pause between pieces of one line: she is done when it has been quiet this long. */
const QUIET_MS = 700;
const PICTURE_WAIT_MS = 5000;
/** The page must rest on an activity this long before the lesson follows the child there. */
const SHOWN_SETTLE_MS = 1200;
/** After the director moves the page, ignore what the page passes for this long. */
const MOVE_SETTLE_MS = 2500;

/** The biggest picture in an activity. */
function pictureOf(activityId: string): HTMLImageElement | null {
  const root = Array.from(document.querySelectorAll<HTMLElement>('[data-primitive-instance-id]')).find(e => e.dataset.primitiveInstanceId === activityId);
  if (!root) return null;
  let best: HTMLImageElement | null = null;
  let bestArea = 120 * 120;
  root.querySelectorAll('img').forEach(img => {
    const r = img.getBoundingClientRect();
    const area = r.width * r.height;
    if (img.complete && img.naturalWidth > 0 && area > bestArea) { best = img; bestArea = area; }
  });
  return best;
}

/** Where the image itself is drawn inside its element (object-fit contain leaves bars). */
function drawnRect(img: HTMLImageElement): DOMRect {
  const r = img.getBoundingClientRect();
  const fit = getComputedStyle(img).objectFit;
  if (fit !== 'contain' || !img.naturalWidth || !img.naturalHeight) return r;
  const scale = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  return new DOMRect(r.left + (r.width - w) / 2, r.top + (r.height - h) / 2, w, h);
}

async function pictureData(img: HTMLImageElement): Promise<string | null> {
  const draw = (source: CanvasImageSource, w: number, h: number) => {
    const scale = Math.min(1, 768 / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  };
  try { return draw(img, img.naturalWidth, img.naturalHeight); } catch { /* a picture from another site: read its bytes */ }
  try {
    const blob = await (await fetch(img.currentSrc || img.src)).blob();
    const bitmap = await createImageBitmap(blob);
    return draw(bitmap, bitmap.width, bitmap.height);
  } catch {
    return null;
  }
}

async function post<T>(url: string, body: unknown): Promise<T | null> {
  try {
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

/** A plan made in code when the director cannot plan: Pip names each activity and the child plays. */
function plainPlan(activities: { id: string; title: string }[]): LessonPlan {
  return { hello: '', activities: activities.map(a => ({ activityId: a.id, open: `Let's look at ${a.title}.`, points: [], handOver: '' })), bye: 'You did it! Great work today.' };
}

interface Ring { activityId: string; box: PartBox }

export const LessonDirector: React.FC<{ sections: OrderedComponent[]; topic: string; gradeLevel: string }> = ({ sections, topic, gradeLevel }) => {
  const ai = useLuminaAIContext();
  const evaluation = useEvaluationContext();
  const activities = useMemo(
    () => directorActivities(
      sections.filter(c => c.audience !== 'caregiver' && Boolean(getPrimitive(c.componentId)?.component)),
      kind => Boolean(getPrimitive(kind as OrderedComponent['componentId'])?.supportsEvaluation),
    ),
    [sections],
  );

  const aiRef = useRef(ai); aiRef.current = ai;
  const stateRef = useRef(startRunner(activities));
  const recentRef = useRef<string[]>([]);
  const movedAt = useRef(0);
  const [ring, setRing] = useState<Ring | null>(null);
  const speech = useRef({ waiting: false, sentAt: 0, heard: false, quiet: 0 as ReturnType<typeof setTimeout> | 0, noVoice: 0 as ReturnType<typeof setTimeout> | 0 });

  /** One step of the director, into the session log (backend `director-*` events). */
  const log = (event: string, fields: Record<string, unknown> = {}) =>
    aiRef.current.sendActivityMessage({ type: 'director_event', event, activityId: currentActivity(), phase: stateRef.current.phase, ...fields });
  const remember = (line: string) => { recentRef.current = [...recentRef.current, line].slice(-8); };
  const currentActivity = () => stateRef.current.plan?.activities[stateRef.current.index]?.activityId ?? null;

  const dispatchRef = useRef<(e: RunnerEvent) => void>(() => {});
  const spoken = useCallback((how: 'voice' | 'no-voice' = 'voice') => {
    const s = speech.current;
    if (!s.waiting) return;
    s.waiting = false;
    log('spoken', { how, ms: Date.now() - s.sentAt });
    if (s.noVoice) clearTimeout(s.noVoice);
    dispatchRef.current({ on: 'spoken' });
  }, []);

  const act = useCallback((a: RunnerAction) => {
    switch (a.do) {
      case 'say': {
        if (!a.line.trim()) { setTimeout(() => dispatchRef.current({ on: 'spoken' }), 0); return; }
        remember(`Pip: ${a.line}`);
        const s = speech.current;
        s.waiting = true; s.sentAt = Date.now(); s.heard = false;
        if (s.noVoice) clearTimeout(s.noVoice);
        s.noVoice = setTimeout(() => { if (!speech.current.heard) spoken('no-voice'); }, NO_VOICE_MS);
        log('say', { line: a.line });
        aiRef.current.sendText('(the lesson director\'s line)', { say: a.line });
        return;
      }
      case 'goTo':
        movedAt.current = Date.now();
        log('go-to', { to: a.activityId });
        directorGoTo(a.activityId);
        return;
      case 'ring':
        log('ring', { part: a.part?.name ?? null });
        setRing(a.part ? { activityId: currentActivity() ?? '', box: a.part } : null);
        return;
      case 'findParts': {
        void (async () => {
          const t0 = Date.now();
          const until = t0 + PICTURE_WAIT_MS;
          let img = pictureOf(a.activityId);
          while (!img && Date.now() < until) { await new Promise(r => setTimeout(r, 300)); img = pictureOf(a.activityId); }
          const image = img ? await pictureData(img) : null;
          const reply = image ? await post<{ parts?: PartBox[] }>('/api/lumina/picture-parts', { image, names: a.names }) : null;
          const boxes = reply?.parts ?? [];
          log('parts', { for: a.activityId, asked: a.names, found: boxes.map(b => b.name), picture: Boolean(img), sent: Boolean(image), ms: Date.now() - t0 });
          dispatchRef.current({ on: 'parts', activityId: a.activityId, boxes });
        })();
        return;
      }
      case 'askMove': {
        const activityId = currentActivity();
        if (!activityId) return;
        const t0 = Date.now();
        void post<{ result: DirectorMove | null; why?: string; usd?: number }>('/api/lumina/director', {
          kind: 'move', topic, activities, activityId, ...(a.waiting ? { waiting: a.waiting } : {}), recent: recentRef.current, said: a.said,
          ...(a.pickedWonder ? { pickedWonder: a.pickedWonder } : {}),
        }).then(reply => {
          const move = reply?.result ?? null;
          log('move', { said: a.said, picked: a.pickedWonder ?? null, waiting: a.waiting?.ask ?? null, move: move?.move ?? null, say: move?.say ?? null, to: move && 'activityId' in move ? move.activityId : null,
            why: move?.why ?? reply?.why ?? 'no reply', usd: reply?.usd ?? null, ms: Date.now() - t0 });
          dispatchRef.current({ on: 'move', move });
        });
        return;
      }
      case 'finished':
        log('finished');
        return;
    }
  }, [activities, spoken, topic]);

  dispatchRef.current = (e: RunnerEvent) => {
    const [next, actions] = step(stateRef.current, e);
    stateRef.current = next;
    actions.forEach(act);
  };

  // Plan once; a quick hello covers the seconds the plan takes.
  const planRef = useRef<LessonPlan | null>(null);
  const planLog = useRef<Record<string, unknown> | null>(null);
  const helloSaid = useRef(false);
  const started = useRef(false);
  useEffect(() => {
    let live = true;
    const t0 = Date.now();
    void post<{ result: LessonPlan | null; why?: string; usd?: number }>('/api/lumina/director', { kind: 'prepare', topic, gradeLevel, activities }).then(reply => {
      if (!live) return;
      planRef.current = reply?.result ?? plainPlan(activities);
      planLog.current = { plan: planRef.current, made: reply?.result ? 'director' : `plain (${reply?.why ?? 'no reply'})`, usd: reply?.usd ?? null, ms: Date.now() - t0 };
      if (aiRef.current.isConnected) log('plan', planLog.current);
      if (aiRef.current.isConnected) begin();
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const begin = () => {
    const plan = planRef.current;
    if (!plan || started.current) return;
    started.current = true;
    // A line still being said finishes first: the plan's opening waits for it.
    const go = () => dispatchRef.current({ on: 'plan', plan: helloSaid.current ? { ...plan, hello: '' } : plan });
    if (speech.current.waiting) {
      const wait = setInterval(() => { if (!speech.current.waiting) { clearInterval(wait); go(); } }, 200);
    } else go();
  };
  useEffect(() => {
    if (!ai.isConnected) return;
    if (planLog.current && !started.current) log('plan', planLog.current);
    if (!helloSaid.current && !planRef.current) {
      helloSaid.current = true;
      act({ do: 'say', line: `Hi, I'm Pip! Today we're learning about ${topic}.` });
    }
    begin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ai.isConnected]);

  // Pip finished a line when her audio has been quiet for a moment after it started.
  useEffect(() => {
    const s = speech.current;
    if (ai.isAudioPlaying) {
      if (s.waiting) s.heard = true;
      if (s.quiet) { clearTimeout(s.quiet); s.quiet = 0; }
      return;
    }
    if (s.waiting && s.heard) s.quiet = setTimeout(() => { s.quiet = 0; spoken(); }, QUIET_MS);
  }, [ai.isAudioPlaying, spoken]);

  // The page the child sees.
  // The scrolling page names every activity it scrolls past, the director's own scroll too: the lesson follows the child
  // only to an activity the page has settled on, and not while its own move is still scrolling.
  useEffect(() => {
    const id = ai.activePrimitiveId;
    if (!id) return;
    const settle = setTimeout(() => {
      if (Date.now() - movedAt.current < MOVE_SETTLE_MS) return;
      log('shown', { shown: id });
      dispatchRef.current({ on: 'shown', activityId: id });
    }, SHOWN_SETTLE_MS);
    return () => clearTimeout(settle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ai.activePrimitiveId]);

  // An activity's own task done.
  const reported = useRef(new Set<string>());
  useEffect(() => {
    const ids = new Set((evaluation?.finishedResults ?? []).map(r => r.instanceId));
    for (const section of sections) {
      if (!reported.current.has(section.instanceId) && isSectionDone(section, ids)) {
        reported.current.add(section.instanceId);
        log('task-done', { done: section.instanceId });
        dispatchRef.current({ on: 'taskDone', activityId: section.instanceId });
      }
    }
  }, [evaluation?.finishedResults, sections]);

  // An "I wonder" card tapped, or Start pressed, on the lesson's opening.
  useEffect(() => {
    const onWonder = (e: Event) => {
      const d = (e as CustomEvent<{ instanceId?: string; text?: string }>).detail;
      if (!d?.instanceId || !d.text) return;
      remember(`Child tapped the card: ${d.text}`);
      log('picked', { wonder: d.text });
      dispatchRef.current({ on: 'picked', activityId: d.instanceId, text: d.text });
    };
    const onStart = (e: Event) => {
      const id = (e as CustomEvent<{ instanceId?: string }>).detail?.instanceId;
      if (id) dispatchRef.current({ on: 'taskDone', activityId: id });
    };
    window.addEventListener(BRIEF_WONDER_EVENT, onWonder);
    window.addEventListener(BRIEF_START_EVENT, onStart);
    return () => { window.removeEventListener(BRIEF_WONDER_EVENT, onWonder); window.removeEventListener(BRIEF_START_EVENT, onStart); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // What the child says.
  useEffect(() => ai.subscribeLearnerWords(text => { remember(`Child: ${text}`); dispatchRef.current({ on: 'said', text }); }), [ai]);

  // Taps on the picture: judged in code, never blocked (the activity gets the same tap).
  useEffect(() => {
    const onTap = (e: PointerEvent) => {
      const activityId = currentActivity();
      if (!activityId) return;
      const img = pictureOf(activityId);
      if (!img) return;
      const r = drawnRect(img);
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      if (x < 0 || x > 1 || y < 0 || y > 1) return;
      const before = stateRef.current;
      dispatchRef.current({ on: 'tap', activityId, x, y });
      const after = stateRef.current;
      const judged = after !== before && after.phase === 'answer';
      log('tap', { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, asked: before.plan?.activities[before.index]?.points[before.point]?.part ?? null,
        judged: judged ? (after.after === 'nextPoint' ? 'right' : 'miss') : 'not asking' });
    };
    document.addEventListener('pointerdown', onTap, true);
    return () => document.removeEventListener('pointerdown', onTap, true);
  }, []);

  return ring ? <PartRing ring={ring} /> : null;
};

/** A soft glowing ring over the part Pip is talking about. It never takes a tap. */
const PartRing: React.FC<{ ring: Ring }> = ({ ring }) => {
  const [rect, setRect] = useState<DOMRect | null>(null);
  useEffect(() => {
    let frame = 0;
    const place = () => {
      const img = pictureOf(ring.activityId);
      setRect(prev => {
        if (!img) return null;
        const r = drawnRect(img);
        const next = new DOMRect(r.left + ring.box.x * r.width, r.top + ring.box.y * r.height, ring.box.w * r.width, ring.box.h * r.height);
        return prev && prev.x === next.x && prev.y === next.y && prev.width === next.width && prev.height === next.height ? prev : next;
      });
      frame = requestAnimationFrame(place);
    };
    place();
    return () => cancelAnimationFrame(frame);
  }, [ring]);
  if (!rect) return null;
  const pad = 6;
  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-[60] rounded-2xl border-4 border-cyan-300 shadow-[0_0_24px_6px_rgba(103,232,249,0.55)] animate-pulse"
      style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }}
    />,
    document.body,
  );
};
