// Puts live 3D where a canvas can use it (the kit's Live3D). No model call.
//   node scripts/live-canvas.mjs dog-kitchen     reads qa/drawings/living/canvas/dog-kitchen.mjs, writes public/live-canvas/dog-kitchen.json
// The entry file exports `mount(canvas, bytes, options)`, which returns a handle (or a promise of one), and `file`, the
// address of its binary under public/ (or null). A canvas page has no network, so everything it imports is packed into
// one script; the host sends the script and the binary (`CanvasFrame.tsx`).
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { rolldown } from 'rolldown';

const root = resolve(import.meta.dirname, '..');
export async function pack(id) {
  const entry = resolve(root, 'qa/drawings/living/canvas', `${id}.mjs`), bundle = await rolldown({ input: entry, cwd: root, logLevel: 'silent' });
  const { output } = await bundle.generate({ format: 'iife', name: 'LuminaLiveThing', exports: 'named', minify: true });
  const { file } = await import(pathToFileURL(entry).href);
  return JSON.stringify({ file, js: `${output[0].code}\n(window.LuminaLive ??= {})[${JSON.stringify(id)}] = LuminaLiveThing;` });
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) for (const id of process.argv.slice(2)) {
  const text = await pack(id), out = resolve(root, 'public/live-canvas'); mkdirSync(out, { recursive: true }); writeFileSync(resolve(out, `${id}.json`), text);
  console.log(`${id}: ${(text.length / 1024).toFixed(0)} KB of script (${(gzipSync(text).length / 1024).toFixed(0)} zipped)`);
}
