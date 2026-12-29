'use client';
/**
 * A lesson as a sit-down tutoring session (Chris, 12-28: "move from a scrolling experience to an interactive tutoring
 * session"). Pip sits beside one board, and the board shows what she is talking about as she says it: the lesson's
 * picture, the map of its parts, the "I wonder" cards, then each activity, zoomed to the part she is teaching.
 *
 * The lesson director plans the session (`/api/lumina/director`); `service/director/runner.ts` runs it; this component
 * does what the runner says: sends Pip each line, changes the board as she starts it, rings and zooms to parts, judges
 * taps in code, and asks the director when the child speaks. Pip says only these lines (backend director mode).
 */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useLuminaAIContext } from '@/contexts/LuminaAIContext';
import { useEvaluationContext } from '../../evaluation';
import { getPrimitive } from '../../config/primitiveRegistry';
import type { OrderedComponent } from '../../types';
import { isSectionDone } from '../../utils/sectionDone';
import { directorActivities } from '../../service/director/lessonActivities';
import { startRunner, step, type BoardView, type RunnerAction, type RunnerEvent, type StageView } from '../../service/director/runner';
import { lessonStage, stagePart } from '../../service/director/stage';
import { helloLine } from '../../service/director/topicWords';
import { briefWonders } from '../../primitives/curatorBriefWorkspace';
import type { IntroBriefingData } from '../../types';
import { BoardLayers } from './BoardLayers';
import { TutorStage, type StageCard } from './TutorStage';
import { plainTiles, type DirectorMove, type LessonPlan, type MapTile } from '../../service/director/plan';
import type { PartBox } from '../../service/director/partBoxes';
import { BRIEF_START_EVENT, BRIEF_WONDER_EVENT } from '../../primitives/curatorBriefWorkspace';
import { OrderedSection } from '../ManifestOrderRenderer';
import { useLessonWorkspace } from '../live-activity/LessonWorkspace';
import { taskLine } from '../live-activity/runtime/contract';
import { lessonPrimitiveContext } from '../live-activity/lessonWorkspacePlan';
import { PipCharacter } from '../PipCharacter';
import { bossAnswers } from '../live-activity/runtime/sessionLines';
import { useActivityNotes } from './useActivityNotes';
import { asksForHelp, boardTask } from './readyLines';
import { useQuietNudges } from './useQuietNudges';
import { isPreReaderGrade } from '../../utils/kindergartenMode';
import { useReactionLog } from './useReactionLog';
import { askDirector, logDirectorAsks } from './askDirector';
import { usePipScene } from '../../pip/PipSurfaceContext';

/** The director runs lessons unless switched off: `?director=off` or localStorage `lumina.director=off`. */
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
/** The board changes when Pip starts a line; if her voice is late, it changes anyway after this long. */
const BOARD_WAIT_MS = 1500;
/** A picture can still be drawing when its activity comes up (comparison pictures took over 5 s in the lab, 12-28). */
const PICTURE_WAIT_MS = 12000;

const sectionEl = (activityId: string) =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-primitive-instance-id]')).find(e => e.dataset.primitiveInstanceId === activityId) ?? null;

/** The biggest picture in an activity. */
function pictureOf(activityId: string): HTMLImageElement | null {
  const root = sectionEl(activityId);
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

/**
 * Where the whole image is drawn, on screen: object-fit contain leaves bars around it, and cover crops it, so the drawn
 * image runs past its element (the ring sat above an excavator's tracks on a cover picture, lab run 12-28).
 */
function drawnRect(img: HTMLImageElement): DOMRect {
  const r = img.getBoundingClientRect();
  const fit = getComputedStyle(img).objectFit;
  if ((fit !== 'contain' && fit !== 'cover') || !img.naturalWidth || !img.naturalHeight) return r;
  const scale = (fit === 'cover' ? Math.max : Math.min)(r.width / img.naturalWidth, r.height / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  return new DOMRect(r.left + (r.width - w) / 2, r.top + (r.height - h) / 2, w, h);
}

const boxRect = (img: HTMLImageElement, box: PartBox) => {
  const r = drawnRect(img);
  return new DOMRect(r.left + box.x * r.width, r.top + box.y * r.height, box.w * r.width, box.h * r.height);
};

const union = (rects: DOMRect[]) => {
  const left = Math.min(...rects.map(r => r.left)), top = Math.min(...rects.map(r => r.top));
  const right = Math.max(...rects.map(r => r.right)), bottom = Math.max(...rects.map(r => r.bottom));
  return new DOMRect(left, top, right - left, bottom - top);
};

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

/** A plan made in code when the director cannot plan: Pip names each part and the child plays. */
function plainPlan(activities: { id: string; title: string; kind: string; task: boolean; content: string }[]): LessonPlan {
  return {
    hello: '', bye: 'You did it! Great work today.', tiles: plainTiles(activities), mapLine: '',
    chooseLine: 'Which one do you want to find out first? Tap it, or tell me!', againLine: 'What should we look at next? Tap it, or tell me!',
    activities: activities.map(a => ({ activityId: a.id, open: `Let's look at ${a.title}.`, points: [], handOver: '' })),
  };
}

interface Ring { activityId: string; box: PartBox }

export const TutorSession: React.FC<{
  sections: OrderedComponent[];
  topic: string;
  gradeLevel: string;
  onDetailItemClick?: (item: string) => void;
  onFinished?: () => void;
}> = ({ sections: allSections, topic, gradeLevel, onDetailItemClick, onFinished }) => {
  const ai = useLuminaAIContext();
  const evaluation = useEvaluationContext();
  const workspace = useLessonWorkspace();
  const workspaceRef = useRef(workspace); workspaceRef.current = workspace;
  // A picture that moves Pip into its own scene has her there; she is never on screen twice.
  const inScene = usePipScene().surface !== null;
  const sections = useMemo(
    () => allSections.filter(c => c.audience !== 'caregiver' && Boolean(getPrimitive(c.componentId)?.component)),
    [allSections],
  );
  const activities = useMemo(
    () => directorActivities(sections, kind => Boolean(getPrimitive(kind as OrderedComponent['componentId'])?.supportsEvaluation)),
    [sections],
  );
  const opening = activities.find(a => a.kind === 'curator-brief');
  // One drawing of the lesson's thing that stays on the board, when the library has one with parts (Chris, 12-28).
  const stage = useMemo(() => (stageWanted() ? lessonStage(topic) : null), [topic]);

  const aiRef = useRef(ai); aiRef.current = ai;
  const stateRef = useRef(startRunner(activities, stage));
  const recentRef = useRef<string[]>([]);
  const [ring, setRing] = useState<Ring | null>(null);
  const [board, setBoard] = useState<BoardView>(stage ? { show: 'stage', focus: null, glow: [], roadmap: false, cards: false, activity: null }
    : opening ? { show: 'opening', focus: 'picture' } : { show: 'map', lit: null });
  const [tiles, setTiles] = useState<MapTile[]>([]);
  const [progress, setProgress] = useState<{ tile: number; done: number[] }>({ tile: -1, done: [] });
  const [talking, setTalking] = useState(false);
  const speech = useRef({ waiting: false, sentAt: 0, heard: false, board: null as BoardView | null,
    quiet: 0 as ReturnType<typeof setTimeout> | 0, noVoice: 0 as ReturnType<typeof setTimeout> | 0, boardLate: 0 as ReturnType<typeof setTimeout> | 0 });

  const currentActivity = () => {
    const s = stateRef.current;
    return (s.index >= 0 ? s.plan?.activities[s.index]?.activityId : null) ?? null;
  };
  /** One step of the director, into the session log (backend `director-*` events). */
  const log = (event: string, fields: Record<string, unknown> = {}) =>
    aiRef.current.sendActivityMessage({ type: 'director_event', event, activityId: currentActivity(), phase: stateRef.current.phase, ...fields });
  const remember = (line: string) => { recentRef.current = [...recentRef.current, line].slice(-8); };
  // What the director was shown and answered, beside its steps (askDirector.ts).
  useEffect(() => logDirectorAsks(log), []); // eslint-disable-line react-hooks/exhaustive-deps

  const reaction = useReactionLog(ai.isAudioPlaying, log);
  /** Pip says a line of the child's turn (an activity's note, a nudge, help): never over a line of the runner's. */
  const sayOnTask = (line: string, still: () => boolean, answer: boolean) => {
    if (!still() || speech.current.waiting) return;
    remember(`Pip: ${line}`);
    log('say', { line, board: null });
    aiRef.current.sendText('(what the activity told Pip)', { say: line, ...(answer ? { interrupt: true } : {}) });
  };
  // The child's turn starting is a change of task too: the tutor writes Pip's replies to it then, not at the child's first tap (a play
  // day's first task was only prepared after Pip's nudge, 12-29).
  const turnListeners = useRef(new Set<() => void>());
  const runtimeSubscribe = workspace?.runtime.subscribe;
  const subscribeTask = useCallback((listener: () => void) => {
    turnListeners.current.add(listener);
    const off = runtimeSubscribe?.(listener);
    return () => { turnListeners.current.delete(listener); off?.(); };
  }, [runtimeSubscribe]);
  /** The activity the child is working on, when it is their turn. */
  const onTask = () => (stateRef.current.phase === 'task' ? currentActivity() : null);
  // The activity on the board tells the tutor what happens in it, and Pip says it: on the child's turn only, since at any
  // other time the runner has a line of its own going.
  const notes = useActivityNotes({
    subscribe: ai.subscribeActivityNotes,
    active: () => {
      const a = stateRef.current.phase === 'task' ? activities.find(x => x.id === currentActivity()) : undefined;
      return a ? { instanceId: a.id, kind: a.kind, title: a.title } : null;
    },
    hasBoss: id => Boolean(workspace?.items.has(id)),
    task: id => boardTask(workspace?.runtime.getSnapshot(), id),
    subscribeTask,
    answered: () => { reaction.owed(); nudges.acted(); },
    reopen: () => workspace?.learnerProgress('retry', true),
    gradeLevel, recent: () => recentRef.current, log,
    say: sayOnTask,
  });
  // A child who has gone quiet on the task hears it again, then the tutor's help line; the planned order stays (the beta's way, 12-29).
  const nudges = useQuietNudges({
    active: onTask,
    task: id => { const snap = workspaceRef.current?.runtime.getSnapshot(); return snap?.instanceId === id ? snap.task ?? null : null; },
    board: id => boardTask(workspaceRef.current?.runtime.getSnapshot(), id),
    busy: () => speech.current.waiting || aiRef.current.isAudioPlaying || Boolean(aiRef.current.sharedVoiceTurns?.isVoiceActive()),
    preReader: isPreReaderGrade(gradeLevel),
    help: key => notes.help(key),
    say: line => sayOnTask(line, () => onTask() !== null, false),
    log,
  });

  const showBoard = useCallback((view: BoardView) => {
    setBoard(prev => (JSON.stringify(prev) === JSON.stringify(view) ? prev : view));
    log('board', { view });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dispatchRef = useRef<(e: RunnerEvent) => void>(() => {});
  const spoken = useCallback((how: 'voice' | 'no-voice' = 'voice') => {
    const s = speech.current;
    if (!s.waiting) return;
    s.waiting = false;
    if (s.noVoice) clearTimeout(s.noVoice);
    if (s.board) { showBoard(s.board); s.board = null; }
    log('spoken', { how, ms: Date.now() - s.sentAt });
    dispatchRef.current({ on: 'spoken' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showBoard]);

  const act = useCallback((a: RunnerAction) => {
    switch (a.do) {
      case 'say': {
        if (!a.line.trim()) {
          if (a.board) showBoard(a.board);
          setTimeout(() => dispatchRef.current({ on: 'spoken' }), 0);
          return;
        }
        remember(`Pip: ${a.line}`);
        const s = speech.current;
        s.waiting = true; s.sentAt = Date.now(); s.heard = false; s.board = a.board ?? null;
        if (s.noVoice) clearTimeout(s.noVoice);
        if (s.boardLate) clearTimeout(s.boardLate);
        s.noVoice = setTimeout(() => { if (!speech.current.heard) spoken('no-voice'); }, NO_VOICE_MS);
        // The board changes as she starts the line; if her voice is late, it does not wait for it.
        if (a.board) s.boardLate = setTimeout(() => { if (speech.current.board) { showBoard(speech.current.board); speech.current.board = null; } }, BOARD_WAIT_MS);
        log('say', { line: a.line, board: a.board ?? null });
        aiRef.current.sendText('(the lesson director\'s line)', { say: a.line });
        return;
      }
      case 'board':
        showBoard(a.view);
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
        // Before the plan there is no current activity yet: the page's own, else the first.
        const activityId = currentActivity() ?? aiRef.current.activePrimitiveId ?? activities[0]?.id;
        if (!activityId) return;
        const t0 = Date.now();
        void askDirector<{ result: DirectorMove | null; why?: string; usd?: number }>({
          kind: 'move', topic, activities, activityId, ...(a.waiting ? { waiting: a.waiting } : {}), recent: recentRef.current, said: a.said,
          ...(a.pickedWonder ? { pickedWonder: a.pickedWonder } : {}), ...(a.choices ? { choices: a.choices } : {}),
        }).then(reply => {
          const move = reply?.result ?? null;
          log('move', { said: a.said, picked: a.pickedWonder ?? null, choices: a.choices?.map(c => c.label) ?? null, move: move?.move ?? null, say: move?.say ?? null,
            to: move && 'activityId' in move ? move.activityId : null, why: move?.why ?? reply?.why ?? 'no reply', usd: reply?.usd ?? null, ms: Date.now() - t0 });
          dispatchRef.current({ on: 'move', move });
        });
        return;
      }
      case 'finished':
        log('finished');
        onFinished?.();
        return;
    }
  }, [activities, onFinished, showBoard, spoken, topic]);

  dispatchRef.current = (e: RunnerEvent) => {
    const [next, actions] = step(stateRef.current, e);
    const turned = next.phase !== stateRef.current.phase && next.phase === 'task';
    stateRef.current = next;
    if (turned) turnListeners.current.forEach(l => l());
    setProgress(prev => {
      const done = Array.from(next.tilesDone).sort();
      return prev.tile === next.tile && prev.done.join() === done.join() ? prev : { tile: next.tile, done };
    });
    actions.forEach(act);
  };

  // Plan once; a quick hello covers the seconds the plan takes, and a tap is acted on before it arrives.
  const planRef = useRef<LessonPlan | null>(null);
  const planLog = useRef<Record<string, unknown> | null>(null);
  const helloSaid = useRef(false);
  const started = useRef(false);
  const beginPlan = () => {
    const plan = planRef.current;
    if (!plan || started.current) return;
    started.current = true;
    setTiles(plan.tiles);
    // A line still being said finishes first: the plan's opening waits for it.
    const go = () => dispatchRef.current({ on: 'plan', plan: helloSaid.current ? { ...plan, hello: '' } : plan });
    if (speech.current.waiting) {
      const wait = setInterval(() => { if (!speech.current.waiting) { clearInterval(wait); go(); } }, 200);
    } else go();
  };
  useEffect(() => {
    let live = true;
    const t0 = Date.now();
    void askDirector<{ result: LessonPlan | null; why?: string; usd?: number; repaired?: string[] }>({ kind: 'prepare', topic, gradeLevel, activities, ...(stage ? { stage } : {}) }).then(reply => {
      if (!live) return;
      planRef.current = reply?.result ?? plainPlan(activities);
      planLog.current = { plan: planRef.current, made: reply?.result ? (reply.repaired ? 'director, repaired' : 'director') : `plain (${reply?.why ?? 'no reply'})`,
        repaired: reply?.repaired ?? null, usd: reply?.usd ?? null, ms: Date.now() - t0 };
      if (aiRef.current.isConnected) { log('plan', planLog.current); beginPlan(); }
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!ai.isConnected) return;
    if (planLog.current && !started.current) log('plan', planLog.current);
    if (!helloSaid.current && !planRef.current) {
      helloSaid.current = true;
      act({ do: 'say', line: helloLine(topic, (allSections.find(s => s.componentId === 'curator-brief')?.data as IntroBriefingData | undefined)?.today) });
    }
    beginPlan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ai.isConnected]);

  // Pip finished a line when her audio has been quiet for a moment after it started; the board changes as she starts.
  useEffect(() => {
    const s = speech.current;
    setTalking(ai.isAudioPlaying);
    if (ai.isAudioPlaying) {
      if (s.waiting) {
        s.heard = true;
        if (s.board) { showBoard(s.board); s.board = null; }
      }
      if (s.quiet) { clearTimeout(s.quiet); s.quiet = 0; }
      return;
    }
    if (s.waiting && s.heard) s.quiet = setTimeout(() => { s.quiet = 0; spoken(); }, QUIET_MS);
  }, [ai.isAudioPlaying, showBoard, spoken]);

  // The activity on the board is the one the tutor context and the workspace attend to.
  const boardActivity = board.show === 'activity' ? board.id : board.show === 'opening' ? opening?.id ?? null
    : board.show === 'stage' ? board.activity ?? (stateRef.current.index >= 0 ? currentActivity() : opening?.id ?? null) : null;
  const { sessionMode, isConnected, switchPrimitive } = ai;
  useLayoutEffect(() => {
    if (!boardActivity) return;
    const section = sections.find(s => s.instanceId === boardActivity);
    if (!section) return;
    workspace?.focus(section.instanceId);
    if (sessionMode === 'lesson' && isConnected) switchPrimitive(lessonPrimitiveContext(section, workspace?.items.get(section.instanceId)));
    dispatchRef.current({ on: 'shown', activityId: boardActivity });
  }, [boardActivity, sections, sessionMode, isConnected, switchPrimitive, workspace]);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evaluation?.finishedResults, sections]);

  // An "I wonder" card tapped, or Start pressed, on the opening.
  useEffect(() => {
    const onWonder = (e: Event) => {
      const d = (e as CustomEvent<{ instanceId?: string; index?: number; text?: string }>).detail;
      if (!d?.instanceId || !d.text) return;
      remember(`Child tapped the card: ${d.text}`);
      log('picked', { wonder: d.text, index: d.index ?? null });
      dispatchRef.current({ on: 'picked', activityId: d.instanceId, index: typeof d.index === 'number' ? d.index : -1, text: d.text });
    };
    const onStart = (e: Event) => {
      const id = (e as CustomEvent<{ instanceId?: string }>).detail?.instanceId;
      if (!id) return;
      log('start-pressed');
      dispatchRef.current({ on: 'taskDone', activityId: id });
      // Start on the opening with no card picked: the first part of the lesson.
      if (stateRef.current.plan && stateRef.current.tile < 0) dispatchRef.current({ on: 'tile', index: 0 });
    };
    window.addEventListener(BRIEF_WONDER_EVENT, onWonder);
    window.addEventListener(BRIEF_START_EVENT, onStart);
    return () => { window.removeEventListener(BRIEF_WONDER_EVENT, onWonder); window.removeEventListener(BRIEF_START_EVENT, onStart); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // What the child says.
  useEffect(() => ai.subscribeLearnerWords(text => {
    remember(`Child: ${text}`);
    nudges.acted();
    const snap = workspaceRef.current?.runtime.getSnapshot();
    if (stateRef.current.phase === 'task' && bossAnswers(snap)) return;
    // "I don't know" on a hand task: the tutor's prepared help line, once a task, at once; it judges nothing (the beta's way).
    const on = onTask(), asked = on ? boardTask(snap, on) : undefined;
    const help = asked?.open && asksForHelp(text) ? notes.help(asked.key) : null;
    if (help) { log('help', { said: text, say: help }); sayOnTask(help, () => onTask() === on, true); return; }
    dispatchRef.current({ on: 'said', text });
  }), [ai]);

  // Taps on the picture: judged in code, never blocked (the activity gets the same tap).
  useEffect(() => {
    const onTap = (e: PointerEvent) => {
      // A stage judges its own taps, by the part under the finger; an activity's own task keeps its taps.
      if (stage) return;
      const activityId = currentActivity();
      if (!activityId) return;
      const img = pictureOf(activityId);
      if (!img) return;
      const shown = img.getBoundingClientRect();
      if (e.clientX < shown.left || e.clientX > shown.right || e.clientY < shown.top || e.clientY > shown.bottom) return;
      const r = drawnRect(img);
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      const before = stateRef.current;
      dispatchRef.current({ on: 'tap', activityId, x, y });
      const after = stateRef.current;
      const judged = after !== before && after.phase === 'answer';
      log('tap', { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, asked: before.plan?.activities[before.index]?.points[before.point]?.part ?? null,
        judged: judged ? (after.after === 'nextPoint' ? 'right' : 'miss') : 'not asking' });
    };
    document.addEventListener('pointerdown', onTap, true);
    return () => document.removeEventListener('pointerdown', onTap, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tapTile = (index: number) => { log('tile-tapped', { index }); dispatchRef.current({ on: 'tile', index }); };
  const shownTiles = tiles.length ? tiles : [];

  // The stage's words: each stop's title by its part, done stops, and the wonder cards beside their parts.
  const stagePart_ = (name?: string) => stagePart(stage, name);
  const doneParts = progress.done.flatMap(i => { const p = stagePart_(shownTiles[i]?.part); return p ? [p] : []; });
  const briefSection = sections.find(sec => sec.componentId === 'curator-brief');
  const cards: StageCard[] = briefSection ? briefWonders((briefSection.data ?? {}) as IntroBriefingData).map((w, index) => ({
    index, text: w.text, part: stagePart_(shownTiles.find(t => t.wonder === index)?.part) })) : [];
  const onStagePart = (name: string | null) => {
    const before = stateRef.current;
    dispatchRef.current({ on: 'part', name });
    const after = stateRef.current;
    const asked = stagePart_(before.plan?.activities[before.index]?.points[before.point]?.part);
    const asking = before.phase === 'ask' || (before.phase === 'answer' && before.after === 'askAgain');
    log('tap', { part: name, asked: asking ? asked : null,
      judged: asking && after !== before ? (after.after === 'nextPoint' ? 'right' : 'miss') : after !== before ? 'chose' : 'not asking' });
  };
  const onStageCard = (card: StageCard) => {
    if (!briefSection) return;
    remember(`Child tapped the card: ${card.text}`);
    log('picked', { wonder: card.text, index: card.index });
    dispatchRef.current({ on: 'picked', activityId: briefSection.instanceId, index: card.index, text: card.text });
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl gap-6 px-2 pb-10" data-tutor-session>
      {/* Pip sits beside the board and glows while she talks. */}
      <aside className="sticky top-6 hidden h-fit w-44 shrink-0 flex-col items-center gap-3 pt-6 md:flex">
        {!inScene && <PipCharacter mood={talking ? 'speaking' : 'listening'} talking={talking} size={150} />}
      </aside>

      <section className="min-w-0 flex-1">
        {/* The map of the lesson, always in view: where we are, what is done, and a way to go anywhere. */}
        {shownTiles.length > 1 && board.show !== 'map' && board.show !== 'stage' && (
          <nav className="mb-4 flex flex-wrap gap-2" aria-label="Lesson map">
            {shownTiles.map((t, i) => (
              <button key={i} type="button" onClick={() => tapTile(i)}
                className={`flex items-center gap-2 rounded-full border px-4 py-2 text-base transition-colors ${
                  progress.tile === i ? 'border-cyan-300/70 bg-cyan-400/15 text-cyan-100' : 'border-white/10 bg-slate-900/40 text-slate-300 hover:bg-white/5'}`}>
                {progress.done.includes(i) ? <Check className="h-4 w-4 text-emerald-300" /> : <span className="text-slate-500">{i + 1}</span>}
                {t.title}
              </button>
            ))}
          </nav>
        )}

        {board.show === 'stage' && stage ? (
          <StageBoard board={board} thing={stage.thing} sections={sections} done={doneParts} cards={cards}
            onPart={onStagePart} onCard={onStageCard} onDetailItemClick={onDetailItemClick} />
        ) : (
          <Board board={board} sections={sections} tiles={shownTiles} progress={progress} onTile={tapTile} onDetailItemClick={onDetailItemClick} />
        )}
      </section>
      {ring && <PartRing ring={ring} />}
    </div>
  );
};

/** The stage can be switched off to compare: `?stage=off`. */
function stageWanted(): boolean {
  if (typeof window === 'undefined') return true;
  return new URLSearchParams(window.location.search).get('stage') !== 'off';
}

/**
 * The board with a stage: the drawing, always; an activity comes in beside it for its own task and goes again when it is
 * done. The activity shows whole and still (no zoom hops between its pieces), and keeps every tap for itself.
 */
const StageBoard: React.FC<{
  board: StageView;
  thing: string;
  sections: OrderedComponent[];
  done: string[];
  cards: StageCard[];
  onPart: (name: string | null) => void;
  onCard: (card: StageCard) => void;
  onDetailItemClick?: (item: string) => void;
}> = ({ board, thing, sections, done, cards, onPart, onCard, onDetailItemClick }) => {
  const beside = board.activity;
  // The activities mount once the drawing is up: their pictures are made on first show and hold the browser's few
  // connections, and the drawing waited behind them for a minute in the lab (12-28).
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 6000); return () => clearTimeout(t); }, []);
  return (
    <div className="relative flex min-h-[70vh] flex-col gap-4 rounded-3xl border border-white/10 bg-slate-950/40 p-4 backdrop-blur-xl lg:flex-row lg:items-start" data-board="stage">
      <motion.div layout transition={{ duration: 0.6, ease: [0.22, 0.9, 0.3, 1] }} className={beside ? 'w-full lg:w-2/5' : 'w-full'}>
        <TutorStage thing={thing} view={board} done={done} cards={cards} onPart={onPart} onCard={onCard} compact={Boolean(beside)} onReady={() => setReady(true)} />
      </motion.div>
      {/* Every activity stays mounted, so its work survives; only the one beside the drawing shows. */}
      <div className={beside ? 'max-h-[75vh] w-full overflow-y-auto lg:w-3/5' : 'hidden'} data-stage-activity={beside ?? ''}>
        {ready && <BoardLayers current={beside ?? null} layers={sections.map((section, i) => ({ key: section.instanceId, keep: true, node: (
          <OrderedSection item={section} index={i} onDetailItemClick={onDetailItemClick} onTermClick={onDetailItemClick} hideChrome />
        ) }))} />}
      </div>
    </div>
  );
};

/** The board: one thing at a time, the thing Pip is talking about. */
const Board: React.FC<{
  board: BoardView;
  sections: OrderedComponent[];
  tiles: MapTile[];
  progress: { tile: number; done: number[] };
  onTile: (i: number) => void;
  onDetailItemClick?: (item: string) => void;
}> = ({ board, sections, tiles, progress, onTile, onDetailItemClick }) => {
  const visibleId = board.show === 'activity' ? board.id : board.show === 'opening' ? sections.find(s => s.componentId === 'curator-brief')?.instanceId ?? null : null;
  return (
    <div className="relative min-h-[70vh] overflow-hidden rounded-3xl border border-white/10 bg-slate-950/40 p-4 backdrop-blur-xl" data-board={board.show}>
      {/* One board that changes in place. Every activity stays mounted, so its work survives coming back; only the one on the board shows. */}
      <BoardLayers current={board.show === 'map' ? 'map' : visibleId} layers={[
        { key: 'map', node: <MapBoard tiles={tiles} lit={board.show === 'map' ? board.lit : null} progress={progress} onTile={onTile} /> },
        ...sections.map((section, i) => ({ key: section.instanceId, keep: true, node: (
          <Lens visible={section.instanceId === visibleId} board={board} instanceId={section.instanceId}>
            <OrderedSection item={section} index={i} onDetailItemClick={onDetailItemClick} onTermClick={onDetailItemClick} hideChrome />
          </Lens>
        ) })),
      ]} />
    </div>
  );
};

/** One activity on the board, which zooms to what Pip is talking about: a part of its picture, or the opening's cards. */
const Lens: React.FC<{ visible: boolean; board: BoardView; instanceId: string; children: React.ReactNode }> = ({ visible, board, instanceId, children }) => {
  const frameRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const viewRef = useRef(view); viewRef.current = view;

  useEffect(() => {
    if (!visible) { setView({ k: 1, x: 0, y: 0 }); return; }
    const timer = setTimeout(() => {
      const frame = frameRef.current;
      if (!frame) return;
      const target = lensTarget(board, instanceId);
      if (!target) { setView({ k: 1, x: 0, y: 0 }); return; }
      // Back to the activity's own coordinates (the frame's top left, before the current zoom).
      const f = frame.getBoundingClientRect();
      const v = viewRef.current;
      const local = new DOMRect((target.left - f.left - v.x) / v.k, (target.top - f.top - v.y) / v.k, target.width / v.k, target.height / v.k);
      const fit = Math.min(f.width / local.width, Math.min(f.height, window.innerHeight * 0.7) / local.height) * 0.6;
      const k = Math.max(1, Math.min(2.2, fit));
      const cx = local.left + local.width / 2, cy = local.top + local.height / 2;
      const viewH = Math.min(f.height, window.innerHeight * 0.7);
      setView({ k, x: f.width / 2 - cx * k, y: viewH / 2 - cy * k });
    }, 60);
    return () => clearTimeout(timer);
  }, [visible, board, instanceId]);

  return (
    <div ref={frameRef} data-lens={instanceId} className="relative overflow-hidden">
      <div ref={innerRef} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`, transformOrigin: '0 0', transition: 'transform 0.9s cubic-bezier(0.22, 0.9, 0.3, 1)' }}>
        {children}
      </div>
    </div>
  );
};

/** What the board zooms to, on screen, or null for the whole activity. */
function lensTarget(board: BoardView, instanceId: string): DOMRect | null {
  const root = sectionEl(instanceId);
  if (!root) return null;
  if (board.show === 'opening') {
    if (board.focus === 'wonders') {
      const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-pip-object^="wonder-"]')).map(e => e.getBoundingClientRect());
      return cards.length ? union(cards) : null;
    }
    if (board.focus === 'picture') {
      const pic = root.querySelector<HTMLElement>('[data-pip-object="picture"]');
      return pic ? pic.getBoundingClientRect() : null;
    }
    return null;
  }
  if (board.show === 'activity' && board.zoom) {
    const img = pictureOf(instanceId);
    if (!img) return null;
    // Some of the picture around the part, so the child sees where it sits.
    const r = boxRect(img, board.zoom);
    const pad = Math.max(r.width, r.height) * 0.6;
    return new DOMRect(r.left - pad, r.top - pad, r.width + pad * 2, r.height + pad * 2);
  }
  return null;
}

/** The map of the lesson: its parts as big tiles. The one Pip is naming lights up; done ones are checked. */
const MapBoard: React.FC<{ tiles: MapTile[]; lit: number | null; progress: { tile: number; done: number[] }; onTile: (i: number) => void }> = ({ tiles, lit, progress, onTile }) => {
  // While Pip names the parts, they light up one after another.
  const [step, setStep] = useState(0);
  useEffect(() => {
    setStep(0);
    const timer = setInterval(() => setStep(s => s + 1), 1400);
    return () => clearInterval(timer);
  }, [tiles.length]);
  const glowing = lit ?? (progress.done.length === 0 && step < tiles.length ? step : null);
  return (
    <div className="grid min-h-[64vh] grid-cols-1 place-content-center gap-5 sm:grid-cols-2" data-map>
      {tiles.map((t, i) => {
        const done = progress.done.includes(i);
        const on = glowing === i;
        return (
          <motion.button key={i} type="button" onClick={() => onTile(i)} data-tile={i}
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: on ? -6 : 0, scale: on ? 1.04 : 1 }}
            transition={{ delay: i * 0.12, duration: 0.4 }}
            className={`flex min-h-[150px] flex-col items-center justify-center gap-3 rounded-3xl border p-6 text-center text-2xl font-semibold transition-colors ${
              on ? 'border-cyan-300/80 bg-cyan-400/15 text-cyan-50 shadow-[0_0_30px_rgba(103,232,249,0.35)]'
                : done ? 'border-emerald-300/40 bg-emerald-400/10 text-emerald-100' : 'border-white/10 bg-slate-900/50 text-slate-200 hover:bg-white/5'}`}>
            <span className={`flex h-11 w-11 items-center justify-center rounded-full text-lg ${done ? 'bg-emerald-400/20' : 'bg-white/10'}`}>
              {done ? <Check className="h-6 w-6 text-emerald-300" /> : i + 1}
            </span>
            {t.title}
          </motion.button>
        );
      })}
    </div>
  );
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
        const next = boxRect(img, ring.box);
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
      data-part-ring={ring.box.name}
      className="pointer-events-none fixed z-[60] rounded-2xl border-4 border-cyan-300 shadow-[0_0_24px_6px_rgba(103,232,249,0.55)] animate-pulse"
      style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }}
    />,
    document.body,
  );
};
