/**
 * The canvas stage (USER 2026-11-09): where a canvas author runs what it wrote, the way a coding agent runs its code.
 * It loads the canvas page in headless Chromium, does what a child could do (tap, drag, set a control, press a key,
 * wait), and reports what the page then says: whether its goal is met, its scene facts, its text, its errors, where
 * its named elements are, and a screenshot.
 *
 * Every step is real input. Nothing here reaches into the page's state, so a playthrough that ends with the goal met
 * is something a child could do.
 *
 * Authoring-time only: students load a finished canvas in a sandboxed iframe and no lesson server needs a browser.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Browser, Page } from 'playwright-core';
import { drawnThing } from '../../../things/things';
import { TEST_BROWSER_ARGS } from '../testBrowser.mjs';

const CHROME_DEFAULT = 'C:/Users/xbox3/AppData/Local/ms-playwright/chromium-1169/chrome-win/chrome.exe';
const SETTLE_MS = 250;
const MAX_WAIT_MS = 6000;
export const STAGE_WIDTH = 720;

/** One thing a child does. `target` and `to` are CSS selectors (or Playwright's text=...). */
export interface PlayStep {
  do: 'click' | 'drag' | 'set' | 'press' | 'wait' | 'voice' | 'hear' | 'voiceHeard' | 'said' | 'draw' | 'hold';
  target?: string;
  /** drag: where it ends, as an element... */
  to?: string;
  /** ...or as pixels moved from where it starts. */
  dx?: number; dy?: number;
  /** drag: pixels the end lands off its mark, for the precision probe (a young hand lands near, not on). */
  ox?: number; oy?: number;
  /** set: a kit control's label and its new value. */
  label?: string; value?: unknown;
  key?: string;
  /** wait: how long. voice: how long the child keeps making that sound. hold: how long the finger stays down on `target`. */
  ms?: number;
  /** voice: how loud the child is, 0-1 (the host's scale, `canvasVoice.ts`): about 0.25 is a soft voice, 0.8 a shout. */
  level?: number;
  /** hear: what the child says, as the host passes it on once the child stops talking. said: a spoken answer the tutor credited (the kit's useSaid). */
  text?: string;
  /** voiceHeard: how the decisions model heard the child's last turn ('soft', 'ordinary', 'loud', 'none'). */
  voice?: string;
  /** draw: one finger stroke through these points, in page pixels from the centre of `target`: [[0, -60], [60, 0], [0, 60]]. */
  path?: Array<[number, number]>;
  /** Screenshot the stage after this step, under this name, so a reviewer sees the screens between rest and the end. */
  shot?: string;
}

export interface Snapshot {
  /** What the page last reported with lumina.goal; null when it never did. */
  goal: boolean | null;
  scene: unknown;
  /** What the page last reported with lumina.answer (`canvasSpoken.ts`); null when it never did. */
  answer?: unknown;
  text: string;
  errors: string[];
}

export interface PlayResult {
  rest: Snapshot;
  after: Snapshot;
  /** A step that could not be done, in words. */
  stepErrors: string[];
  /** Elements with an id, in page pixels, so the author can aim a drag. */
  boxes: Array<{ id: string; x: number; y: number; w: number; h: number }>;
  png: Buffer;
  /** The stage at rest, before any step; taken only when `play` is asked for it. */
  restPng?: Buffer;
  /** Screenshots taken after steps that carry `shot`, in step order. */
  shots: Array<{ name: string; png: Buffer }>;
  /** Every emoji the page showed through the kit's Drawn (`drawnIssues` in things/things.ts judges them). */
  pics: string[];
  /** What `opts.inspect` returned after the last step (the canvas QA probes read layout here). */
  inspected?: unknown;
  /** The `hear` step right after which the goal turned true, in words: the page judged speech itself (`wordsIssues`). */
  wordsMetGoal?: string;
}

/** Whether a program reports its goal at all. Both authors (the AI loop and `canvas-check`) refuse one that never does. */
export const callsGoal = (source: string): boolean => /lumina\.goal\s*\(/.test(source);

/**
 * Principle 6 (PRINCIPLES.md, USER 2026-12-13: "did we use the tutor + decisions api or did we use some hardcoded audio
 * parser?"): a said answer is judged by the tutor against `lumina.answer`, through the boss's spoken path, never by the
 * page matching the words it heard. Heard words may move the world, so the child sees they were heard; they never meet
 * the goal. Both authors' gates refuse a play where they did.
 */
export function wordsIssues(run: Pick<PlayResult, 'wordsMetGoal'>): string[] {
  return run.wordsMetGoal ? [`hearing words met the goal (${run.wordsMetGoal}): the page judged speech itself. Let words move the world, but meet the goal only by hand, and report the said answer with lumina.answer so the tutor judges it`] : [];
}

/** What the canvas at rest says is wrong with it, before anyone plays it. The one rule both authors' gates share. */
export function restIssues(rest: Snapshot): string[] {
  if (rest.errors.length) return [`it does not run clean: ${rest.errors.slice(0, 2).join('; ')}`];
  const e: string[] = [];
  if (rest.goal === null) e.push('it never calls lumina.goal, so the lesson cannot tell when the child succeeds');
  if (rest.goal === true) e.push('the goal is met at rest, before the child does anything');
  if (rest.scene == null) e.push('it never calls lumina.scene, so the tutor cannot see what is on screen');
  return e;
}

const describe = (s: PlayStep) => `${s.do}${s.target ? ` ${s.target}` : ''}${s.label ? ` "${s.label}"` : ''}${s.text ? ` "${s.text}"` : ''}${s.level != null ? ` ${s.level}` : ''}`;

export class CanvasStage {
  private browser: Promise<Browser | null> | null = null;

  private open(): Promise<Browser | null> {
    this.browser ??= (async () => {
      const exe = process.env.LUMINA_CHROME_PATH || (existsSync(CHROME_DEFAULT) ? CHROME_DEFAULT : undefined);
      if (!exe) return null;
      // Resolved at run time, never bundled: playwright-core is a dev dependency.
      const pkg = 'playwright-core';
      const { chromium } = await import(/* webpackIgnore: true */ /* @vite-ignore */ pkg) as typeof import('playwright-core');
      return chromium.launch({ args: TEST_BROWSER_ARGS, executablePath: exe, headless: true });
    })();
    return this.browser;
  }

  async close(): Promise<void> { const b = await this.browser; await b?.close(); this.browser = null; }

  /** Load the canvas fresh, do the steps, and report. Throws when the host has no browser. */
  async play(html: string, steps: readonly PlayStep[] = [], opts: { restShot?: boolean; inspect?: (page: Page) => Promise<unknown> } = {}): Promise<PlayResult> {
    const browser = await this.open();
    if (!browser) throw new Error('no browser on this host: a canvas is authored where Chromium is installed (LUMINA_CHROME_PATH)');
    const context = await browser.newContext({ viewport: { width: STAGE_WIDTH, height: 900 }, deviceScaleFactor: 1 });
    try {
      const page = await context.newPage();
      const pageErrors: string[] = [];
      page.on('pageerror', e => pageErrors.push(e.message));
      page.on('console', m => { if (m.type() === 'error') pageErrors.push(`console: ${m.text()}`); });
      await page.setContent(html, { waitUntil: 'load' });
      await page.waitForTimeout(SETTLE_MS);
      // A drawn scene or a thing to turn that the page asked for, sent the way the host sends it (`CanvasFrame`).
      for (const name of await page.evaluate(() => (window as unknown as { __lumina?: { drawn?: string[] } }).__lumina?.drawn ?? [])) {
        const read = (path: string) => { const file = join(process.cwd(), 'public', path); return existsSync(file) ? readFileSync(file) : null; };
        const live = name.startsWith('live/'), text = read(live ? `live-canvas/${name.slice(5)}.json` : name.startsWith('view/') ? `views/${name.slice(5)}.json` : name.startsWith('spin/') ? `drawn-spins/${name.slice(5)}.json` : `drawn-scenes/${name}.json`);
        const art = text ? JSON.parse(text.toString('utf8')) : null, bytes = live && art?.file ? read(art.file)?.toString('base64') : undefined;
        if (art && name.startsWith('view/')) for (const v of Object.values(art.views as Record<string, { file: string; src?: string }>)) v.src = `data:image/webp;base64,${read(`views/${v.file}`)?.toString('base64') ?? ''}`;
        await page.evaluate(({ data, bytes }) => new Promise<void>(done => {
          if (bytes && data.art) data.art.bytes = Uint8Array.from(atob(bytes), c => c.charCodeAt(0)).buffer;
          window.postMessage({ source: 'lumina-host', kind: 'drawn', data }, '*'); setTimeout(done, 400);
        }), { data: { name, art }, bytes });
        // Live 3D starts slowly without a graphics card: wait until it is up, or has said it cannot be.
        if (live && art) await page.waitForFunction(() => (window as unknown as { __lumina?: { live?: string } }).__lumina?.live, null, { timeout: 30_000 }).catch(() => pageErrors.push(`the live 3D "${name}" did not start`));
      }
      // The drawings the kit's Drawn asked for, at rest and after any step that brings in a new thing.
      const pics = new Set<string>();
      const sendPics = async () => {
        const asked = await page.evaluate(() => (window as unknown as { __lumina?: { pics?: string[] } }).__lumina?.pics ?? []), fresh = asked.filter(e => !pics.has(e));
        if (!fresh.length) return;
        const data: Record<string, unknown> = {};
        for (const e of fresh) {
          pics.add(e);
          const t = drawnThing(e);
          data[e] = t && { id: t.id, w: t.w, h: t.h, src: `data:image/webp;base64,${readFileSync(join(process.cwd(), 'public', t.src)).toString('base64')}` };
        }
        await page.evaluate(d => new Promise<void>(done => { window.postMessage({ source: 'lumina-host', kind: 'pics', data: d }, '*'); setTimeout(done, 150); }), data);
      };
      await sendPics();
      const snap = async (): Promise<Snapshot> => {
        const s = await page.evaluate(() => {
          const l = (window as unknown as { __lumina?: { errors: string[]; scene: unknown; goal: boolean | null; answer?: unknown } }).__lumina;
          return { goal: l?.goal ?? null, scene: l?.scene ?? null, answer: l?.answer ?? null, text: document.body.innerText, errors: l?.errors ?? ['the page did not start'] };
        });
        return { ...s, text: s.text.replace(/\s+/g, ' ').trim().slice(0, 700), errors: Array.from(new Set([...pageErrors, ...s.errors])).map(e => e.slice(0, 300)) };
      };
      const rest = await snap();
      const restPng = opts.restShot ? await page.locator('#root').screenshot({ timeout: 20_000 }) : undefined;
      const stepErrors: string[] = [];
      const shots: PlayResult['shots'] = [];
      // The last `hear` with no hand step since (waits and voice levels are not hands); the goal turning true then is
      // words meeting it (`wordsIssues`).
      let wordsMetGoal: string | undefined, heard: string | null = null, goal = rest.goal;
      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        try { await this.act(page, step); } catch (e) { stepErrors.push(`step ${i + 1} (${describe(step)}): ${(e instanceof Error ? e.message : String(e)).split('\n')[0].slice(0, 200)}`); }
        await page.waitForTimeout(80);
        if (step.do === 'hear') heard = `step ${i + 1}, ${describe(step)}`;
        else if (!['wait', 'voice', 'voiceHeard', 'said'].includes(step.do)) heard = null;
        if (step.do === 'said') await page.waitForTimeout(SETTLE_MS);
        if (step.do === 'hear') await page.waitForTimeout(SETTLE_MS);
        const now = (await snap()).goal;
        if (heard && now === true && goal !== true && !wordsMetGoal) wordsMetGoal = heard;
        goal = now;
        await sendPics();
        if (step.shot) {
          await page.waitForTimeout(SETTLE_MS);
          shots.push({ name: String(step.shot), png: await page.locator('#root').screenshot({ timeout: 20_000 }) });
        }
      }
      await page.waitForTimeout(SETTLE_MS);
      await sendPics();
      const after = await snap();
      const boxes = await page.evaluate(() => Array.from(document.querySelectorAll('#root [id]')).slice(0, 60).map(el => {
        const r = el.getBoundingClientRect();
        return { id: el.id, x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width), h: Math.round(r.height) };
      }));
      const png = await page.locator('#root').screenshot({ timeout: 20_000 });
      const inspected = opts.inspect ? await opts.inspect(page) : undefined;
      return { rest, after, stepErrors, boxes, png, shots, pics: Array.from(pics), ...(restPng ? { restPng } : {}), ...(opts.inspect ? { inspected } : {}), ...(wordsMetGoal ? { wordsMetGoal } : {}) };
    } finally {
      await context.close();
    }
  }

  private async act(page: Page, step: PlayStep): Promise<void> {
    const center = async (selector: string) => {
      // A page with live 3D answers slowly without a graphics card, most of all when other plays share the machine.
      const live = await page.evaluate(() => (window as unknown as { __lumina?: { live?: string } }).__lumina?.live === 'ready');
      const box = await page.locator(selector).first().boundingBox({ timeout: live ? 15_000 : 2000 });
      if (!box) throw new Error(`nothing on the page matches ${selector}`);
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };
    if (step.do === 'wait') { await page.waitForTimeout(Math.min(MAX_WAIT_MS, Math.max(0, Number(step.ms) || 300))); return; }
    if (step.do === 'press') { await page.keyboard.press(String(step.key ?? 'Enter')); return; }
    // The child's voice arrives the way the host sends it (`CanvasFrame` voice): loudness about every 60 ms while the
    // child makes a sound, then silence; and what was heard, once they stop.
    if (step.do === 'voice') {
      const level = Math.max(0, Math.min(1, Number(step.level) || 0)), ms = Math.min(MAX_WAIT_MS, Math.max(60, Number(step.ms) || 1000));
      await page.evaluate(([v, total]) => new Promise<void>(done => {
        const post = (x: number) => window.postMessage({ source: 'lumina-host', kind: 'voice', data: x }, '*');
        const start = performance.now();
        const timer = setInterval(() => {
          if (performance.now() - start >= total) { clearInterval(timer); post(0); done(); } else post(v);
        }, 60);
        post(v);
      }), [level, ms] as [number, number]);
      return;
    }
    if (step.do === 'voiceHeard') {
      const voice = ['soft', 'ordinary', 'loud', 'none'].includes(String(step.voice)) ? String(step.voice) : 'soft';
      await page.evaluate(v => { window.postMessage({ source: 'lumina-host', kind: 'voiceHeard', data: { voice: v, p: 0.9 } }, '*'); }, voice);
      return;
    }
    if (step.do === 'said') {
      await page.evaluate(text => { window.postMessage({ source: 'lumina-host', kind: 'said', data: { text } }, '*'); }, String(step.text ?? ''));
      return;
    }
    if (step.do === 'hear') {
      await page.evaluate(text => { window.postMessage({ source: 'lumina-host', kind: 'heard', data: { text, done: true } }, '*'); }, String(step.text ?? ''));
      return;
    }
    if (step.do === 'set') {
      const moved = await page.evaluate(([label, value]) => {
        const c = (window as unknown as { __lumina: { controls: Record<string, { set: (v: unknown) => void }> } }).__lumina.controls[label as string];
        if (!c) return Object.keys((window as unknown as { __lumina: { controls: object } }).__lumina.controls).join(', ') || 'none';
        c.set(value);
        return null;
      }, [step.label, step.value] as [unknown, unknown]);
      if (moved !== null) throw new Error(`no kit control labelled "${String(step.label)}"; the controls are: ${moved}`);
      return;
    }
    if (!step.target) throw new Error('needs a target');
    const from = await center(step.target);
    if (step.do === 'draw') {
      const pts = (Array.isArray(step.path) ? step.path : []).map(([x, y]) => ({ x: from.x + Number(x || 0), y: from.y + Number(y || 0) }));
      if (pts.length < 1) throw new Error('draw needs a path of at least one point');
      await page.mouse.move(pts[0].x, pts[0].y);
      await page.mouse.down();
      for (let i = 1; i < pts.length; i++) await page.mouse.move(pts[i].x, pts[i].y, { steps: Math.max(2, Math.round(Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y) / 8)) });
      await page.mouse.up();
      return;
    }
    if (step.do === 'click') { await page.mouse.click(from.x, from.y); return; }
    if (step.do === 'hold') {
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.waitForTimeout(Math.min(MAX_WAIT_MS, Math.max(50, Number(step.ms) || 1000)));
      await page.mouse.up();
      return;
    }
    const end = step.to ? await center(step.to) : { x: from.x + (Number(step.dx) || 0), y: from.y + (Number(step.dy) || 0) };
    const to = { x: end.x + (Number(step.ox) || 0), y: end.y + (Number(step.oy) || 0) };
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 12 });
    await page.mouse.up();
  }
}
