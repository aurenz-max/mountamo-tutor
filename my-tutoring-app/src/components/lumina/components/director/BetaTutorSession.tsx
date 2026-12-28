'use client';
/**
 * The beta tutor session (Chris, 2026-12-28): the tutor builds the lesson as it teaches. The lesson opens with only its
 * objectives; for each one the tutor agent picks the one smallest activity that teaches it (`/api/lumina/director`,
 * kind 'piece'), the lesson build makes just that activity, Pip teaches it, the child works it, and the activity's own
 * result decides in code what comes next (`service/director/beta/pieces.ts`): right moves on, a miss gets a different
 * piece for the same idea, the second miss moves on. The next piece is built while the child works.
 *
 * The board is never a bare spinner (Chris, 2026-12-28): whenever no piece is ready it shows something of the lesson's own
 * to look at and tap (`beta/board.ts`), and Pip teaches from it. While the child waits only quick pieces are asked for, and
 * a piece that takes too long is raced by another; the slow, model-written ones are only built two ideas ahead.
 *
 * Pip says only the lines this session sends (backend director mode). Design: the "Beta: the tutor builds the lesson as
 * it teaches" doc (2026-12-28).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useLuminaAIContext } from '@/contexts/LuminaAIContext';
import { useEvaluationContext } from '../../evaluation';
import type { IntroBriefingData, ManifestItem, OrderedComponent } from '../../types';
import { buildCompleteExhibitFromManifestStreaming } from '../../service/lessonApi';
import { activityWords, directorActivities } from '../../service/director/lessonActivities';
import type { DirectorMove } from '../../service/director/plan';
import { getPrimitive } from '../../config/primitiveRegistry';
import {
  NONE_FITS, addTry, currentObjective, pieceManifest, recordResult, resultOf, startObjectives,
  type ObjectiveRun, type PieceChoice, type PieceLines, type PiecePick, type PieceResult,
} from '../../service/director/beta/pieces';
import type { LessonObjective } from '../../service/manifest/flattenManifest';
import { OrderedSection } from '../ManifestOrderRenderer';
import { OnBoardProvider } from './onBoard';
import { useLessonWorkspace } from '../live-activity/LessonWorkspace';
import { lessonPrimitiveContext } from '../live-activity/lessonWorkspacePlan';
import { PipCharacter } from '../PipCharacter';
import { boardLines, foundLine, notFoundLine, tapLine, waitingBoard } from '../../service/director/beta/board';
import { taskLine } from '../live-activity/runtime/contract';
import { usePipScene } from '../../pip/PipSurfaceContext';
import { WaitingBoard } from './WaitingBoard';

/** If Pip's voice never starts for a line, the lesson goes on after this long. */
const NO_VOICE_MS = 8000;
/** Her audio can pause between pieces of one line: she is done when it has been quiet this long. */
const QUIET_MS = 700;

/** While the child waits, a second quick piece is started when the first has not come after this long. */
const SECOND_PIECE_MS = 12_000;
/** No piece after this long: the lesson goes on to the next idea. */
const GIVE_UP_MS = 45_000;
/** The same, when only a slow activity teaches the idea. */
const GIVE_UP_SLOW_MS = 100_000;
/** After her lines on the waiting board, Pip leaves the child this long before the next one. */
const EXPLORE_MS = 6000;
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

/** A piece made ready: the agent's pick and the built activity. */
interface ReadyPiece { objectiveId: string; pick: PiecePick; section: OrderedComponent; item: ManifestItem }

async function post<T>(url: string, body: unknown): Promise<T | null> {
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return res.ok ? (await res.json()) as T : null;
  } catch { return null; }
}

export const BetaTutorSession: React.FC<{
  /** The lesson's sections so far: the brief, then each piece as it is added. */
  sections: OrderedComponent[];
  topic: string;
  gradeLevel: string;
  subject?: string;
  brief: IntroBriefingData;
  objectives: LessonObjective[];
  /** Adds a built piece to the lesson, so the providers (evaluation, workspace, tutor context) know it. */
  onPiece: (section: OrderedComponent, item: ManifestItem) => void;
  onDetailItemClick?: (item: string) => void;
  onFinished?: () => void;
}> = ({ sections, topic, gradeLevel, subject, brief, objectives, onPiece, onDetailItemClick, onFinished }) => {
  const ai = useLuminaAIContext();
  const evaluation = useEvaluationContext();
  const workspace = useLessonWorkspace();
  const aiRef = useRef(ai); aiRef.current = ai;
  const evaluationRef = useRef(evaluation); evaluationRef.current = evaluation;
  const workspaceRef = useRef(workspace); workspaceRef.current = workspace;
  const sectionsRef = useRef(sections); sectionsRef.current = sections;

  const [runs, setRuns] = useState<ObjectiveRun[]>(() => startObjectives(objectives));
  const runsRef = useRef(runs);
  const setRunsBoth = (next: ObjectiveRun[]) => { runsRef.current = next; setRuns(next); };
  const [shown, setShown] = useState<string | null>(null);
  const [building, setBuilding] = useState(false);
  const [talking, setTalking] = useState(false);
  const [finished, setFinished] = useState(false);
  const recent = useRef<string[]>([]);
  const remember = (line: string) => { recent.current = [...recent.current, line].slice(-10); };
  const log = (event: string, fields: Record<string, unknown> = {}) =>
    aiRef.current.sendActivityMessage({ type: 'director_event', event: `beta-${event}`, activityId: shownRef.current, ...fields });
  const shownRef = useRef<string | null>(null);

  // ── Pip's voice: a line, and a promise that she has finished it ──────────
  const speech = useRef({ resolve: null as (() => void) | null, heard: false, quiet: 0 as ReturnType<typeof setTimeout> | 0, noVoice: 0 as ReturnType<typeof setTimeout> | 0 });
  const finishLine = useCallback(() => {
    const s = speech.current;
    if (s.noVoice) clearTimeout(s.noVoice);
    if (s.quiet) clearTimeout(s.quiet);
    s.noVoice = 0; s.quiet = 0;
    const r = s.resolve; s.resolve = null;
    r?.();
  }, []);
  const say = useCallback((line: string | undefined): Promise<void> => {
    if (!line?.trim()) return Promise.resolve();
    remember(`Pip: ${line}`);
    log('say', { line });
    finishLine();
    return new Promise<void>(resolve => {
      const s = speech.current;
      s.resolve = resolve; s.heard = false;
      s.noVoice = setTimeout(() => { if (!speech.current.heard) finishLine(); }, NO_VOICE_MS);
      aiRef.current.sendText('(the tutor\'s line)', { say: line });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishLine]);
  useEffect(() => {
    const s = speech.current;
    setTalking(ai.isAudioPlaying);
    if (ai.isAudioPlaying) {
      if (s.resolve) s.heard = true;
      if (s.quiet) { clearTimeout(s.quiet); s.quiet = 0; }
      return;
    }
    if (s.resolve && s.heard) s.quiet = setTimeout(() => { s.quiet = 0; finishLine(); }, QUIET_MS);
  }, [ai.isAudioPlaying, finishLine]);

  // ── A piece's result: the activity's own evaluation ─────────────────────
  const waiting = useRef<{ instanceId: string; resolve: (r: PieceResult | 'skip') => void } | null>(null);
  useEffect(() => {
    const w = waiting.current;
    if (!w) return;
    const result = (evaluation?.finishedResults ?? []).find(r => r.instanceId === w.instanceId);
    if (!result) return;
    waiting.current = null;
    log('result', { piece: w.instanceId, score: result.score, success: result.success });
    w.resolve(resultOf(result));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evaluation?.finishedResults]);
  const resultFor = (instanceId: string) => new Promise<PieceResult | 'skip'>(resolve => {
    waiting.current = { instanceId, resolve };
    // It may already be in: a child who finished while Pip was still talking (the lesson's closure is from its first render).
    const done = (evaluationRef.current?.finishedResults ?? []).find(r => r.instanceId === instanceId);
    if (done) { waiting.current = null; resolve(resultOf(done)); }
  });

  // ── Asking for and building a piece ──────────────────────────────────────
  const seq = useRef(0);
  /** `quick`: the child is waiting. `onPick` is told the pick, so a second piece asked for meanwhile is a different one. */
  const readyPiece = useCallback(async (run: ObjectiveRun, quick: boolean, avoid: string[] = [], onPick?: (componentId: string) => void): Promise<ReadyPiece | 'none' | null> => {
    const t0 = Date.now();
    const ask = {
      kind: 'piece', topic, gradeLevel,
      objective: { id: run.objective.id, text: run.objective.text },
      others: runsRef.current.filter(r => r.objective.id !== run.objective.id).map(r => r.objective.text),
      tried: run.tries.map(t => ({ componentId: t.componentId, evalMode: t.evalMode, title: sectionsRef.current.find(s => s.instanceId === t.instanceId)?.title ?? t.componentId, result: t.result })),
      recent: recent.current, quick, avoid,
    };
    type Reply = { result: PieceChoice | null; why?: string; usd?: number };
    let reply = await post<Reply>('/api/lumina/director', ask);
    // One dropped request must not cost the child an idea.
    if (!reply) { await wait(800); reply = await post<Reply>('/api/lumina/director', ask); }
    const choice = reply?.result ?? null;
    log('pick', { objective: run.objective.id, quick, pick: choice ? `${choice.componentId}/${choice.evalMode}` : null, why: choice?.why ?? reply?.why ?? 'no reply', usd: reply?.usd ?? null, ms: Date.now() - t0 });
    if (!choice) return null;
    if (choice.componentId === NONE_FITS) return 'none';
    onPick?.(choice.componentId);
    const instanceId = `beta-${++seq.current}-${choice.componentId.replace(':', '-')}`;
    const manifest = pieceManifest({ topic, gradeLevel, subject, objective: run.objective, pick: choice, instanceId });
    let section: OrderedComponent | undefined;
    try {
      const t1 = Date.now();
      const exhibit = await buildCompleteExhibitFromManifestStreaming(manifest, brief);
      section = exhibit.orderedComponents?.find(c => c.instanceId === instanceId);
      log('built', { piece: instanceId, ok: Boolean(section), ms: Date.now() - t1 });
    } catch (e) {
      log('built', { piece: instanceId, ok: false, error: e instanceof Error ? e.message : 'error' });
    }
    const item = manifest.layout?.find(i => i.instanceId === instanceId);
    if (!section || !item) return null;
    // Pip's lines are written from what the piece really shows, so she never describes a frame that is not there.
    const t2 = Date.now();
    const lines = await post<{ result: PieceLines | null; why?: string; usd?: number }>('/api/lumina/director', {
      kind: 'piece-lines', topic, gradeLevel, objective: { id: run.objective.id, text: run.objective.text },
      piece: { componentId: choice.componentId, evalMode: choice.evalMode, title: choice.title, intent: choice.intent },
      content: activityWords(section.data, 400), afterMiss: run.tries.some(t => t.result === 'miss'),
    });
    log('lines', { piece: instanceId, ok: Boolean(lines?.result), why: lines?.why ?? null, usd: lines?.usd ?? null, ms: Date.now() - t2 });
    // No lines: the piece still runs, with a plain hand-over and nothing that could describe it wrongly.
    const said: PieceLines = lines?.result ?? { open: '', teach: [], handOver: 'Your turn! Give it a try.', right: 'Yes, you did it!', miss: 'Let\'s look at that one again together.' };
    // A picture card asks for each part itself; a hand-over that names another one ("Can you find the arm?") sends the child there.
    if (choice.componentId === 'picture-card') said.handOver = 'Your turn!';
    return { objectiveId: run.objective.id, pick: { ...choice, ...said }, section, item };
  }, [topic, gradeLevel, subject, brief]);

  /**
   * The piece for an objective while the child waits: the one built ahead if there is one, against a quick one started now
   * (or after a while, when the first is itself quick). The first ready wins; nothing is waited on past `GIVE_UP_MS`.
   */
  const pieceNow = (run: ObjectiveRun, ahead: Promise<ReadyPiece | 'none' | null> | undefined) => new Promise<ReadyPiece | 'none' | null>(resolve => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let open = 0, nothingFits = false, settled = false, second = false;
    const picked: string[] = [];
    const settle = (p: ReadyPiece | 'none' | null, why: string) => {
      if (settled) return;
      settled = true; timers.forEach(clearTimeout);
      log('ready', { objective: run.objective.id, why });
      resolve(p);
    };
    const enter = (p: Promise<ReadyPiece | 'none' | null>, name: string) => {
      open++;
      void p.catch(() => null).then(r => {
        open--;
        if (settled) return;
        if (r && r !== 'none') { settle(r, name); return; }
        if (r === 'none') nothingFits = true;
        // Failed or nothing fits: try the second at once, and stop when nothing is left to wait for.
        if (!second) startSecond('the first gave nothing'); else if (!open) settle(nothingFits ? 'none' : null, 'nothing came');
      });
    };
    const startSecond = (why: string) => {
      if (settled || second) return;
      second = true;
      log('second', { objective: run.objective.id, why, avoid: picked });
      // No quick activity teaches this idea: a slow one is worth the wait, with the board to teach from meanwhile.
      if (nothingFits) { clearTimeout(giveUp); timers.push(setTimeout(() => settle(null, 'gave up'), GIVE_UP_SLOW_MS)); }
      enter(readyPiece(run, !nothingFits, picked.slice()), 'second');
    };
    const giveUp = setTimeout(() => settle(null, 'gave up'), GIVE_UP_MS);
    timers.push(giveUp);
    if (ahead) {
      enter(ahead, 'built ahead');
      // A tick, so a piece that is already built wins without asking for another.
      timers.push(setTimeout(() => startSecond('the one built ahead is not ready'), 300));
    } else {
      enter(readyPiece(run, true, [], c => picked.push(c)), 'first');
      timers.push(setTimeout(() => startSecond('the first is slow'), SECOND_PIECE_MS));
    }
  });

  // ── The board while no piece is on it ───────────────────────────────────
  const [board] = useState(() => waitingBoard(topic, objectives.map(o => o.text), brief));
  const [about, setAbout] = useState<string | null>(null);
  const [linesLeft] = useState(() => ({ current: boardLines(board) }));
  /** The part Pip asked the child to tap, until it is found. */
  const finding = useRef<string | null>(null);
  const tapped = useRef<string | null>(null);
  const wake = useRef<(() => void) | null>(null);
  const onBoardTap = (name: string) => { tapped.current = name; log('tap', { name }); wake.current?.(); };
  /** Pip teaches from the board until the piece is ready: her next line, or what the child just tapped. She finishes her sentence. */
  const teachWhile = async <T,>(piece: Promise<T>): Promise<T> => {
    let ready = false;
    void piece.then(() => { ready = true; wake.current?.(); });
    const done = () => ready || !liveRef.current;
    // Already built: straight to it.
    await Promise.race([piece, wait(400)]);
    // Not ready: the finished piece makes way for the waiting board.
    if (!done()) { shownRef.current = null; setShown(null); }
    while (!done()) {
      const name = tapped.current; tapped.current = null;
      const find = finding.current;
      if (name && find) {
        const got = name === find;
        log('find', { asked: find, tapped: name, right: got });
        if (got) finding.current = null;
        setAbout(got ? name : null);
        await say(got ? foundLine(find) : notFoundLine(name, find));
        if (!got && !done() && !tapped.current) { await Promise.race([new Promise<void>(r => { wake.current = r; }), wait(EXPLORE_MS)]); wake.current = null; }
        continue;
      }
      const next = name ? { say: tapLine(board, name), about: name, find: undefined } : linesLeft.current.shift();
      finding.current = next?.find ?? null;
      if (next?.say) {
        setAbout(next.about);
        await say(next.say);
      }
      // The child's turn: to look and tap. A tap or the piece ends it at once.
      if (!done() && !tapped.current) {
        await Promise.race([new Promise<void>(r => { wake.current = r; }), wait(next?.about && !name ? 300 : EXPLORE_MS)]);
        wake.current = null;
      }
    }
    setAbout(null);
    finding.current = null;
    return piece;
  };

  // ── What the child says: the director answers ────────────────────────────
  const skip = useRef<(() => void) | null>(null);
  useEffect(() => ai.subscribeLearnerWords(text => {
    remember(`Child: ${text}`);
    const id = shownRef.current;
    const pieces = sectionsRef.current.filter(s => s.componentId !== 'curator-brief');
    if (!id || !pieces.length) return;
    // An answer to the piece's own spoken question belongs to the item's boss path (the workspace writes Pip's reply and
    // the dialogue observer judges it); a second reply from here would talk over it. Only "next" still moves on.
    const task = workspaceRef.current?.runtime.getSnapshot().task;
    if (task?.demand?.response === 'speech' && !/\b(next|skip)\b/i.test(text)) return;
    const activities = directorActivities(pieces, kind => Boolean(getPrimitive(kind as OrderedComponent['componentId'])?.supportsEvaluation));
    void post<{ result: DirectorMove | null }>('/api/lumina/director', { kind: 'move', topic, activities, activityId: id, recent: recent.current, said: text })
      .then(reply => {
        const move = reply?.result;
        log('move', { said: text, move: move?.move ?? null, say: move?.say ?? null });
        if (!move) return;
        void say(move.say);
        // "Next!" on a piece: the child wants to move on, and the lesson does.
        if (move.move === 'next') skip.current?.();
      });
  }), [ai, topic, say]);

  // ── The lesson ───────────────────────────────────────────────────────────
  // The lesson runs once, and stops only when the session really unmounts (React's dev double mount runs the
  // effects twice; a flag owned by the first run would stop the lesson it started).
  const started = useRef(false);
  const liveRef = useRef(true);
  useEffect(() => { liveRef.current = true; return () => { liveRef.current = false; }; }, []);
  useEffect(() => {
    if (!ai.isConnected || started.current) return;
    started.current = true;
    void (async () => {
      try { await lesson(); } catch (e) { log('error', { error: e instanceof Error ? e.message : String(e) }); }
    })();
    async function lesson() {
      const first = currentObjective(runsRef.current);
      if (!first) return;
      setBuilding(true);
      // The first piece is a quick one, made while Pip says hello.
      let firstPiece: ReturnType<typeof pieceNow> | null = pieceNow(first, undefined);
      // Pieces built ahead while the child works, by objective.
      const ahead = new Map<string, Promise<ReadyPiece | 'none' | null>>();
      await say(`Hi, I'm Pip! Today we're learning about ${topic}. Let's get started!`);
      while (liveRef.current) {
        const run = currentObjective(runsRef.current);
        if (!run) break;
        setBuilding(true);
        const coming: ReturnType<typeof pieceNow> = firstPiece ?? pieceNow(run, ahead.get(run.objective.id));
        firstPiece = null;
        ahead.delete(run.objective.id);
        const piece: ReadyPiece | 'none' | null = await teachWhile(coming);
        if (!liveRef.current) return;
        if (!piece || piece === 'none') {
          log('no-piece', { objective: run.objective.id, why: piece === 'none' ? 'nothing on the menu teaches it' : 'pick or build failed' });
          setRunsBoth(runsRef.current.map(r => (r.objective.id === run.objective.id ? { ...r, status: 'moved_on' } : r)));
          continue;
        }
        const { pick, section, item } = piece;
        log('show', { piece: section.instanceId, objective: run.objective.id });
        remember(`Done in this lesson: ${pick.componentId}/${pick.evalMode}`);
        setRunsBoth(addTry(runsRef.current, run.objective.id, { instanceId: section.instanceId, componentId: pick.componentId, evalMode: pick.evalMode }));
        onPiece(section, item);
        setBuilding(false);
        shownRef.current = section.instanceId;
        setShown(section.instanceId);
        // While Pip teaches and the child works, the next objective's piece is built, so a right answer does not wait.
        // The very next one is a quick one: a child can finish a piece in half a minute, and a slow one took 104 s. The one
        // after that has a whole piece's time to be made, so it may be any activity.
        runsRef.current.filter(r => r.status === 'open' && r.objective.id !== run.objective.id).slice(0, 2).forEach((r, i) => {
          if (!ahead.has(r.objective.id)) ahead.set(r.objective.id, readyPiece(r, i === 0));
        });
        await say(pick.open);
        for (const t of pick.teach) await say(t);
        await say(pick.handOver);
        // The activity's own first task, said in full: under the director nobody else says it, and a pre-reader cannot read it.
        const task = workspaceRef.current?.runtime.getSnapshot();
        if (task?.instanceId === section.instanceId && task.task?.phase === 'working') await say(taskLine(task.task).say);

        const result = await Promise.race([resultFor(section.instanceId), new Promise<'skip'>(r => { skip.current = () => r('skip'); })]);
        skip.current = null;
        waiting.current = null;
        if (!liveRef.current) return;
        if (result === 'skip') {
          log('skipped', { piece: section.instanceId });
          setRunsBoth(runsRef.current.map(r => (r.objective.id === run.objective.id ? { ...r, status: 'moved_on' } : r)));
          continue;
        }
        const [nextRuns, decision] = recordResult(runsRef.current, section.instanceId, result);
        setRunsBoth(nextRuns);
        log('decision', { piece: section.instanceId, result, decision });
        // A miss stays on this objective ('again'): the loop asks for a different piece, and the one built ahead waits its turn.
        await say(result === 'right' ? pick.right : pick.miss);
      }
      if (!liveRef.current) return;
      setBuilding(false);
      shownRef.current = null;
      setShown(null);
      // No piece at all (a topic the beta's activities do not teach yet): say so plainly, never "You did it!".
      // "You did it" only when the child got one right; otherwise thanks for trying.
      const taught = runsRef.current.some(r => r.tries.length > 0);
      const gotOne = runsRef.current.some(r => r.status === 'got');
      await say(gotOne ? 'You did it! Great work today.' : taught ? 'Thanks for playing with me! We can try these again soon.'
        : 'I don\'t have a game for this one yet. Let\'s pick another topic!');
      setFinished(true);
      log('finished', { runs: runsRef.current.map(r => ({ id: r.objective.id, status: r.status, tries: r.tries.map(t => t.result) })) });
      onFinished?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ai.isConnected]);

  // The piece on the board is the one the tutor context and the workspace attend to.
  const { sessionMode, isConnected, switchPrimitive } = ai;
  useEffect(() => {
    if (!shown) return;
    const section = sections.find(s => s.instanceId === shown);
    if (!section) return;
    workspaceRef.current?.focus(section.instanceId);
    if (sessionMode === 'lesson' && isConnected) switchPrimitive(lessonPrimitiveContext(section, workspaceRef.current?.items.get(section.instanceId)));
  }, [shown, sections, sessionMode, isConnected, switchPrimitive]);

  // A picture that moves Pip into its own scene has her there; she is never on screen twice.
  const inScene = usePipScene().surface !== null;
  const pieces = sections.filter(s => s.componentId !== 'curator-brief' && s.audience !== 'caregiver');
  const current = currentObjective(runs);
  return (
    <div className="mx-auto flex w-full max-w-7xl gap-6 px-2 pb-10" data-tutor-beta>
      <aside className="sticky top-6 hidden h-fit w-44 shrink-0 flex-col items-center gap-3 pt-6 md:flex">
        {!inScene && <PipCharacter mood={talking ? 'speaking' : 'listening'} talking={talking} size={150} />}
      </aside>
      <section className="min-w-0 flex-1">
        {/* The lesson's ideas: the one Pip is teaching glows, and each gets a check when the child has it. */}
        <nav className="mb-4 flex flex-wrap gap-2" aria-label="What we're learning">
          {runs.map((r, i) => (
            <span key={r.objective.id} data-objective={r.objective.id} data-status={r.status}
              className={`flex h-10 min-w-10 items-center justify-center gap-2 rounded-full border px-3 text-base ${
                current?.objective.id === r.objective.id ? 'border-cyan-300/70 bg-cyan-400/15 text-cyan-100'
                  : r.status === 'got' ? 'border-emerald-300/40 bg-emerald-400/10 text-emerald-100' : 'border-white/10 bg-slate-900/40 text-slate-400'}`}>
              {r.status === 'got' ? <Check className="h-5 w-5 text-emerald-300" /> : i + 1}
            </span>
          ))}
        </nav>
        <div className="relative min-h-[70vh] overflow-hidden rounded-3xl border border-white/10 bg-slate-950/40 p-4 backdrop-blur-xl" data-board={shown ? 'piece' : building ? 'building' : 'idle'}>
          {!shown && (
            <div className="flex min-h-[64vh] flex-col items-center justify-center gap-6 text-center" data-waiting={finished ? 'finished' : board.show}>
              {finished ? <Check className="h-20 w-20 text-emerald-300" /> : <WaitingBoard board={board} about={about} onTap={onBoardTap} />}
            </div>
          )}
          {/* Every piece stays mounted, so its work survives; only the one Pip is teaching shows. */}
          {pieces.map((section, i) => (
            <motion.div key={section.instanceId} initial={false} data-piece={section.instanceId}
              animate={{ opacity: section.instanceId === shown ? 1 : 0, x: section.instanceId === shown ? 0 : 40 }}
              transition={{ duration: 0.45, ease: [0.22, 0.9, 0.3, 1] }}
              style={{ display: section.instanceId === shown ? 'block' : 'none' }}>
              <OnBoardProvider shown={section.instanceId === shown}>
                <OrderedSection item={section} index={i} onDetailItemClick={onDetailItemClick} onTermClick={onDetailItemClick} hideChrome />
              </OnBoardProvider>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
};
