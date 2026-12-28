// Makes a picture of each named part of the library drawings that have a parts or inside view: the excavator's bucket, the cat's
// tail. Free, no model call. Needs Chromium (LUMINA_CHROME_PATH). Run it after drawing-views.mjs.
//   node scripts/drawing-parts.mjs                makes what is missing or changed, and rewrites the list
//   node scripts/drawing-parts.mjs excavator      makes these again
//   node scripts/drawing-parts.mjs cat --look     only writes qa/drawings/previews/<id>-cut.png, every part side by side
// Writes public/part-pictures/<id>-<part>-<hash>.webp and the list src/components/lumina/things/partPictures.json.
//
// Two ways, chosen for each part:
//   piece: a built thing's part is drawn again from its model without the rest, in its real colours, so nothing stands in front
//          of it and no edge is cut.
//   place: a part of a living body, or one that is only painted on, is shown lit where it is, with the rest of the thing faint.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';

const root = resolve(import.meta.dirname, '..'), library = resolve(root, '../backend/assets/pictures-drawn'), specs = resolve(root, 'qa/drawings/specs');
const out = resolve(root, 'public/part-pictures'), listFile = resolve(root, 'src/components/lumina/things/partPictures.json');
/** Longest side in pixels. */
const SIDE = { piece: 340, place: 300 }, QUALITY = { piece: 0.76, place: 0.66 };
/** Bump when the way they are made changes, so all are made again. */
const RECIPE = 1;
/** Parts whose shape in the drawing's own list takes in something else (the owl's branch), so there is no picture of them. */
const UNTRUE = { owl: ['Wing bones', 'Leg bones'] };
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), fileOf = (id, name, hash) => `${id}-${slug(name)}-${hash}.webp`;

if (!isMainThread) {
  const { camera, drawSvg } = await import('../qa/drawings/kit/svg.mjs'), { dress } = await import('../qa/drawings/kit/views.mjs'), { vertsOf } = await import('../qa/drawings/kit/solids.mjs');
  /** What the inside kits give a piece whose own colour nobody chose, since that view colours each part: apple seeds are not white. */
  const UNCOLOURED = new Set(['#eef2f7', '#c3ccd8', '#aeb9c8', '#c8d2de', '#e9edf2', '#c8d2df']);
  /** Can a child tell what these pieces are with the rest of the thing gone? A mirror is a plain block then, and is better seen on the car. */
  const alone = (solids, all, cam, way, name) => {
    if (way === 'inside' && solids.every(s => UNCOLOURED.has(s.mat.color))) return false;
    const boxOf = (s) => { const at = vertsOf(s).map(cam.project), xs = at.map(p => p[0]), ys = at.map(p => p[1]), r = s.hose ? s.hose.r * cam.scale(s.hose.pts[0]) : 0; return [Math.min(...xs) - r, Math.min(...ys) - r, Math.max(...xs) + r, Math.max(...ys) + r]; };
    const around = (list) => [0, 1, 2, 3].map(i => Math[i < 2 ? 'min' : 'max'](...list.map(b => b[i]))), long = ([a, b, c, d]) => Math.max(c - a, d - b), area = ([a, b, c, d]) => (c - a) * (d - b);
    const boxes = solids.map(boxOf), box = around(boxes), gap = long(box) * 0.015, groups = [];
    boxes.forEach((b, i) => {
      const near = groups.filter(g => g.some(j => { const o = boxes[j]; return b[0] < o[2] + gap && o[0] < b[2] + gap && b[1] < o[3] + gap && o[1] < b[3] + gap; }));
      near.forEach(g => groups.splice(groups.indexOf(g), 1)); groups.push([i, ...near.flat()]);
    });
    const plain = solids.length <= 2 && solids.every(s => !s.paints?.length);
    if (plain && long(box) < long(around(all.map(boxOf))) * 0.35) return false;
    if (groups.length < 2) return solids;
    // "Wheels" are all of them, unless they are too small and far apart to make out. "Engine" is one of two, when it has enough to it.
    const sizes = groups.map(g => area(around(g.map(j => boxes[j])))), most = Math.max(...sizes);
    if (/[^s]s$/.test(name)) return sizes.reduce((a, b) => a + b, 0) > area(box) * 0.2 && solids;
    const best = groups[sizes.indexOf(most)];
    return (best.length >= 4 || sizes.filter(a => a > most * 0.3).length < 2) && solids.filter((_, i) => best.includes(i));
  };
  parentPort.on('message', async ({ id, ways }) => {
    const pieces = {};
    try {
      const { build, view, creature, views } = await import(pathToFileURL(resolve(specs, id, 'model.mjs')).href);
      for (const way of creature ? [] : ways) {
        const make = views[way].build ?? build, named = dress(make(), way, views[way]).solids.map(s => s.name);
        for (const { name } of views[way].shows) {
          const model = make(), all = model.solids;
          if (model.solids.length !== named.length) throw new Error(`${id}: its model is not the same twice`);
          model.solids = model.solids.filter((_, i) => named[i] === name);
          if (!model.solids.length) continue; // a mark painted on a piece
          model.solids = alone(model.solids, all, camera(view), way, name);
          if (!model.solids) continue;
          // Drawn at the size it is shown at, so a small part has its fine lines and a large one is not crowded with them.
          const cam = camera(view), at = model.solids.flatMap(vertsOf).map(cam.project), span = [0, 1].map(i => Math.max(...at.map(p => p[i])) - Math.min(...at.map(p => p[i])));
          const k = Math.min(12, Math.max(0.6, 520 / Math.max(...span, 1)));
          pieces[`${way}/${name}`] = drawSvg(model, camera({ ...view, size: (view.size ?? 1000) * k }), { night: true, pad: 60 }).svg;
        }
      }
      parentPort.postMessage({ id, pieces });
    } catch (e) { parentPort.postMessage({ id, pieces, error: `${id}: ${e.message}` }); }
  });
} else {
  const { chromium } = await import('playwright-core'), { TEST_BROWSER_ARGS } = await import('../src/components/lumina/service/agent-kit/testBrowser.mjs');
  const args = process.argv.slice(2), look = args.includes('--look'), asked = new Set(args.filter(a => !a.startsWith('--')));
  const pictures = JSON.parse(readFileSync(resolve(library, 'index.json'), 'utf8')).pictures.filter(p => p.says);
  const old = existsSync(listFile) ? JSON.parse(readFileSync(listFile, 'utf8')) : {}, list = {}, todo = [];
  for (const p of pictures) {
    const id = p.id.replace(/-drawing$/, ''), forms = Object.fromEntries(['parts', 'inside'].filter(w => p.forms[w]).map(w => [w, p.forms[w]]));
    const from = createHash('sha256').update([RECIPE, p.forms.drawing.file, ...Object.values(forms).map(f => f.file)].join()).digest('hex').slice(0, 8);
    const had = old[id], fresh = had?.from === from && Object.entries(had.parts).every(([n, [hash]]) => existsSync(resolve(out, fileOf(id, n, hash))));
    if (look ? !asked.has(id) : fresh && !asked.has(id)) { if (had) list[id] = had; continue; }
    todo.push({ id, from, forms, drawing: p.forms.drawing });
  }
  if (look && todo.length !== asked.size) throw new Error('give the ids of drawings that have views');
  if (!look) mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: TEST_BROWSER_ARGS, headless: true, executablePath: process.env.LUMINA_CHROME_PATH || undefined });
  const sheets = {}, wrong = [];

  /** In the page: one picture, trimmed to what is drawn. `place` is { area, frame, svg box } for a part lit where it is. */
  const paint = async ([svg, place, side, quality]) => {
    const img = new Image(); img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); await img.decode();
    const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext('2d')]; };
    if (place) {
      const [X, Y, W, H] = place.frame, path = new Path2D(place.area), n = place.area.match(/-?[\d.]+/g).map(Number), xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2);
      const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, room = Math.max(Math.max(w, h) * 0.22, Math.max(W, H) * 0.05);
      const a = Math.max(X, x0 - room), b = Math.max(Y, y0 - room), cw = Math.min(X + W, x0 + w + room) - a, ch = Math.min(Y + H, y0 + h + room) - b, s = side / Math.max(cw, ch);
      const [c, g] = sheet(cw * s, ch * s);
      g.imageSmoothingQuality = 'high'; g.scale(s, s); g.translate(-a, -b);
      g.globalAlpha = 0.42; g.drawImage(img, X, Y, W, H); g.globalAlpha = 1;
      g.save(); g.clip(path); g.drawImage(img, X, Y, W, H); g.restore();
      g.lineJoin = 'round'; g.strokeStyle = '#fef3c7'; g.shadowColor = '#fde047'; g.shadowBlur = 8; g.lineWidth = 2 / s; g.stroke(path);
      // The faint rest runs out softly at the edge of the picture, not in a straight cut.
      g.setTransform(1, 0, 0, 1, 0, 0); g.shadowBlur = 0; g.globalCompositeOperation = 'destination-out';
      const soft = side * 0.09;
      for (const [open, x1, y1, x2, y2] of [[a > X, 0, 0, soft, 0], [b > Y, 0, 0, 0, soft], [a + cw < X + W - 1, c.width, 0, c.width - soft, 0], [b + ch < Y + H - 1, 0, c.height, 0, c.height - soft]]) {
        if (!open) continue;
        const fade = g.createLinearGradient(x1, y1, x2, y2); fade.addColorStop(0, '#000'); fade.addColorStop(1, 'transparent');
        g.fillStyle = fade; g.fillRect(0, 0, c.width, c.height);
      }
      return { data: c.toDataURL('image/webp', quality).split(',')[1], w: c.width, h: c.height };
    }
    const k = 800 / Math.max(img.width, img.height), W = Math.round(img.width * k), H = Math.round(img.height * k), [, g0] = sheet(W, H);
    g0.drawImage(img, 0, 0, W, H);
    const px = g0.getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    let ink = 0, sum = 0, square = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 24) { const i = (y * W + x) * 4, l = 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2]; ink++; sum += l; square += l * l; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    // Nothing, or something that says nothing without the thing round it: thin lines (an excavator's hoses), or one flat colour (a plate).
    if (x1 < 0 || ink < (x1 - x0) * (y1 - y0) * 0.1 || Math.sqrt(square / ink - (sum / ink) ** 2) < 11) return null;
    const w = x1 - x0 + 1, h = y1 - y0 + 1, s = side / Math.max(w, h), [c, g] = sheet(w * s, h * s);
    g.imageSmoothingQuality = 'high'; g.drawImage(img, -x0 * s, -y0 * s, W * s, H * s);
    return { data: c.toDataURL('image/webp', quality).split(',')[1], w: c.width, h: c.height };
  };

  const keep = async (page, job, pieces) => {
    const parts = {}, not = UNTRUE[job.id] ?? [], whole = (file) => readFileSync(resolve(library, file), 'utf8').replace(/viewBox="[^"]+"/, `viewBox="${job.drawing.frame}"`);
    // A name both views have (an apple's stem) is the one a child sees from outside.
    for (const [way, form] of Object.entries(job.forms)) for (const l of form.labels ?? []) {
      if (Object.hasOwn(parts, l.name) || not.includes(l.name)) continue;
      const piece = pieces[`${way}/${l.name}`];
      let made = piece && await page.evaluate(paint, [piece, null, SIDE.piece, QUALITY.piece]), how = 'piece';
      if (!made && l.area) { how = 'place'; made = await page.evaluate(paint, [whole(way === 'inside' ? form.file : job.drawing.file), { area: l.area, frame: job.drawing.frame.split(' ').map(Number) }, SIDE.place, QUALITY.place]); }
      if (!made) { wrong.push(`${job.id}: no picture of "${l.name}" (${way})`); continue; }
      parts[l.name] = { how, ...made };
    }
    if (look) { sheets[job.id] = parts; return; }
    for (const [name, p] of Object.entries(parts)) {
      const bytes = Buffer.from(p.data, 'base64'), hash = createHash('sha256').update(bytes).digest('hex').slice(0, 8);
      writeFileSync(resolve(out, fileOf(job.id, name, hash)), bytes);
      parts[name] = [hash, p.w, p.h, ...(p.how === 'place' ? ['place'] : [])];
    }
    list[job.id] = { from: job.from, parts };
  };

  const queue = [...todo];
  await Promise.all(Array.from({ length: Math.min(todo.length, Math.max(1, availableParallelism() - 1)) }, async () => {
    const worker = new Worker(fileURLToPath(import.meta.url)), page = await browser.newPage();
    for (let job; (job = queue.shift());) {
      const { pieces, error } = await new Promise((done, fail) => { worker.removeAllListeners().once('message', done).once('error', fail); worker.postMessage({ id: job.id, ways: Object.keys(job.forms) }); });
      if (error) wrong.push(error);
      await keep(page, job, pieces);
    }
    await worker.terminate(); await page.close();
  }));
  if (look) {
    const page = await browser.newPage({ viewport: { width: 1240, height: 800 } });
    for (const [id, parts] of Object.entries(sheets)) {
      await page.setContent(`<body style="margin:0;background:#0b1224;color:#e2e8f0;font:18px sans-serif;display:flex;flex-wrap:wrap;gap:16px;padding:16px">${Object.entries(parts).map(([n, p]) => `<figure style="margin:0;width:226px;text-align:center"><div style="height:226px;display:flex;align-items:center;justify-content:center"><img style="max-width:100%;max-height:100%" src="data:image/webp;base64,${p.data}"></div>${n} (${p.how})</figure>`).join('')}</body>`);
      await page.screenshot({ path: resolve(root, `qa/drawings/previews/${id}-cut.png`), fullPage: true });
    }
  }
  await browser.close();
  if (wrong.length) { console.error(wrong.join('\n')); process.exitCode = 1; }
  if (!look) {
    const used = new Set(Object.entries(list).flatMap(([id, t]) => Object.entries(t.parts).map(([n, [hash]]) => fileOf(id, n, hash))));
    for (const f of readdirSync(out)) if (!used.has(f)) rmSync(resolve(out, f));
    writeFileSync(listFile, `{\n${Object.keys(list).sort().map(id => `${JSON.stringify(id)}: ${JSON.stringify(list[id])}`).join(',\n')}\n}\n`);
    console.log(`${used.size} parts of ${Object.keys(list).length} things, ${todo.length} things made again`);
  }
}
