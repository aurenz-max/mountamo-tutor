/**
 * The canvas tester's route: author one agent canvas (streamed, one JSON object per line: `progress` for each kit step,
 * then `result` or `error`), list the saved canvases in qa/canvas and the ones packed into the app with what the gallery shows of each, serve one
 * screenshot of a saved canvas (`?shot=<name>&problem=<n>&kind=rest|miss|proof`), and read one back as a lesson
 * (`?name=`). Authoring calls the model and needs Chromium on the host, so this is a development tool, not a lesson path.
 */
import { NextRequest, NextResponse } from 'next/server';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { authorCanvas } from '@/components/lumina/service/agent-kit/canvas/canvasAuthor';
import { canvasDir } from '@/components/lumina/service/core/agent-canvas/canvasDir';
import { openedCanvas, packedCanvas, packedIds, packedListing, servedIds } from '@/components/lumina/service/core/agent-canvas/packedCanvas';
import { withDataScope } from '@/components/lumina/service/aiProvider/dataScope';
import { withKitTrace } from '@/components/lumina/service/agent-kit/trace';
import { canvasLesson, isCanvasSet, wrongPlay, type CanvasSet } from '@/components/lumina/service/core/agent-canvas/canvasLesson';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DIR = canvasDir;
const NAME = /^[a-z0-9][a-z0-9-]{0,80}$/i;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'canvas';

type ShotKind = 'rest' | 'miss' | 'proof';
const KINDS: ShotKind[] = ['rest', 'miss', 'proof'];
interface SavedPlay { version: number; steps: unknown[]; afterGoal: boolean | null; errors?: string[]; stepErrors?: string[]; kept?: string; png?: string }
interface SavedCanvas {
  title?: string; ask?: string; goal?: string;
  request?: { topic?: string; grade?: string; objective?: string };
  problems?: Array<{ ask?: string; goal?: string }>;
  agentDebug?: { spec?: string; costUsd?: number; seconds?: number; playLog?: SavedPlay[] };
}

/**
 * Where one screenshot of a saved canvas lives. A spec keeps three files per problem (written by `canvas-check`); an
 * authored run keeps its plays inside the JSON; the first three runs kept two files beside the JSON. `load` reads the
 * saved JSON (0.2-1 MB) only when the screenshot is not a spec file.
 */
function findShot(name: string, load: () => SavedCanvas, problem: number, kind: ShotKind): { file: string } | { b64: string } | null {
  const specFile = join(DIR(), 'specs', name, 'plays', `${problem}-${kind}.png`);
  if (existsSync(specFile)) return { file: specFile };
  const saved = load();
  const plays = saved.agentDebug?.playLog ?? [];
  if (saved.problems?.length) {
    const play = plays.find(p => p.kept === `problem ${problem} ${kind}`);
    return play?.png ? { b64: play.png } : null;
  }
  if (problem !== 1) return null;
  const clean = plays.filter(p => p.png && !p.errors?.length && !p.stepErrors?.length);
  // The miss is the one the lesson serves (canvasLesson), so the gallery shows what the child would see.
  const play = kind === 'rest' ? clean.filter(p => !p.steps.length).at(-1)
    : kind === 'proof' ? clean.filter(p => p.afterGoal === true).at(-1)
    : wrongPlay(plays);
  if (play?.png) return { b64: play.png };
  const legacy = join(DIR(), `${name}-${kind}.png`);
  return existsSync(legacy) ? { file: legacy } : null;
}

/**
 * What the gallery shows of one saved canvas. Cached by the file's modified time, in memory and in `.cache/`: the files
 * are 0.2-0.8 MB each, so reading them all again after every server start made the gallery slow to open.
 */
const INDEX = () => join(DIR(), '.cache', 'gallery.json');
type Listed = { modified: number; entry: Record<string, unknown> };
let listed: Map<string, Listed> | null = null;
function readIndex(): Map<string, Listed> {
  try { return new Map(Object.entries(JSON.parse(readFileSync(INDEX(), 'utf8')) as Record<string, Listed>)); } catch { return new Map(); }
}
/** The index is a convenience: a failed write (a read-only host) only means the next start reads the files again. */
function writeIndex(): void {
  try {
    mkdirSync(join(DIR(), '.cache'), { recursive: true });
    writeFileSync(INDEX(), JSON.stringify(Object.fromEntries(listed ?? [])));
  } catch { /* see above */ }
}
function listEntry(name: string, listed: Map<string, Listed>): Record<string, unknown> | null {
  const file = join(DIR(), `${name}.json`);
  try {
    const modified = statSync(file).mtimeMs;
    const hit = listed.get(name);
    if (hit?.modified === modified) return hit.entry;
    const d = JSON.parse(readFileSync(file, 'utf8')) as SavedCanvas;
    const problems = (d.problems?.length ? d.problems : [{ ask: d.ask, goal: d.goal }]).map((p, i) => ({
      ask: p.ask ?? d.ask ?? '', goal: p.goal ?? d.goal ?? '', shots: KINDS.filter(kind => findShot(name, () => d, i + 1, kind)),
    }));
    const entry = {
      name, title: d.title ?? name, topic: d.request?.topic ?? '', grade: d.request?.grade ?? '', objective: d.request?.objective ?? '',
      kind: d.problems?.length ? 'spec' : 'run', problems, modified,
      ...(typeof d.agentDebug?.costUsd === 'number' ? { costUsd: d.agentDebug.costUsd } : {}),
      ...(typeof d.agentDebug?.seconds === 'number' ? { seconds: d.agentDebug.seconds } : {}),
    };
    listed.set(name, { modified, entry });
    return entry;
  } catch { return null; }
}

export async function GET(request: NextRequest) {
  const query = new URL(request.url).searchParams;

  const shot = query.get('shot');
  if (shot) {
    const file = join(DIR(), `${shot}.json`);
    const kind = query.get('kind') as ShotKind;
    const problem = Number(query.get('problem') ?? 1);
    if (!NAME.test(shot) || !existsSync(file) || !KINDS.includes(kind) || !Number.isInteger(problem)) return NextResponse.json({ error: 'no such screenshot' }, { status: 404 });
    const found = findShot(shot, () => JSON.parse(readFileSync(file, 'utf8')) as SavedCanvas, problem, kind);
    if (!found) return NextResponse.json({ error: 'no such screenshot' }, { status: 404 });
    const bytes = 'file' in found ? readFileSync(found.file) : Buffer.from(found.b64, 'base64');
    // The gallery adds the file's modified time to the URL, so a re-checked spec gets fresh screenshots.
    return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=86400' } });
  }

  const name = query.get('name');
  if (name) {
    const file = join(DIR(), `${name}.json`);
    const ok = NAME.test(name);
    const saved = openedCanvas(ok ? await packedCanvas(name) : null, ok && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null) as any;
    if (!saved) return NextResponse.json({ error: 'no such saved canvas' }, { status: 404 });
    // The lesson is rebuilt from the saved source, so an older run plays in the current page shell.
    try { return NextResponse.json({ ...saved, lesson: canvasLesson(saved, { grade: saved.request?.grade, rebuild: true, id: name, ...(isCanvasSet(query.get('set')) ? { set: query.get('set') as CanvasSet } : {}) }) }); }
    catch (e) { return NextResponse.json({ ...saved, lessonError: e instanceof Error ? e.message : String(e) }); }
  }

  listed ??= readIndex();
  const known = listed;
  const before = new Map(known);
  const runs = !existsSync(DIR()) ? [] : readdirSync(DIR()).filter(f => f.endsWith('.json'))
    .map(f => listEntry(f.replace(/\.json$/, ''), known)).filter((r): r is Record<string, unknown> => !!r)
    .sort((a, b) => (b.modified as number) - (a.modified as number));
  if (Array.from(known).some(([name, e]) => before.get(name) !== e)) writeIndex();
  const here = new Set(runs.map(r => r.name)), served = servedIds();
  // Checked on another machine: it has no file here, so it goes first, as the newest to this one.
  const packed = (await Promise.all(packedIds().filter(id => !here.has(id)).map(packedCanvas))).flatMap(c => (c ? [packedListing(c)] : []));
  return NextResponse.json({ runs: [...packed, ...runs].map(r => ({ ...r, library: served.has(String(r.name)) })) });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({})) as { topic?: string; grade?: string; objective?: string };
  const ask = { topic: String(body.topic ?? '').trim(), grade: String(body.grade ?? 'grade 4').trim(), ...(body.objective?.trim() ? { objective: body.objective.trim() } : {}) };
  if (!ask.topic) return NextResponse.json({ error: 'topic is required' }, { status: 400 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      // A closed tab must not stop or crash the run, so a failed send is ignored.
      const send = (event: Record<string, unknown>) => { try { controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`)); } catch { /* the reader left */ } };
      void withKitTrace(event => send({ type: 'progress', event }), () => withDataScope('content', () => authorCanvas(ask)))
        .then((data) => {
          // The canvas ships as written: `ask` is the tutor's line, so the request rides beside it as `request`.
          const saved = { request: ask, ...data };
          let name: string | undefined;
          try {
            mkdirSync(DIR(), { recursive: true });
            name = `${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}-${slug(data.title)}`;
            writeFileSync(join(DIR(), `${name}.json`), JSON.stringify(saved, null, 2));
          } catch { name = undefined; }
          send({ type: 'result', result: { ...saved, savedAs: name, lesson: canvasLesson(data, { grade: ask.grade }) } });
        }, (error: unknown) => send({ type: 'error', error: error instanceof Error ? error.message : String(error) }))
        .finally(() => { try { controller.close(); } catch { /* already closed */ } });
    },
  });
  return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive' } });
}
