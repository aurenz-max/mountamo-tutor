// Probe: does planSpokenPractice produce a verified plan for an objective, and
// if not, why? Prints every rejected planning attempt (the console.warn lines
// the server log drops when only the final error is pasted), then runs the
// full generator once per objective. Real Gemini calls, no student writes.
//
//   node scripts/probe-di-spoken-practice-plan.mjs [draws=3] [out.json]
//
// Built for the preschool construction objective "Explain how an excavator
// fills up a dump truck", which shipped an empty di-spoken-practice
// ("No verified spoken-practice plan after 2 attempts").
process.env.LUMINA_HOME_SERVER ??= 'yes'; // made-up content, never a real child's
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer, createServerModuleRunner } from 'vite';

const root = process.cwd();
if (!process.env.OPENAI_API_KEY) {
  const match = readFileSync(resolve(root, '.env.local'), 'utf8').match(/^OPENAI_API_KEY=(.*)$/m);
  if (match) process.env.OPENAI_API_KEY = match[1].trim().replace(/^["']|["']$/g, '');
}
const draws = Number(process.argv[2] || 3);
const output = resolve(root, process.argv[3] || 'qa/eval-reports/di-spoken-practice-plan-probe.json');

const CASES = [
  { name: 'excavator', topic: 'Construction trucks', grade: 'Preschool',
    objectiveText: 'Explain how an excavator fills up a dump truck' },
  { name: 'dump-truck', topic: 'Construction trucks', grade: 'Preschool',
    objectiveText: 'Explain how a dump truck empties its load' },
  // Must still refuse: a procedure is not one proposition.
  { name: 'procedure', topic: 'Adding', grade: 'Grade 2', expectRefusal: true,
    objectiveText: 'Explain how to solve a two-digit addition problem step by step' },
];

const server = await createServer({ configFile: false, root, logLevel: 'error', appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  resolve: { alias: { '@': resolve(root, 'src'), 'server-only': resolve(root, 'vitest.stubs/server-only.ts') } },
});
const evidence = { startedAt: new Date().toISOString(), draws, results: [] };
const save = () => writeFileSync(output, JSON.stringify(evidence, null, 2));

// Capture the planner's per-attempt warnings for the current draw.
let captured = [];
const warn = console.warn.bind(console);
const error = console.error.bind(console);
console.warn = (...a) => { captured.push(a.map(String).join(' ')); warn(...a); };
console.error = (...a) => { captured.push(a.map(String).join(' ')); error(...a); };

try {
  const runner = createServerModuleRunner(server.environments.ssr, { hmr: false });
  const base = '/src/components/lumina/service/direct-instruction/';
  const { planSpokenPractice } = await runner.import(`${base}spokenPracticePlan.ts`);
  const { generateDiSpokenPractice } = await runner.import(`${base}gemini-di-spoken-practice.ts`);

  for (const c of CASES) {
    for (let d = 0; d < draws; d++) {
      captured = [];
      let plan = null; let failure = null;
      try {
        plan = await planSpokenPractice(c.topic, c.grade, undefined, c.objectiveText, ['explain_concept']);
      } catch (e) { failure = e instanceof Error ? e.message : String(e); }
      const row = { case: c.name, kind: 'plan', draw: d + 1, plan, failure, attempts: captured };
      evidence.results.push(row); save();
      console.log('PLAN', c.name, d + 1, failure ? `FAIL ${failure}` : `${plan.task} "${plan.conceptStatement ?? 'open'}"`);
    }
    captured = [];
    let data = null; let failure = null;
    try {
      data = await generateDiSpokenPractice(c.topic, c.grade,
        { objectiveText: c.objectiveText, targetEvalMode: 'explain_concept' });
    } catch (e) { failure = e instanceof Error ? e.message : String(e); }
    const items = data?.items ?? [];
    evidence.results.push({ case: c.name, kind: 'session', failure, items: items.length,
      shipped: items.map((i) => ({ instance: i.stimulusText, ask: i.ask, concept: i.conceptStatement,
        anchors: [i.expectedAnswer, ...(i.alternates ?? [])] })),
      fallback: data?.planFallback, log: captured });
    save();
    console.log('SESSION', c.name, failure ? `FAIL ${failure}` : `${items.length} items`,
      c.expectRefusal ? '(expect 0)' : '(expect >= 3)');
  }
} finally {
  evidence.finishedAt = new Date().toISOString();
  save();
  await server.close();
  console.log('Saved', output);
}
