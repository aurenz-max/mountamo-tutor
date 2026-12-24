// Writes the "tap the parts" canvases, for a child who cannot read. Free, no model call. The things and every word are in one list
// (src/components/lumina/service/manifest/preschool-play/partsCanvases.ts) and the program is shared (qa/canvas/programs/tap-the-parts.tsx).
//   node scripts/canvas-parts.mjs            every spec again, after the wording or the list changed
//   node scripts/canvas-parts.mjs digger cat only these
// then: node scripts/canvas-check.mjs --spec=<call>-parts for each spec it says has changed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..'), read = (f) => JSON.parse(readFileSync(resolve(root, f), 'utf8')), things = read('src/components/lumina/things/views.json');
const { PARTS_THINGS, PARTS_WORDS: W, partsId } = await import(pathToFileURL(resolve(root, 'src/components/lumina/service/manifest/preschool-play/partsCanvases.ts')).href);
const only = process.argv.slice(2), GRADE = { 'age-3': 'preschool (age 3)', 'age-4': 'preschool (age 4)', 'ready-for-k': 'preschool (age 4 to 5, ready for kindergarten)' };

for (const x of PARTS_THINGS) {
  if (only.length && !only.includes(x.call)) continue;
  const views = things[x.thing]?.views, labels = (v) => views[v].labels, slug = (n) => `#part-${n.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  if (!views?.parts || (x.inside && !views.inside)) throw new Error(`"${x.thing}" does not have those views in things/views.json`);
  const label = (v, name) => { const l = labels(v).find(p => p.name === name); if (!l?.tells) throw new Error(`${x.call}: ${name} is not one of ${labels(v).map(p => p.name).join(', ')}, or has no \`tells\``); return l; };
  const click = (name) => [{ do: 'click', target: slug(name) }, { do: 'wait', ms: 300 }], look = (v) => (v === 'inside' ? [{ do: 'wait', ms: 2000 }] : []);
  /** Tap a few different parts, the task that lets the child hear the names. The miss taps one part again and again. */
  const meet = (v, ask, demand) => {
    const names = labels(v).map(l => l.name), want = Math.min(3, names.length);
    return { params: { thing: x.thing, view: v, want }, ask: ask(want), goal: `${want} different parts are lit, one after another.`, demand,
      proof: [...look(v), ...names.slice(0, want).flatMap(click), { do: 'wait', ms: 2400 }], miss: [...look(v), ...Array(want).fill(names[0]).flatMap(click), { do: 'wait', ms: 2400 }] };
  };
  /** Find one part, in the view shown. The whole thing, as it really looks, is touched by the parts drawn on it. */
  const find = (v, name, demand, shown = v) => ({ params: { thing: x.thing, view: shown, find: name }, ask: W.find(name, label(v, name).tells), goal: `This part is lit: ${name.toLowerCase()}.`, demand,
    proof: [...look(v), ...click(name), { do: 'wait', ms: 1100 }], miss: [...look(v), ...click(labels(v).find(l => l.name !== name).name), { do: 'wait', ms: 1100 }] });
  const outside = meet('parts', (n) => W.meet(x, n), { support: 'shown', case: 'familiar' });
  const problems = x.inside
    ? [outside, find('parts', x.find[0], { support: 'partial', case: 'familiar' }), meet('inside', W.meetInside, { support: 'shown', case: 'varied' }), find('inside', x.inside, { support: 'none', case: 'varied' })]
    : [outside, find('parts', x.find[0], { support: 'partial', case: 'familiar' }), find('parts', x.find[1], { support: 'none', case: 'varied' }, 'whole')];
  const id = partsId(x), dir = resolve(root, 'qa/canvas/specs', id), file = resolve(dir, 'spec.json');
  const spec = {
    id, title: W.title(x),
    request: { topic: `The parts of a ${x.call}${x.inside ? ' and what is inside it' : ''}`, grade: GRADE[x.tier], objective: `Hear and find the parts of a ${x.call}${x.inside ? ', outside and inside' : ''}.` },
    from: 'written by scripts/canvas-parts.mjs (no model call), USER 2026-12-24: the three views for children who cannot read yet',
    program: '../../programs/tap-the-parts.tsx',
    polish: [
      'Preschool bar: one picture, one hand action (tap), nothing to read, one step per problem.',
      'The names come from the drawing\'s own list, so the tutor never makes one up. A tap on a small part has room round it.',
      'A wrong part says its own name and what it does, so a miss teaches a part and the child tries again.',
    ],
    problems,
    serves: { grades: ['PK'], subject: 'SCIENCE', action: ['choose'], mechanism: 'a thing is made of parts that each do a job', summary: W.skill(x) },
  };
  const text = JSON.stringify(spec, null, 1) + '\n';
  if (existsSync(file) && readFileSync(file, 'utf8') === text) continue;
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, text);
  console.log(id);
}
