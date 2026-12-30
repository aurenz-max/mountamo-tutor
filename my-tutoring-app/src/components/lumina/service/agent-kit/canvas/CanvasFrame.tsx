'use client';

/**
 * A canvas page in its frame, for any host (the agent-canvas primitive, the canvas tester). The page runs with
 * `sandbox="allow-scripts"` only: an opaque origin with no cookies, storage or app state, and its CSP allows no
 * network. Everything the host learns comes by postMessage from this frame alone: whether the goal is met, the scene
 * facts, what the child's hands did (`act`, posted by the page shell in `gen-display/document.ts`), and errors.
 *
 * Next problem without a reload (DI canvas kit item 4, 11-15): when several problems share one program, the host
 * passes `swap` and the frame keeps its page. A new problem, or Start over, posts the problem's params to the page,
 * which mounts the program fresh with them (`kind: 'params'` in the page shell). Only a page whose shell takes params
 * is given `swap` (`acceptsParams`); an older saved page is reloaded per problem as before.
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { heardLetter } from './canvasLiteracy';
import { drawnPics } from '../../../things/things';
import { partLine } from '../../../things/views';
import { heardText, voiceHeard, type CanvasVoiceSource } from './canvasVoice';

/** A tap on a named element or button, or a drag that ended somewhere else. */
export interface CanvasAct { type: 'tap' | 'drop'; id: string | null; to?: string | null }

/** A word the page asked to have said: the page shell's rule again, since the frame trusts nothing it is posted. */
export const canvasWord = (raw: string): string => raw.replace(/[^A-Za-z' -]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);

/** The page shell's marker for taking params by message (`gen-display/document.ts`). */
export const PARAMS_MESSAGE = 'lumina-host';
/** True when a page's shell mounts a new problem from posted params. */
export const acceptsParams = (page: string | undefined): boolean => !!page && page.includes(PARAMS_MESSAGE);

/** The width a canvas is made at, and the tallest it stands before the host scrolls it. */
const FRAME_WIDTH = 744;
const FRAME_TALLEST = 1400;
/** What stands above and below the canvas in a lesson: the ask, the tutor and the buttons. */
const AROUND_FRAME = 380;
/** How much bigger to draw a canvas of this height: as far as the card and the window allow, 1.5 times at most. */
export const frameScale = (room: number, windowHeight: number, height: number): number =>
  Math.max(1, Math.min(1.5, room / FRAME_WIDTH, (windowHeight - AROUND_FRAME) / height));

export interface CanvasFrameProps {
  html: string;
  title: string;
  /** Change it to load the page fresh (Start over, a new item). With `swap`, it remounts the program instead. */
  run?: number;
  /**
   * Several problems on one page: `bakedId` is the problem whose params `html` was built with; `id` and `params` are
   * the problem to show now. The frame posts them when they differ from what the page shows.
   */
  swap?: { id: string; params: Record<string, unknown>; bakedId: string };
  /** Draw the page bigger when the window has room (`frameScale`). The page keeps its own width, so nothing in it moves. */
  roomy?: boolean;
  /** True while the child may not act: a transparent cover takes the pointer. */
  locked?: boolean;
  onGoal?: (met: boolean) => void;
  onScene?: (facts: unknown) => void;
  onAct?: (act: CanvasAct) => void;
  /** The program already showed the child that a choice was wrong, before any Check (`lumina.event('wrong-try', what)`). */
  onWrongTry?: (what: string) => void;
  /** The program asked for a word to be said aloud (`lumina.say`, a tapped picture's name). */
  onSay?: (word: string) => void;
  /** The same for a letter's sound or name (`lumina.say({ sound: 't' })`): the request in the tutor's words. */
  onSayLetter?: (request: string) => void;
  /** A tapped part of a thing (`lumina.say({ part, of })`): its name and its sentence, both from our own list of views. */
  onSayPart?: (line: string) => void;
  onError?: (message: string) => void;
  /**
   * The child's voice (`canvasVoice.ts`). Passed into the page only while the page listens (`lumina.listen`, which the
   * kit's useVoice and useHeard call), and never while the frame is locked.
   */
  voice?: CanvasVoiceSource;
  /** The page started or stopped listening, and may act on what it hears (the host asks the decisions model only then). */
  onHearing?: (on: boolean) => void;
  /**
   * The child's spoken answer the tutor credited (2026-12-30, K grammar): a new `n` posts `text` to the page, where the
   * kit's `useSaid` acts it out ("the big dog runs" and the big dog runs). Only answers said out loud and credited.
   */
  said?: { n: number; text: string };
}

/**
 * A drawing the page may ask for, a file of ours: a scene in public/drawn-scenes (`scripts/drawing-scene.mjs`), or, as
 * `spin/<id>`, a thing to turn in public/drawn-spins (`scripts/drawing-spin.mjs`), or, as `live/<id>`, live 3D in
 * public/live-canvas (`scripts/live-canvas.mjs`): its script, and the binary file of ours that it names, or, as
 * `view/<id>`, a thing with views in public/views (`scripts/drawing-views.mjs`): its pictures and the shapes of its parts.
 */
const DRAWN_NAME = /^(spin\/|live\/|view\/)?[a-z0-9-]{1,60}$/;
const drawnFile = (name: string): string => name.startsWith('spin/') ? `/drawn-spins/${name.slice(5)}.json` : name.startsWith('live/') ? `/live-canvas/${name.slice(5)}.json` : name.startsWith('view/') ? `/views/${name.slice(5)}.json` : `/drawn-scenes/${name}.json`;
/** A picture of ours as data, since the page may load nothing itself. */
async function pictureData(path: string): Promise<string> {
  const r = await fetch(path);
  if (!r.ok) throw new Error(`${path} did not load`);
  const blob = await r.blob();
  return new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.onerror = no; f.readAsDataURL(blob); });
}
async function fetchDrawn(name: string): Promise<{ file?: string; bytes?: ArrayBuffer } | null> {
  const r = await fetch(drawnFile(name));
  if (!r.ok) return null;
  const art = await r.json();
  if (name.startsWith('view/')) {
    await Promise.all(Object.values(art.views as Record<string, { file: string; src?: string }>).map(async v => { v.src = await pictureData(`/views/${v.file}`); }));
    return art;
  }
  if (!name.startsWith('live/') || !art.file) return art;
  const b = await fetch(art.file);
  return b.ok ? { ...art, bytes: await b.arrayBuffer() } : null;
}

/** At most this often the page is told the child's loudness: ~15 a second is smooth for a picture and cheap. */
const VOICE_EVERY_MS = 66;

export const CanvasFrame: React.FC<CanvasFrameProps> = ({ html, title, run = 0, swap, roomy, locked, onGoal, onScene, onAct, onWrongTry, onSay, onSayLetter, onSayPart, onError, voice, onHearing, said }) => {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(520);
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    if (!roomy) { setScale(1); return; }
    const fit = () => setScale(frameScale(box.current?.clientWidth ?? 0, window.innerHeight, height));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [roomy, height]);
  const [listening, setListening] = useState(false);
  const handlers = useRef({ onGoal, onScene, onAct, onWrongTry, onSay, onSayLetter, onSayPart, onError });
  handlers.current = { onGoal, onScene, onAct, onWrongTry, onSay, onSayLetter, onSayPart, onError };
  // With `swap` the page loads once; what it shows is tracked as `<problem id>#<run>`.
  const firstRun = useRef(run);
  const [loaded, setLoaded] = useState(false);
  const shown = useRef<string | null>(null);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      // Only this frame; the sandboxed page has an opaque origin.
      if (e.source !== frame.current?.contentWindow) return;
      const msg = e.data as { source?: string; kind?: string; data?: unknown } | null;
      if (msg?.source !== 'lumina-display') return;
      const h = handlers.current;
      if (msg.kind === 'height' && typeof msg.data === 'number') setHeight(Math.min(4000, Math.max(160, Math.ceil(msg.data))));
      else if (msg.kind === 'goal') h.onGoal?.(msg.data === true);
      else if (msg.kind === 'scene') h.onScene?.(msg.data);
      else if (msg.kind === 'act' && msg.data && typeof msg.data === 'object') h.onAct?.(msg.data as CanvasAct);
      else if (msg.kind === 'event' && (msg.data as { type?: unknown } | null)?.type === 'wrong-try') h.onWrongTry?.(String((msg.data as { payload?: unknown }).payload ?? '').slice(0, 120));
      else if (msg.kind === 'say' && typeof msg.data === 'string') { const w = canvasWord(msg.data); if (w) h.onSay?.(w); }
      else if (msg.kind === 'say' && (msg.data as { part?: unknown } | null)?.part) { const { part, of, view } = msg.data as { part: unknown; of?: unknown; view?: unknown }, line = partLine(String(of), String(part), String(view)); if (line) h.onSayPart?.(line); }
      else if (msg.kind === 'say') { const letter = heardLetter(msg.data); if (letter) h.onSayLetter?.(letter); }
      else if (msg.kind === 'drawn' && typeof msg.data === 'string' && DRAWN_NAME.test(msg.data)) {
        const name = msg.data;
        const send = (art: unknown) => frame.current?.contentWindow?.postMessage({ source: PARAMS_MESSAGE, kind: 'drawn', data: { name, art } }, '*');
        fetchDrawn(name).then(send, () => send(null));
      }
      else if (msg.kind === 'pics' && Array.isArray(msg.data)) {
        const send = (data: unknown) => frame.current?.contentWindow?.postMessage({ source: PARAMS_MESSAGE, kind: 'pics', data }, '*');
        void drawnPics(msg.data.slice(0, 60).map(String)).then(send);
      }
      else if (msg.kind === 'listen') setListening(msg.data === true);
      else if (msg.kind === 'error') h.onError?.(String(msg.data));
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // A fresh page has not asked to listen yet.
  useEffect(() => { if (!swap) setListening(false); }, [run, html, swap]);

  // The child's voice into the page, while it listens and the child may act.
  const hearing = listening && !locked && !!voice;
  useEffect(() => {
    if (!hearing || !voice) return;
    const post = (kind: 'voice' | 'heard' | 'voiceHeard', data: unknown) => frame.current?.contentWindow?.postMessage({ source: PARAMS_MESSAGE, kind, data }, '*');
    let lastAt = 0, lastLevel = 0;
    const offLevel = voice.subscribeLevel(level => {
      const now = Date.now(), v = Math.max(0, Math.min(1, level));
      // Silence after sound always goes through, so a canvas never holds a stale loud voice.
      if (now - lastAt < VOICE_EVERY_MS && !(v === 0 && lastLevel > 0)) return;
      if (v === 0 && lastLevel === 0) return;
      lastAt = now; lastLevel = v;
      post('voice', v);
    });
    const offHeard = voice.subscribeHeard(h => { const text = heardText(h.text); if (text) post('heard', { text, done: h.done }); });
    const offVoice = voice.subscribeVoiceHeard(h => { const v = voiceHeard(h); if (v) post('voiceHeard', v); });
    return () => { offLevel(); offHeard(); offVoice(); if (lastLevel > 0) post('voice', 0); };
  }, [hearing, voice]);
  // A credited spoken answer, once per `n`. The page is running by then: the child heard the ask and answered it.
  const saidSent = useRef(0);
  useEffect(() => {
    if (!said || said.n === saidSent.current) return;
    saidSent.current = said.n;
    frame.current?.contentWindow?.postMessage({ source: PARAMS_MESSAGE, kind: 'said', data: { text: heardText(said.text) || said.text } }, '*');
  }, [said]);
  const hearingRef = useRef(onHearing);
  hearingRef.current = onHearing;
  useEffect(() => { hearingRef.current?.(hearing); }, [hearing]);

  const want = swap ? `${swap.id}#${run}` : null;
  useEffect(() => {
    if (!swap || !loaded || want === shown.current) return;
    shown.current = want;
    frame.current?.contentWindow?.postMessage({ source: PARAMS_MESSAGE, kind: 'params', data: swap.params }, '*');
    // `swap` is read through `want`: a new problem id or a new run is what posts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [want, loaded]);

  const onLoad = () => {
    if (!swap) return;
    shown.current = `${swap.bakedId}#${firstRun.current}`;
    setLoaded(true);
  };

  return (
    <div ref={box}>
    <div className="relative mx-auto" style={{ maxWidth: FRAME_WIDTH * scale, height: scale > 1 ? height * scale : undefined, ...(height > FRAME_TALLEST && { maxHeight: FRAME_TALLEST, overflowY: 'auto' }) }}>
      {/* The frame is as tall as its page, so it never scrolls itself. With scrolling left on, a bar that shows for a
          moment narrows the page, the page reports the shorter height, and the bar stays. */}
      <iframe key={swap ? 'swap' : run} ref={frame} title={title} srcDoc={html} sandbox="allow-scripts" data-canvas-frame="" scrolling="no"
        onLoad={onLoad} className="block w-full rounded-2xl border-0 bg-transparent"
        style={{ height, ...(scale > 1 && { width: FRAME_WIDTH, transform: `scale(${scale})`, transformOrigin: '0 0' }) }} />
      {hearing && (
        <div className="pointer-events-none absolute right-3 top-3 flex items-center gap-1.5 rounded-full border border-cyan-300/50 bg-slate-900/80 px-3 py-1 text-sm text-cyan-100" data-canvas-listening="">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-cyan-300" aria-hidden="true" />
          <span role="img" aria-label="listening">👂</span>
        </div>
      )}
      {locked && <div className="absolute inset-0" aria-hidden="true" />}
    </div>
    </div>
  );
};

export default CanvasFrame;
