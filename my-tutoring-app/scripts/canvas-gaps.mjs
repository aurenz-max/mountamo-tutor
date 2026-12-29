// Which kindergarten subskills have a canvas that teaches them? Runs the lesson's own canvas finder
// (`practiceCandidates`, the same call a lesson makes) on every subskill of the audited K snapshot, a few subskills per
// call as one lesson's objectives, and writes the subskills no canvas fits. "Fits" means what the finder means: working
// the canvas is doing what the subskill asks at this level, not sharing a topic word.
//
// Calls the model (the `fast` tier, metered by the shared client). --dry counts the calls and tokens and calls nothing.
//
// Usage: node scripts/canvas-gaps.mjs [--dry] [--only=MEAS001-04-D,COUNT001-01-A] [--per=8] [--out=qa/canvas/gaps]
process.env.LUMINA_HOME_SERVER ??= 'yes'; // curriculum text, never a real child's
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import * as vite from 'vite';

if (!process.env.OPENAI_API_KEY && existsSync('.env.local')) {
  const match = readFileSync('.env.local', 'utf8').match(/^OPENAI_API_KEY=(.*)$/m);
  if (match) process.env.OPENAI_API_KEY = match[1].trim().replace(/^["']|["']$/g, '');
}
const arg = (n) => process.argv.find(a => a.startsWith(`--${n}=`))?.split('=').slice(1).join('=');
const dry = process.argv.includes('--dry');
const per = Number(arg('per') ?? 8);
const out = resolve(arg('out') ?? 'qa/canvas/gaps');
const root = process.cwd();

const all = JSON.parse(readFileSync(resolve(root, 'qa/curriculum-coverage/k-subskills.json'), 'utf8'));
const only = (arg('only') ?? '').split(',').filter(Boolean);
// The language-arts ids of the snapshot are long; the short code is the readable part.
const short = (id) => (id.startsWith('LANGUAGE_ARTS-') ? `LA-${id.slice(-8)}` : id);
const subskills = Object.entries(all).map(([id, text]) => ({ id, text })).filter(s => !only.length || only.includes(s.id) || only.includes(short(s.id)));
const skillOf = (id) => (id.startsWith('LANGUAGE_ARTS-') ? 'LANGUAGE_ARTS' : id.split('-').slice(0, 2).join('-'));
const SUBJECT = { MEAS: 'Math', COUNT: 'Math', OPS: 'Math', PTRN: 'Math', TIME: 'Math', GEOM: 'Math', LA: 'Language arts', LANGUAGE_ARTS: 'Language arts', SCI: 'Science', SS: 'Social studies' };
const subjectOf = (id) => SUBJECT[id.match(/^[A-Z_]+?(?=\d|-|$)/)?.[0] ?? ''] ?? SUBJECT[id.split('-')[0]] ?? 'Other';

// Subskills of one skill go together, as a lesson's objectives would.
const batches = [];
const bySkill = new Map();
for (const s of subskills) bySkill.set(skillOf(s.id), [...(bySkill.get(skillOf(s.id)) ?? []), s]);
for (const list of bySkill.values()) for (let i = 0; i < list.length; i += per) batches.push(list.slice(i, i + per));

const server = await vite.createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, resolve: { alias: { '@': resolve(root, 'src'), 'server-only': resolve(root, 'vitest.stubs/server-only.ts') } } });
try {
  const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
  const { practiceCandidates, canvasPool } = await runner.import('/src/components/lumina/service/core/agent-canvas/canvasCandidates.ts');
  const { ai } = await runner.import('/src/components/lumina/service/aiClient.ts');
  const pool = canvasPool(null);
  if (dry) {
    let calls = 0, chars = 0;
    const real = ai.models.generateContent;
    ai.models.generateContent = async ({ contents }) => { calls += 1; chars += contents.length; return { text: '{"matches":[]}' }; };
    for (const b of batches) await practiceCandidates({ topic: b[0].text, gradeLevel: 'kindergarten', objectives: b.map(s => ({ id: s.id, text: s.text, grade: 'K' })) });
    ai.models.generateContent = real;
    const tokens = Math.round(chars / 4);
    console.log(`${subskills.length} subskills in ${batches.length} lessons: ${calls} calls, about ${tokens.toLocaleString()} input tokens, about $${(tokens * 0.1 / 1e6 + calls * 200 * 0.5 / 1e6).toFixed(2)} at the fast tier's list price`);
  } else {
    const rows = [];
    let done = 0;
    const work = [...batches];
    const lane = async () => {
      for (let b = work.shift(); b; b = work.shift()) {
        const offers = (await practiceCandidates({ topic: b[0].text, gradeLevel: 'kindergarten', objectives: b.map(s => ({ id: s.id, text: s.text, grade: 'K' })) })).canvases;
        for (const s of b) {
          const found = offers.filter(o => o.objectiveIds.includes(s.id)).map(o => ({ id: o.entry.id, title: o.entry.title, grades: o.entry.grades, voted: !o.pilot, below: !o.entry.grades.includes('K') }));
          rows.push({ id: s.id, short: short(s.id), subject: subjectOf(s.id), skill: skillOf(s.id), text: s.text, canvases: found });
        }
        done += 1;
        if (done % 10 === 0) console.log(`${done} of ${batches.length} lessons`);
      }
    };
    await Promise.all([lane(), lane()]);
    rows.sort((a, b) => a.subject.localeCompare(b.subject) || a.id.localeCompare(b.id));
    mkdirSync(out, { recursive: true });
    writeFileSync(resolve(out, 'k-canvas-fit.json'), JSON.stringify({ ranAt: new Date().toISOString(), pool: pool.length, rows }, null, 1));
    const none = rows.filter(r => !r.canvases.length);
    const onlyBelow = rows.filter(r => r.canvases.length && r.canvases.every(c => c.below));
    const onlyUnvoted = rows.filter(r => r.canvases.length && r.canvases.every(c => !c.voted));
    const subjects = Array.from(new Set(rows.map(r => r.subject)));
    const md = [
      `# Kindergarten subskills and the canvases that teach them`,
      ``,
      `Run ${new Date().toISOString().slice(0, 10)} with the lesson's own canvas finder over ${rows.length} subskills (audited K snapshot) and ${pool.length} canvases (voted and unvoted).`,
      ``,
      `| Subject | Subskills | With a canvas | None |`,
      `|---|---|---|---|`,
      ...subjects.map(s => { const r = rows.filter(x => x.subject === s); const n = r.filter(x => !x.canvases.length).length; return `| ${s} | ${r.length} | ${r.length - n} | ${n} |`; }),
      ``,
      `${onlyBelow.length} subskills are found only by a preschool canvas; ${onlyUnvoted.length} only by canvases with no vote yet.`,
      ``,
      `## No canvas fits`,
      ...subjects.flatMap(s => { const r = none.filter(x => x.subject === s); return r.length ? [``, `### ${s} (${r.length})`, ``, ...r.map(x => `- ${x.short}: ${x.text.trim()}`)] : []; }),
      ``,
      `## Found only by a preschool canvas`,
      ``,
      ...onlyBelow.map(x => `- ${x.short}: ${x.text.trim()} -> ${x.canvases.map(c => c.id).join(', ')}`),
    ].join('\n');
    writeFileSync(resolve(out, 'k-canvas-gaps.md'), md + '\n');
    console.log(`${rows.length} subskills: ${rows.length - none.length} with a canvas, ${none.length} with none. Wrote ${out}`);
  }
} finally {
  await server.close();
}
