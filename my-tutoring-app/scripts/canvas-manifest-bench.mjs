// Does the manifest place a canvas where one fits? Runs canvas retrieval and the real manifest call for each objective a
// canvas spec was built for, as the pilot student (pilot + library pool) or as another student (library only), and
// reports what was offered and what the curator placed. Calls the model (one flash-lite match + the manifest + eval-mode
// resolution per run, metered by the shared client).
//
// Usage: node scripts/canvas-manifest-bench.mjs --ids=ten-first,sound-sort [--student=1004] [--extra=slope|negative|excavator]
// --topic="excavators and dump trucks" [--band=elementary] [--runs=3]: the free-topic launch path (the brief writes the
// objectives, then retrieval and the manifest), expecting any canvas.
// --pk=<ids>: treat these K canvases as PK in this run only (no file changes), to try a preschool lesson before PK canvases
// exist. With --topic and --band=preschool, passes when the lesson places two or more canvases.
// --offer=<ids>: skip retrieval and offer these canvases for every objective (tests the curator's text alone).
// --extra=excavator: a three-objective excavator lesson at grades 1 and 2 (the 12-09 lesson that got practice-studio twice).
process.env.LUMINA_HOME_SERVER ??= 'yes'; // made-up content, never a real child's
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import * as vite from 'vite';

if (!process.env.OPENAI_API_KEY) {
  const match = readFileSync('.env.local', 'utf8').match(/^OPENAI_API_KEY=(.*)$/m);
  if (match) process.env.OPENAI_API_KEY = match[1].trim().replace(/^["']|["']$/g, '');
}
const arg = (n) => process.argv.find(a => a.startsWith(`--${n}=`))?.split('=').slice(1).join('=');
const root = process.cwd();
const ids = (arg('ids') ?? '').split(',').filter(Boolean);
const studentId = arg('student') ?? '1004';
const cases = ids.map(id => {
  const s = JSON.parse(readFileSync(resolve(root, 'qa/canvas/specs', id, 'spec.json'), 'utf8'));
  const g = String(s.serves?.grades?.[0] ?? '');
  return { expect: id, topic: s.request?.topic ?? s.title, grade: g, objective: s.request?.objective ?? s.title };
});
if (arg('extra') === 'slope') cases.push(
  { expect: 'slope-two-points', topic: 'Slope as rise over run', grade: '8', objective: 'Find the slope of a line as rise over run from two points on a coordinate grid' },
);
// Objectives no canvas was built for: a canvas offered here should be a near neighbour at best, and placed rarely.
if (arg('extra') === 'negative') cases.push(
  { expect: null, topic: 'Comparing two-digit numbers', grade: '1', objective: 'Compare two two-digit numbers using the symbols >, = and <' },
  { expect: null, topic: 'Main idea', grade: '2', objective: 'Identify the main topic of a short informational text and the key details that support it' },
  { expect: null, topic: 'Butterfly life cycle', grade: '2', objective: 'Put the stages of a butterfly life cycle in order: egg, larva, pupa, adult' },
  { expect: null, topic: 'Measuring length with a ruler', grade: '2', objective: 'Measure the length of an object to the nearest inch with a ruler' },
);
const EXCAVATOR = ['Name the main parts of an excavator (boom, arm, bucket, tracks, cab) and the job each part does', 'Explain how an excavator uses hydraulics to push the arm and lift heavy loads', 'Describe how an excavator digs and loads a truck at a construction site'];
if (arg('extra') === 'excavator') for (const grade of ['1', '2']) cases.push({ expect: 'any canvas', topic: 'Excavators', grade, objectives: EXCAVATOR });
if (arg('topic')) for (let i = 0; i < Number(arg('runs') ?? 3); i++) cases.push({ expect: 'any canvas', topic: arg('topic'), bandName: arg('band') ?? 'elementary', brief: true });
if (!cases.length) throw new Error('need --ids=<spec ids>');
const band = (g) => (g === 'PK' ? 'preschool' : g === 'K' ? 'kindergarten' : Number(g) <= 5 ? 'elementary' : Number(g) <= 8 ? 'middle-school' : 'high-school');

const server = await vite.createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, resolve: { alias: { '@': resolve(root, 'src'), 'server-only': resolve(root, 'vitest.stubs/server-only.ts') } } });
const rows = [];
try {
  const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
  const { generateExhibitManifestStreaming } = await runner.import('/src/components/lumina/service/manifest/generate-manifest.ts');
  const { practiceCandidates, findCanvas } = await runner.import('/src/components/lumina/service/core/agent-canvas/canvasCandidates.ts');
  const { generateIntroBriefing } = await runner.import('/src/components/lumina/service/lessonService.ts');
  if (arg('pk')) {
    for (const id of arg('pk').split(',')) {
      const found = findCanvas(id);
      if (!found) throw new Error(`--pk: no library or pilot canvas "${id}"`);
      found.entry.grades = ['PK', ...found.entry.grades.filter(g => g !== 'PK')];
    }
  }
  for (const c of cases) {
    const t0 = Date.now();
    const gradeLevel = c.bandName ?? band(c.grade);
    const objectives = c.brief
      ? (await generateIntroBriefing(c.topic, gradeLevel)).objectives
      : (c.objectives ?? [c.objective]).map((text, i) => ({ id: `obj${i + 1}`, text, verb: 'apply', icon: '', grade: c.grade }));
    if (c.brief) console.log(`objectives: ${objectives.map(o => o.text).join(' | ')}`);
    const forced = arg('offer')?.split(',').map(id => ({ ...findCanvas(id), objectiveIds: objectives.map(o => o.id) }));
    const found = forced ? { canvases: forced } : await practiceCandidates({ topic: c.topic, gradeLevel, objectives, studentId, several: true });
    const offers = found.canvases;
    const manifest = await generateExhibitManifestStreaming(c.topic, gradeLevel, objectives, null, {}, { studentId, canvasOffers: offers });
    const comps = (manifest.objectiveBlocks ?? []).flatMap(b => b.components.map(x => x.componentId === 'agent-canvas' ? `agent-canvas[${x.config?.canvasId ?? '?'}]` : x.componentId));
    const placed = (manifest.objectiveBlocks ?? []).flatMap(b => b.components).flatMap(x => (x.componentId === 'agent-canvas' ? [x.config?.canvasId] : []));
    // Problems as served: 5 of one canvas at most (MAX_PROBLEMS in agent-canvas.ts), fewer in a preschool lesson.
    const canvasComps = (manifest.objectiveBlocks ?? []).flatMap(b => b.components).filter(x => x.componentId === 'agent-canvas');
    const problems = canvasComps.reduce((n, x) => n + Math.min(x.config?.maxProblems ?? 5, findCanvas(x.config?.canvasId)?.entry.problems ?? 0), 0);
    const row = { problems, assessment: manifest.finalAssessment?.componentId ?? null, expect: c.expect, gradeLevel, pk: offers.filter(o => o.entry.grades.includes('PK')).map(o => o.entry.id), offeredFor: Object.fromEntries(offers.map(o => [o.entry.id, o.topicOnly ? 'topic' : o.objectiveIds])), objectives: objectives.map(o => o.text), offered: offers.map(o => o.entry.id), placed, components: comps, ms: Date.now() - t0 };
    rows.push(row);
    console.log(`${c.expect}: offered [${row.offered.join(', ')}] (${Object.entries(row.offeredFor).map(([id, f]) => `${id}=${f}`).join('; ')}) placed [${placed.join(', ')}] | ${comps.join(' > ')} | ${problems} canvas problems, then ${row.assessment ?? 'no assessment'} (${Math.round(row.ms / 1000)} s)`);
  }
} finally {
  await server.close();
}
const want = (r, list) => (r.expect === 'any canvas' ? list.length >= (r.pk.length > 1 ? 2 : 1) : list.includes(r.expect));
const hit = rows.filter(r => want(r, r.offered)).length, placed = rows.filter(r => want(r, r.placed)).length;
console.log(`\noffered its own canvas ${hit}/${rows.length}; placed it ${placed}/${rows.length}`);
mkdirSync(resolve(root, 'qa/canvas/bench'), { recursive: true });
const out = resolve(root, 'qa/canvas/bench', `manifest-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`);
writeFileSync(out, JSON.stringify({ studentId, rows }, null, 2));
console.log(`saved ${out}`);
