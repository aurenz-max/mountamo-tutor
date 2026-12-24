// Turns a canvas's emoji into Lumina's drawings: each svg <text> that shows an emoji becomes the kit's <Drawn>. No model call.
//   node scripts/canvas-drawn.mjs            which canvases can change (every emoji they show has a drawing), and what the rest lack
//   node scripts/canvas-drawn.mjs <id> ...   rewrites these programs; then run canvas-check on each and look at the screenshots
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';

const root = resolve(import.meta.dirname, '..'), specs = resolve(root, 'qa/canvas/specs');
const things = JSON.parse(readFileSync(resolve(root, 'src/components/lumina/things/things-night.json'), 'utf8'));
const drawn = new Set(Object.values(things).flatMap((t) => (t.group ? [] : t.emoji)));
const EMOJI = /(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}])?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*)/gu;
const emojiIn = (s) => [...new Set((s.match(EMOJI) ?? []).map((e) => e.replaceAll('\uFE0F', '')))];
const read = (id) => {
  const dir = resolve(specs, id), file = resolve(dir, 'program.tsx');
  if (!existsSync(file) || !existsSync(resolve(dir, 'spec.json'))) return null;
  const spec = JSON.parse(readFileSync(resolve(dir, 'spec.json'), 'utf8'));
  return { file, source: readFileSync(file, 'utf8'), params: JSON.stringify((spec.problems ?? []).map((p) => [p.params, (p.levers ?? []).map((l) => l.params)])) };
};

/** The <text> elements that show an emoji: a literal one, or a value the program calls a picture. */
function emojiTexts(source) {
  const file = ts.createSourceFile('p.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX), out = [];
  const walk = (n) => {
    if (ts.isJsxElement(n) && n.openingElement.tagName.getText() === 'text') {
      const kids = n.children.filter((c) => !(ts.isJsxText(c) && !c.text.trim()));
      if (kids.length === 1) {
        const t = kids[0].getText(), bare = t.replace(EMOJI, '').trim();
        if (ts.isJsxText(kids[0]) ? emojiIn(t).length && !bare : emojiIn(t).length || /\bpic\w*\b|\b[A-Z]*PICS?\b|\bemoji\b|\.e\b|\bFOOD\b|\btreat\b|\bLOOK\b/.test(t)) out.push(n);
      }
    }
    ts.forEachChild(n, walk);
  };
  walk(file);
  return out;
}

const ids = process.argv.slice(2);
if (!ids.length) {
  const can = [], lacks = new Map();
  for (const id of readdirSync(specs)) {
    const s = read(id);
    if (!s || /<Drawn\b/.test(s.source)) continue;
    const code = s.source.replace(/^\s*\/\/.*$/gm, ''), shown = emojiIn(code + s.params), missing = shown.filter((e) => !drawn.has(e));
    if (!shown.length || !emojiTexts(s.source).length) continue;
    if (!missing.length) can.push(id); else for (const e of missing) lacks.set(e, (lacks.get(e) ?? 0) + 1);
  }
  console.log(`${can.length} can change now: ${can.join(' ')}\n\nno drawing yet (canvases): ${[...lacks].sort((a, b) => b[1] - a[1]).map(([e, n]) => `${e} ${n}`).join('  ')}`);
}
for (const id of ids) {
  const s = read(id);
  let source = s.source;
  const found = emojiTexts(source).flatMap((n) => [n.openingElement.tagName, n.closingElement.tagName]).sort((a, b) => b.getStart() - a.getStart());
  for (const tag of found) source = source.slice(0, tag.getStart()) + 'Drawn' + source.slice(tag.getEnd());
  writeFileSync(s.file, source);
  console.log(`${id}: ${found.length / 2} changed`);
}
