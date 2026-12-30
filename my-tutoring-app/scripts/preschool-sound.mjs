// Preschool sound check: how loud each sound a ladder canvas makes is on a tablet's small speaker. Free: no model call.
// Needs Chromium (LUMINA_CHROME_PATH).
//
// A tablet or phone speaker plays almost nothing below about 400 Hz, so a drum made of a low sine wave is loud in
// headphones and close to silent on the device a preschooler holds. This script taps each thing in each problem's
// proof once, records every sound the program schedules (the page's AudioContext is swapped for an offline one), and
// measures it twice: as made, and through a 400 Hz high-pass filter that stands in for a small speaker.
//
// Usage (from my-tutoring-app/): node scripts/preschool-sound.mjs [--spec=a,b] [--also=#sel,#sel (more things to tap)]
// Exit 1 when a sound is quieter on the speaker than BAR.speakerDb, or clips.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as vite from 'vite';
import { NO_USB_SCAN } from '../src/components/lumina/service/agent-kit/testBrowser.mjs';

const arg = (name) => process.argv.find(a => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const root = process.cwd();
const specsDir = resolve(root, 'qa/canvas/specs');
const ladder = JSON.parse(readFileSync(resolve(root, 'qa/canvas/ladder/ladder.json'), 'utf8'));
const ladderIds = ladder.flatMap(s => ['three', 'four', 'five'].flatMap(b => (s[b] ?? []).map(([id]) => id)));
const ids = (arg('spec')?.split(',') ?? ladderIds).filter(id => existsSync(resolve(specsDir, id, 'spec.json')))
  .filter(id => /AudioContext|playDrum|playSound|playNote/.test(readFileSync(resolve(specsDir, id, JSON.parse(readFileSync(resolve(specsDir, id, 'spec.json'), 'utf8')).program ?? 'program.tsx'), 'utf8')));
// The quietest a sound may be on a small speaker (peak level after the high-pass, dB below full scale). The bells and
// beeps the ladder makes sit near -10 dB; a sound 10 dB below them is soft, 20 dB below is one a child in a room does not hear.
const BAR = { speakerDb: -20 };
const exe = process.env.LUMINA_CHROME_PATH || ['/usr/bin/google-chrome', 'C:/Users/xbox3/AppData/Local/ms-playwright/chromium-1169/chrome-win/chrome.exe'].find(existsSync);
if (!exe) throw new Error('no Chromium: set LUMINA_CHROME_PATH');

const server = await vite.createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, resolve: { alias: { '@': resolve(root, 'src'), 'server-only': resolve(root, 'vitest.stubs/server-only.ts') } } });
const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
const { compileDisplay, MAX_SPEC_SOURCE } = await runner.import('/src/components/lumina/service/gen-display/compile.ts');
const { displayDocument } = await runner.import('/src/components/lumina/service/gen-display/document.ts');
const { chromium } = await import('playwright-core');
const browser = await chromium.launch({ executablePath: exe, headless: true, args: [NO_USB_SCAN, '--autoplay-policy=no-user-gesture-required'] });

// Every AudioContext the program opens is an offline one that records 4 seconds from the moment it is made.
const shim = () => {
  const made = [];
  class Recorder extends OfflineAudioContext {
    constructor() { super(1, 44100 * 4, 44100); this.t0 = performance.now(); made.push(this); }
    get state() { return 'running'; }
    // The clock runs as a live one does, so a pattern scheduled from timers lands where it would on a device.
    get currentTime() { return Math.min(3.5, (performance.now() - this.t0) / 1000); }
    resume() { return Promise.resolve(); }
    close() { return Promise.resolve(); }
  }
  window.AudioContext = Recorder; window.webkitAudioContext = Recorder;
  window.__measure = async () => {
    const out = [];
    for (const ctx of made) {
      const buf = await ctx.startRendering();
      const peak = b => { let m = 0; const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); return m; };
      const hp = new OfflineAudioContext(1, buf.length, 44100), src = hp.createBufferSource(), f = hp.createBiquadFilter();
      src.buffer = buf; f.type = 'highpass'; f.frequency.value = 400; f.Q.value = 0.707;
      src.connect(f); f.connect(hp.destination); src.start();
      const sp = await hp.startRendering();
      // Where the sound's energy sits (spectral centroid, Hz) over the loudest 8192 samples: two sounds a child must tell
      // apart should differ here, or in level.
      const d = buf.getChannelData(0); let at = 0, m = 0; for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > m) { m = Math.abs(d[i]); at = i; }
      const N = 8192, x = new Float64Array(N), y = new Float64Array(N), s0 = Math.max(0, Math.min(d.length - N, at - 512));
      for (let i = 0; i < N; i++) x[i] = (d[s0 + i] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
      for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [x[i], x[j]] = [x[j], x[i]]; } }
      for (let len = 2; len <= N; len <<= 1) { const a = -2 * Math.PI / len; for (let i = 0; i < N; i += len) for (let k = 0; k < len / 2; k++) { const c = Math.cos(a * k), sn = Math.sin(a * k), u = i + k, v = u + len / 2, tr = x[v] * c - y[v] * sn, ti = x[v] * sn + y[v] * c; x[v] = x[u] - tr; y[v] = y[u] - ti; x[u] += tr; y[u] += ti; } }
      let num = 0, den = 0; for (let k = 1; k < N / 2; k++) { const mag = Math.hypot(x[k], y[k]); num += mag * k * 44100 / N; den += mag; }
      out.push({ peak: peak(buf), speaker: peak(sp), centroid: den ? Math.round(num / den) : 0 });
    }
    return out;
  };
};

const db = v => (v > 0 ? Math.round(20 * Math.log10(v)) : -120);
let failures = 0;
for (const id of ids) {
  const spec = JSON.parse(readFileSync(resolve(specsDir, id, 'spec.json'), 'utf8'));
  const compiled = compileDisplay(readFileSync(resolve(specsDir, id, spec.program ?? 'program.tsx'), 'utf8'), { maxSource: MAX_SPEC_SOURCE });
  if (!compiled.ok) { console.log(`${id}: does not compile`); failures++; continue; }
  const seen = new Set();
  for (const p of spec.problems) {
    const html = displayDocument(compiled.js, p.params ?? {});
    const targets = Array.from(new Set([...(p.proof ?? []), ...(p.miss ?? [])].filter(s => s.do === 'click' || s.do === 'drag').map(s => s.target).concat(arg('also')?.split(',') ?? [])));
    for (const target of targets) {
      const key = `${JSON.stringify(p.params ?? {})}:${target}`; // the same target in another problem can make another sound
      if (seen.has(key)) continue;
      const context = await browser.newContext({ viewport: { width: 720, height: 900 } });
      const page = await context.newPage();
      // Before the program's own scripts, so its AudioContext is the recorder.
      await page.setContent(html.replace('<head>', `<head><script>(${shim.toString()})()</script>`), { waitUntil: 'load' });
      await page.waitForTimeout(200);
      try {
        const box = await page.locator(target).first().boundingBox({ timeout: 1500 });
        if (!box) continue;
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await page.waitForTimeout(2600); // a pattern the bear plays is scheduled over a couple of seconds
        const m = await page.evaluate(() => window.__measure());
        if (!m.length || seen.has(key)) continue;
        seen.add(key);
        const peak = Math.max(...m.map(x => x.peak)), speaker = Math.max(...m.map(x => x.speaker));
        if (peak < 1e-4) continue; // this tap makes no sound
        const fails = [];
        if (db(speaker) < BAR.speakerDb) fails.push(`only ${db(speaker)} dB on a small speaker`);
        if (peak > 1) fails.push(`clips (peak ${peak.toFixed(2)})`);
        failures += fails.length ? 1 : 0;
        const centroid = m.find(x => x.peak === peak)?.centroid ?? 0;
        console.log(`${id} #${spec.problems.indexOf(p) + 1} ${target}: ${db(peak)} dB as made, ${db(speaker)} dB on a small speaker, centre ${centroid} Hz${fails.length ? `  <-- ${fails.join('; ')}` : ''}`);
      } catch (e) { console.log(`${id} ${target}: ${String(e.message).split('\n')[0]}`); }
      finally { await context.close(); }
    }
  }
}
await browser.close();
await server.close();
console.log(`\n${failures} sound(s) fail the speaker bar across ${ids.length} canvas(es).`);
process.exit(failures ? 1 : 0);
