// A child who holds a named misconception: is the canvas built for it offered at lesson launch, shown to the
// manifest as built for that idea, served with its tagged problems, and read by code on a Check?
// One flash-lite call (the canvas matcher). No account, no store write.
// Run from my-tutoring-app: node scripts/misconception-canvas-probe.mjs [misconceptionId] [subskillId] [grade] ["objective text"] [studentId]
// A pilot-tier canvas is offered only to a pilot student (default 1004), so pass that id to see one.
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const nextEnv = await import('@next/env');
(nextEnv.loadEnvConfig ?? nextEnv.default.loadEnvConfig)(ROOT);
const vite = await import(pathToFileURL(join(ROOT, 'node_modules/vite/dist/node/index.js')).href);
const server = await vite.createServer({ configFile: false, root: ROOT, logLevel: 'error', appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  resolve: { alias: { '@': resolve(ROOT, 'src'), 'server-only': resolve(ROOT, 'vitest.stubs/server-only.ts') } } });
const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
const L = '/src/components/lumina';
const { practiceCandidates, findCanvas } = await runner.import(`${L}/service/core/agent-canvas/canvasCandidates.ts`);
const { withCanvasOffers } = await runner.import(`${L}/service/manifest/generate-manifest.ts`);
const { UNIVERSAL_CATALOG } = await runner.import(`${L}/service/manifest/catalog/index.ts`);
const { libraryLesson } = await runner.import(`${L}/service/core/agent-canvas/agent-canvas.ts`);
const { namedEvidence } = await runner.import(`${L}/primitives/visual-primitives/core/agent-canvas/namedMisconception.ts`);

const [id = 'place.digit-face-value', subskillId = 'NBT003-02-a', grade = '3',
  text = 'Identify the value represented by each digit in a three-digit number', studentId] = process.argv.slice(2);
const objectives = [{ id: 'obj1', text, grade, subskillId }];
let failed = 0;
const say = (ok, line) => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} ${line}`); };

for (const [label, held] of [['holds the idea', [id]], ['does not hold it', []]]) {
  const { canvases } = await practiceCandidates({ topic: text, gradeLevel: 'elementary', objectives, misconceptionIds: held, studentId });
  const targeted = canvases.filter(c => c.targets?.includes(id));
  console.log(`\n== child ${label}: offered ${canvases.map(c => c.entry.id + (c.targets ? ` [built for ${c.targets}]` : '')).join(', ') || 'none'}`);
  if (!held.length) { say(!canvases.some(c => c.targets), 'no canvas is marked as built for this child'); continue; }
  say(targeted.length > 0 && canvases[0] === targeted[0], 'the canvas built for the idea is offered first');
  if (!targeted.length) continue;
  const entry = withCanvasOffers(UNIVERSAL_CATALOG, canvases, objectives).find(c => c.id === `canvas:${targeted[0].entry.id}`);
  say(/Built to find and fix a wrong idea this learner has shown/.test(entry?.description ?? ''), `the manifest reads: ...${(entry?.description ?? '').slice(-190)}`);
  const lesson = await libraryLesson(findCanvas(targeted[0].entry.id).entry, `grade ${grade}`);
  const tagged = lesson.challenges.filter(c => c.missId === id);
  say(tagged.length >= 2 && lesson.challenges[lesson.challenges.length - 1].missId === id, `served ${lesson.challenges.length} problems, ${tagged.length} tagged, the last one tagged`);
  const first = { earlierTries: 0, helped: false };
  for (const c of tagged) {
    say(namedEvidence(c, { ...first, correct: false, scene: c.missScene }) === 'shown', `${c.id}: the recorded wrong build reads as the idea shown (${JSON.stringify(c.missScene)})`);
    say(namedEvidence(c, { ...first, correct: true, scene: c.proofScene }) === 'passed', `${c.id}: a first-try right build reads as a pass`);
    say(namedEvidence(c, { ...first, correct: false, scene: c.scene }) === null, `${c.id}: an untouched canvas checked wrong says nothing`);
  }
}
await server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
