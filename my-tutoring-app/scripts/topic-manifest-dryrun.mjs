// Dry-run the manifest for one topic at one or more levels, several times each: canvas retrieval plus the real manifest
// call, the way a lesson launches (no hydration, no lesson). Reports what each run placed and flags any 3D scene
// (`scene3d` in the catalog). Calls the model (one flash-lite match + the manifest + eval-mode resolution per run, metered
// by the shared client).
//
// Usage: node scripts/topic-manifest-dryrun.mjs --topic="Excavators and dump trucks" --levels=preschool,elementary [--runs=3] [--student=1004]
//   --objectives="text|text" overrides the default two objectives (an Identify and a counting Apply).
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
const topic = arg('topic') ?? 'Excavators and dump trucks';
const levels = (arg('levels') ?? 'preschool,elementary').split(',').filter(Boolean);
const runs = Number(arg('runs') ?? 3);
const studentId = arg('student') ?? '1004';
const GRADE = { toddler: 'PK', preschool: 'PK', kindergarten: 'K', elementary: '1', 'middle-school': '6', 'high-school': '9' };
const texts = arg('objectives')?.split('|') ?? [
  `Name the machines in "${topic}" and say what job each one does`,
  `Count how many scoops it takes to fill a truck while loading it`,
];

const server = await vite.createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, resolve: { alias: { '@': resolve(root, 'src'), 'server-only': resolve(root, 'vitest.stubs/server-only.ts') } } });
const rows = [];
try {
  const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
  const { generateExhibitManifestStreaming } = await runner.import('/src/components/lumina/service/manifest/generate-manifest.ts');
  const { practiceCandidates } = await runner.import('/src/components/lumina/service/core/agent-canvas/canvasCandidates.ts');
  const { UNIVERSAL_CATALOG } = await runner.import('/src/components/lumina/service/manifest/catalog/index.ts');
  const scene3d = new Set(UNIVERSAL_CATALOG.filter(c => c.scene3d).map(c => c.id));
  for (const level of levels) for (let r = 1; r <= runs; r++) {
    const objectives = texts.map((text, i) => ({ id: `obj${i + 1}`, text, verb: i ? 'apply' : 'identify', icon: '', grade: GRADE[level] }));
    const t0 = Date.now();
    const found = await practiceCandidates({ topic, gradeLevel: level, objectives, studentId });
    const manifest = await generateExhibitManifestStreaming(topic, level, objectives, null, {}, { studentId, canvasOffers: found.canvases, planOffers: found.plans });
    const comps = (manifest.objectiveBlocks ?? []).flatMap(b => b.components);
    const names = comps.map(x => x.componentId === 'agent-canvas' ? `canvas:${x.config?.canvasId ?? '?'}` : x.componentId);
    const row = { level, run: r, offered: found.canvases.map(o => o.entry.id), components: names, canvases: names.filter(n => n.startsWith('canvas:')).length, scene3d: names.filter(n => scene3d.has(n)), ms: Date.now() - t0 };
    rows.push(row);
    console.log(`${level} #${r}: offered [${row.offered.join(', ')}] | ${names.join(' > ')}${row.scene3d.length ? `  <-- 3D: ${row.scene3d.join(', ')}` : ''} (${Math.round(row.ms / 1000)} s)`);
  }
} finally {
  await server.close();
}
for (const level of levels) {
  const mine = rows.filter(r => r.level === level);
  console.log(`${level}: ${mine.filter(r => r.scene3d.length).length}/${mine.length} runs placed a 3D scene; ${mine.filter(r => r.canvases).length}/${mine.length} placed a canvas`);
}
mkdirSync(resolve(root, 'qa/topic-traces'), { recursive: true });
const out = resolve(root, 'qa/topic-traces', `dryrun-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`);
writeFileSync(out, JSON.stringify({ topic, studentId, rows }, null, 2));
console.log(`saved ${out}`);
