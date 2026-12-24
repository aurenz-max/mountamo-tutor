// Writes the "tap the parts" canvas of one thing that has views (things/views.json), for a child who cannot read. Free, no
// model call. The program is shared (qa/canvas/programs/tap-the-parts.tsx), so a new thing needs only this:
//   node scripts/canvas-parts.mjs excavator --call=digger --find=Bucket --inside=Engine
// then: node scripts/canvas-check.mjs --spec=<call>-parts
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..'), arg = (n) => process.argv.find(a => a.startsWith(`--${n}=`))?.split('=')[1];
const thing = process.argv[2], call = arg('call') ?? thing?.replace(/-/g, ' '), views = JSON.parse(readFileSync(resolve(root, 'src/components/lumina/things/views.json'), 'utf8'))[thing]?.views;
if (!views?.parts || !views.inside) throw new Error(`"${thing}" has no parts and inside in things/views.json`);
const labels = (v) => views[v].labels, slug = (n) => `#part-${n.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
const quiet = [...labels('parts'), ...labels('inside')].filter(l => !l.tells).map(l => l.name);
if (quiet.length) throw new Error(`these parts have no \`tells\` in the drawing's model.mjs: ${quiet.join(', ')}`);
const pick = (v, name) => { const l = labels(v).find(p => p.name === name); if (!l) throw new Error(`--${v === 'parts' ? 'find' : 'inside'} is one of: ${labels(v).map(p => p.name).join(', ')}`); return l.name; };
const outer = pick('parts', arg('find')), inner = pick('inside', arg('inside'));

const click = (name) => [{ do: 'click', target: slug(name) }, { do: 'wait', ms: 300 }], look = (v) => (v === 'inside' ? [{ do: 'wait', ms: 2000 }] : []);
const other = (v, name) => labels(v).find(l => l.name !== name).name;
/** Tap a few different parts, the task that lets the child hear the names. The miss taps one part again and again. */
const meet = (v, ask, demand) => {
  const want = Math.min(3, labels(v).length), names = labels(v).map(l => l.name);
  return { params: { thing, view: v, want }, ask, goal: `${want} different parts are lit, one after another.`, demand,
    proof: [...look(v), ...names.slice(0, want).flatMap(click), { do: 'wait', ms: 2400 }], miss: [...look(v), ...Array(want).fill(names[0]).flatMap(click), { do: 'wait', ms: 2400 }] };
};
const find = (v, name, ask, demand) => ({ params: { thing, view: v, find: name }, ask, goal: `The ${name.toLowerCase()} is lit.`, demand,
  proof: [...look(v), ...click(name), { do: 'wait', ms: 1100 }], miss: [...look(v), ...click(other(v, name)), { do: 'wait', ms: 1100 }] });

const Title = call.replace(/\b[a-z]/g, c => c.toUpperCase()), id = `${call.replace(/ /g, '-')}-parts`, dir = resolve(root, 'qa/canvas/specs', id);
const spec = {
  id, title: `Inside the ${Title}`,
  request: { topic: `The parts of a ${call} and what is inside it`, grade: 'preschool (age 4)', objective: `Hear and find the parts of a ${call}, outside and inside.` },
  from: 'written by scripts/canvas-parts.mjs (no model call), USER 2026-12-24: the three views for children who cannot read yet',
  program: '../../programs/tap-the-parts.tsx',
  polish: [
    'Preschool bar (age 4): one picture, one hand action (tap), nothing to read, one step per problem.',
    'The names come from the drawing\'s own list, so the tutor never makes one up. A tap on a small part has room round it.',
    'A wrong part says its own name and what it does, so a miss teaches a part and the child tries again.',
  ],
  problems: [
    meet('parts', `Look at this ${call}! Tap three parts to hear their names.`, { support: 'shown', case: 'familiar' }),
    find('parts', outer, `Where is the ${outer.toLowerCase()}? Tap it!`, { support: 'partial', case: 'familiar' }),
    meet('inside', `Now we can see inside! Tap three things in there.`, { support: 'shown', case: 'varied' }),
    find('inside', inner, `Where is the ${inner.toLowerCase()}? Tap it!`, { support: 'none', case: 'varied' }),
  ],
  serves: { grades: ['PK'], subject: 'SCIENCE', action: ['choose'], mechanism: 'a thing is made of parts that each do a job',
    summary: `Tap the parts of a real ${call}, outside and then inside, to hear each name and what it does, then find the ${outer.toLowerCase()} and the ${inner.toLowerCase()}. For a four-year-old who does not read.` },
};
mkdirSync(dir, { recursive: true });
writeFileSync(resolve(dir, 'spec.json'), JSON.stringify(spec, null, 1) + '\n');
console.log(`qa/canvas/specs/${id}/spec.json`);
