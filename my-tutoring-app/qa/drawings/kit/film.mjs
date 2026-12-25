/**
 * Films a moving SVG that is too heavy to draw afresh sixty times a second. The page plays the film (an animated WebP) at the
 * same small cost however much is in the picture, but a film is not sharp at every size, so a light drawing stays an SVG.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { TEST_BROWSER_ARGS } from '../../../src/components/lumina/service/agent-kit/testBrowser.mjs';

const LONG = 640, MAX_KB = 1400, app = resolve(import.meta.dirname, '../../..');
/**
 * One round of the movement as an animated WebP. `box` is its place in the still drawing's numbers, which drawing-moving.mjs reads.
 * Needs Chromium (LUMINA_CHROME_PATH), and Python with Pillow (LUMINA_PYTHON, or `python`).
 */
export async function filmed(svg, seconds) {
  const box = /viewBox="([^"]+)"/.exec(svg)[1].split(' ').map(Number), k = LONG / Math.max(box[2], box[3]), width = Math.round(box[2] * k), height = Math.round(box[3] * k);
  const folder = mkdtempSync(join(tmpdir(), 'film-')), out = join(folder, 'film.webp');
  const browser = await chromium.launch({ args: TEST_BROWSER_ARGS, headless: true, executablePath: process.env.LUMINA_CHROME_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: { width, height } }), moments = 2 * Math.round(seconds * 10);
    await page.setContent(`<style>body{margin:0;background:transparent}svg{display:block;width:${width}px;height:${height}px}</style>${svg}`);
    await page.evaluate(() => { window.moves = document.getAnimations(); window.moves.forEach(a => a.pause()); });
    for (let i = 0; i < moments; i++) {
      await page.evaluate((ms) => window.moves.forEach(a => { a.currentTime = ms; }), (i / moments) * seconds * 1000);
      await page.screenshot({ omitBackground: true, timeout: 120000, path: join(folder, `${String(i).padStart(4, '0')}.png`) });
    }
    const made = execFileSync(process.env.LUMINA_PYTHON || 'python', [resolve(app, '../backend/scripts/film_frames.py'), folder, out, `${seconds}`, `${MAX_KB}`], { encoding: 'utf8' });
    return { data: readFileSync(out), box, ...JSON.parse(made) };
  } finally { await browser.close(); rmSync(folder, { recursive: true, force: true }); }
}
