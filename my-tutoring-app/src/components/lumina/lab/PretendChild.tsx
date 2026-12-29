'use client';
/**
 * Dev labs only: the pretend child's hands and ears in the page. `scripts/pretend-child.mjs` drives it.
 *
 * What it gives the driver, on `window.__pretendChild`:
 *   - `state()`: what is open now (activity, item, phase, tries, whether Pip is talking), read from the runtime's own snapshot.
 *   - `act('right' | 'wrong')`: answers the open item as a child would, with the activity's own journey row
 *     (`liveJourneySpec.ts`, the same row the free journey sweep plays), as real clicks and typing on this page.
 *     A spoken answer comes back as text for the driver to say through the stand-in microphone box.
 *   - `log`: what happened, with times: Pip's lines (start and end), the child's turns, and every change of the runtime's
 *     item, phase and tries. `scripts/lesson-scorecard.mjs` scores it.
 *
 * Nothing here judges: the activity and the runtime do, exactly as for a real child. No activity is named here either;
 * an activity the child cannot play shows up in the log as `cannot-play` with the reason, which is the contract gap.
 */
import { useEffect, useRef } from 'react';
import { useLuminaAIContext } from '@/contexts/LuminaAIContext';
import { useLessonWorkspace } from '../components/live-activity/LessonWorkspace';
import { LIVE_JOURNEYS, type DriverInput, type JourneyContext } from '../components/live-activity/liveJourneySpec';
import type { RuntimeSnapshot } from '../components/live-activity/runtime/contract';
import { setHarnessRhyme } from '../components/live-activity/harnessWords';

type LogRow = Record<string, unknown> & { t: number; event: string };
type Section = { instanceId: string; componentId?: string; data?: Record<string, any> };

const T0 = typeof performance !== 'undefined' ? performance.timeOrigin : Date.now();
const now = () => Date.now() - T0;

/** The element is on screen for the child: not inside an inert (leaving) board layer, and drawn. */
const shown = (el: Element | null | undefined): el is HTMLElement | SVGElement => !!el && (el instanceof HTMLElement || el instanceof SVGElement) && !el.closest('[inert]')
  && el.checkVisibility?.({ visibilityProperty: true, opacityProperty: false }) !== false;
const scope = (instanceId: string | null): ParentNode => {
  const boards = instanceId ? Array.from(document.querySelectorAll(`[data-piece="${CSS.escape(instanceId)}"], [data-instance-id="${CSS.escape(instanceId)}"]`)).filter(shown) : [];
  return boards[0] ?? document;
};
const words = (b: Element) => { const c = b.cloneNode(true) as Element; c.querySelectorAll('[role="img"], [aria-hidden="true"]').forEach(n => n.remove()); return (c.textContent ?? '').trim(); };

/** One journey input as real events on this page. Returns the words to say for a spoken answer. */
function perform(root: ParentNode, a: DriverInput, taps: Array<{ x: number; y: number }>): { said?: string; skipped?: string; strokes?: Array<Array<{ x: number; y: number }>> } {
  const buttons = () => Array.from(root.querySelectorAll('button')).filter(shown);
  // The driver clicks with the real mouse at this point, so whatever covers the target on screen gets the tap, as for a child.
  const click = (el: HTMLElement | SVGElement) => {
    el.scrollIntoView({ block: 'center', inline: 'center' });
    const r = el.getBoundingClientRect();
    taps.push({ x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) });
  };
  if (a.type === 'answer') return { said: a.text };
  if (a.type === 'check' || a.type === 'give') {
    const b = buttons().find(x => (a.type === 'check' ? /check/i : /give them to me/i).test(x.textContent ?? '') && !x.disabled);
    if (!b) throw new Error(`no enabled ${a.type} button`);
    click(b); return {};
  }
  if (a.type === 'choose') {
    // A canvas that checks itself once the goal is met (preschool, and every auto-check canvas) shows no Check at all:
    // the step is done by the goal, not by a press.
    if (/^check$/i.test(a.label) && !buttons().some(x => /^check$/i.test((x.textContent ?? '').trim()))) return { skipped: 'auto-check' };
    const b = buttons().find(x => ((x.textContent ?? '').trim() === a.label || words(x) === a.label || x.getAttribute('aria-label') === a.label) && !x.disabled);
    if (!b) throw new Error(`no enabled button "${a.label}"`);
    click(b); return {};
  }
  if (a.type === 'touch') {
    const el = a.target ? Array.from(root.querySelectorAll(`[data-pip-object="${CSS.escape(a.target)}"]`)).find(shown)
      : Array.from(root.querySelectorAll('[data-pip-object^="object-"]')).filter(shown)[a.index ?? 0];
    if (!shown(el)) throw new Error(`no object ${a.target ?? a.index} on screen`);
    click(el); return {};
  }
  if (a.type === 'write') {
    const input = Array.from(root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')).find(i => i.getAttribute('aria-label') === a.label && shown(i));
    if (!input || input.disabled) throw new Error(`no enabled input "${a.label}"`);
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value')?.set;
    setter?.call(input, a.text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return {};
  }
  if (a.type === 'draw') {
    // Strokes go to the driver in screen points, drawn with the real mouse: on an SVG (the letter workshop's paper) from its
    // viewBox, on a canvas from its pixels.
    if (a.target) {
      const svg = Array.from(root.querySelectorAll(`[data-pip-object="${CSS.escape(a.target)}"]`)).find(shown) as SVGSVGElement | undefined;
      const m = svg?.getScreenCTM?.();
      if (!svg || !m) throw new Error(`no ${a.target} to draw on`);
      svg.scrollIntoView({ block: 'center' });
      const m2 = svg.getScreenCTM()!;
      return { strokes: a.strokes.map(st => st.map(p => { const q = new DOMPoint(p.x, p.y).matrixTransform(m2); return { x: Math.round(q.x), y: Math.round(q.y) }; })) };
    }
    const canvas = (root.querySelector('canvas[data-pip-object="canvas"]') ?? root.querySelector('canvas')) as HTMLCanvasElement | null;
    if (!canvas) throw new Error('no canvas to draw on');
    canvas.scrollIntoView({ block: 'center' });
    const r = canvas.getBoundingClientRect();
    return { strokes: a.strokes.map(st => st.map(p => ({ x: Math.round(r.left + p.x * r.width / canvas.width), y: Math.round(r.top + p.y * r.height / canvas.height) }))) };
  }
  // A canvas page runs in its own frame: the driver plays it from outside (it can reach the frame); a number line
  // placement needs coordinates this page does not publish yet.
  return { skipped: a.type };
}

export function PretendChild({ sections }: { sections: Section[] }) {
  const host = useLessonWorkspace();
  const ai = useLuminaAIContext() as unknown as { isAudioPlaying?: boolean; conversation?: Array<{ role: string; content: string; timestamp: number; host?: boolean }> };
  const log = useRef<LogRow[]>([]);
  const push = (event: string, rest: Record<string, unknown> = {}) => { log.current.push({ t: now(), event, ...rest }); };
  const sectionsRef = useRef(sections); sectionsRef.current = sections;
  const talking = useRef(false);
  const lastPipEnd = useRef(0);
  const planned = useRef<{ root: ParentNode; inputs: DriverInput[]; primitiveId: string; itemId: string } | null>(null);

  // A real rhyme to say where an open spoken answer has no code-owned word (rhyme-studio production, collection).
  // The lexicon is server-only, so the lab asks its dev route for the kindergarten rhymes once.
  useEffect(() => {
    let live = true;
    void fetch('/api/lumina/lab/rhymes').then(r => (r.ok ? r.json() : {})).then((byWord: Record<string, string[]>) => {
      if (!live) return;
      setHarnessRhyme((word, used) => {
        const skip = new Set(used.map(w => w.toLowerCase()));
        return (byWord[word.trim().toLowerCase()] ?? []).find(w => !skip.has(w)) ?? null;
      });
    }).catch(() => {}).finally(() => { if (live) (window as { __pretendChildWords?: boolean }).__pretendChildWords = true; });
    return () => { live = false; setHarnessRhyme(null); };
  }, []);
  // Pip's voice: when a line starts and ends (the stand-in plays it for as long as she would take to say it).
  useEffect(() => {
    const playing = !!ai.isAudioPlaying;
    if (playing === talking.current) return;
    talking.current = playing;
    if (!playing) lastPipEnd.current = now();
    push(playing ? 'pip-start' : 'pip-end');
  }, [ai.isAudioPlaying]);
  // Her words and the child's, as the session's conversation keeps them. Lines the app sent (`host`) are kept apart.
  const seen = useRef(0);
  useEffect(() => {
    const list = ai.conversation ?? [];
    for (const m of list.slice(seen.current)) {
      if (m.role === 'assistant') push('pip-line', { text: m.content });
      else push(m.host ? 'host-line' : 'child-line', { text: m.content });
    }
    seen.current = list.length;
  }, [ai.conversation]);

  // The runtime: every change of activity, item, phase, tries and status.
  useEffect(() => {
    if (!host) return;
    let last = '';
    const read = () => {
      const s: RuntimeSnapshot = host.runtime.getSnapshot();
      const w = s.task?.workspace;
      const view = { instanceId: s.instanceId, primitiveId: s.primitiveId, evalMode: s.evalMode, status: s.status, itemId: s.task?.itemId ?? null,
        phase: s.task?.phase ?? null, task: s.task?.task ?? null, tries: w?.attempts.length ?? 0, completed: !!s.task?.completed,
        last: w?.attempts.at(-1) ? { correct: w.attempts.at(-1)!.correct, response: w.attempts.at(-1)!.response, source: w.attempts.at(-1)!.source, assisted: w.attempts.at(-1)!.assisted } : null,
        expectedAnswer: w?.expectedAnswer ?? null, support: s.task?.support.level ?? 0 };
      const key = JSON.stringify(view);
      if (key !== last) { last = key; push('runtime', view); }
    };
    read();
    return host.runtime.subscribe(read);
  }, [host]);
  // Which board is in front of the child (the beta changes it in place).
  useEffect(() => {
    if (!host) return;
    push('board', { instanceId: host.activeId });
  }, [host?.activeId]);

  useEffect(() => {
    const api = {
      log: log.current,
      note: (event: string, rest?: Record<string, unknown>) => push(event, rest),
      state: () => {
        const s = host?.runtime.getSnapshot();
        const active = host?.activeId ?? null;
        return { now: now(), talking: talking.current, sincePip: talking.current ? 0 : now() - lastPipEnd.current, board: active,
          instanceId: s?.instanceId ?? null, primitiveId: s?.primitiveId ?? null, status: s?.status ?? null, itemId: s?.task?.itemId ?? null,
          phase: s?.task?.phase ?? null, tries: s?.task?.workspace?.attempts.length ?? 0, completed: !!s?.task?.completed,
          open: !!s?.task && !s.task.completed && s.status === 'active' && s.instanceId === active,
          canvas: !!s?.instanceId && !!document.querySelector(`iframe[data-canvas-frame]`) };
      },
      /** The journey row's inputs for the open item, performed here. */
      act: (intent: 'right' | 'wrong', byHand = true) => {
        const s = host?.runtime.getSnapshot();
        if (!s?.task || !s.primitiveId) return { ok: false, reason: 'nothing open' };
        const row = LIVE_JOURNEYS[s.primitiveId as keyof typeof LIVE_JOURNEYS];
        // Failures go back to the driver, which tries another way and logs `cannot-play` only when nothing works.
        if (!row) return { ok: false, reason: 'no journey row' };
        const section = sectionsRef.current.find(x => x.instanceId === s.instanceId);
        const data: Record<string, any> = { ...(section?.data ?? {}), instanceId: s.instanceId };
        const ctx: JourneyContext = { data, challenge: (data.challenges ?? []).find((c: { id: string }) => c.id === s.task!.itemId) ?? null,
          diItems: [], itemId: s.task.itemId, demand: s.task.demand ?? null, expectedAnswer: s.task.workspace?.expectedAnswer ?? null };
        let inputs: DriverInput[];
        // A young child taps more than talks: where the item takes the answer shown as well as said, it is shown.
        try { inputs = (byHand ? row.byHandFor?.(intent === 'right' ? 'correct' : 'wrong', ctx) : null) ?? row.inputsFor(intent === 'right' ? 'correct' : 'wrong', ctx); } catch (e) {
          return { ok: false, reason: (e as Error).message };
        }
        if (!inputs.length) return { ok: false, reason: 'the journey row has no input for this' };
        planned.current = { root: scope(s.instanceId), inputs, primitiveId: s.primitiveId, itemId: s.task.itemId };
        push('child-act', { intent, primitiveId: s.primitiveId, itemId: s.task.itemId, triesBefore: s.task.workspace?.attempts.length ?? 0, inputs,
          said: inputs.filter(x => x.type === 'answer').map(x => (x as { text: string }).text) });
        return { ok: true, count: inputs.length };
      },
      /** The planned answer's input i, performed in order: each one only once the one before has landed (a Check enables after the taps). */
      step: (i: number) => {
        const p = planned.current;
        const input = p?.inputs[i];
        if (!p || !input) return { ok: false, reason: 'no such input' };
        const taps: Array<{ x: number; y: number }> = [];
        try {
          const r = perform(p.root, input, taps);
          return { ok: true, tap: taps[0] ?? null, said: r.said ?? null, strokes: r.strokes ?? null, frame: input.type === 'report' ? input : null,
            skipped: r.skipped && input.type !== 'report' && r.skipped !== 'auto-check' ? r.skipped : null };
        } catch (e) {
          // The driver retries and falls back to saying it; it logs `cannot-play` only when nothing works.
          return { ok: false, reason: (e as Error).message };
        }
      },
    };
    (window as unknown as { __pretendChild?: typeof api }).__pretendChild = api;
  });
  return null;
}
