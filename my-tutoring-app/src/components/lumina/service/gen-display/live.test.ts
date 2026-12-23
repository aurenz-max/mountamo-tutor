/**
 * Live 3D in a canvas (the kit's Live3D): every file in public/live-canvas is packed from its entry as it is now, names a
 * binary that exists, and puts a `mount` where the kit looks for it.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { displayDocument } from './document';
import { SDK_NAMES } from './sdkSource';

const dir = resolve(process.cwd(), 'public/live-canvas'), ids = readdirSync(dir).map(f => f.replace('.json', ''));

describe.each(ids)('live 3D %s', (id) => {
  const text = readFileSync(resolve(dir, `${id}.json`), 'utf8'), art = JSON.parse(text) as { js: string; file: string | null };
  it('is packed from its entry as it is now', async () => {
    const { pack } = await import(/* @vite-ignore */ resolve(process.cwd(), 'scripts/live-canvas.mjs')) as { pack: (id: string) => Promise<string> };
    expect((await pack(id)).trim() === text.trim(), `run node scripts/live-canvas.mjs ${id}`).toBe(true);
  });
  it('names a file that exists and gives the kit its mount', () => {
    if (art.file) expect(existsSync(resolve(process.cwd(), 'public', `.${art.file}`))).toBe(true);
    const window: { LuminaLive?: Record<string, { mount?: unknown }> } = {};
    new Function('window', art.js)(window);
    expect(typeof window.LuminaLive?.[id]?.mount).toBe('function');
  });
});

it('a canvas page can ask for live 3D and still has no network', () => {
  expect(SDK_NAMES).toContain('Live3D');
  const page = displayDocument('function Display() { return null; }', {});
  expect(page).toContain("default-src 'none'; script-src 'unsafe-inline'");
  expect(page).toContain('live\\/');
});
