#!/usr/bin/env node
// Counts the places that still break one of Chris's principles (PRINCIPLES.md), so every sweep
// measures the same thing. Free: reads source files only.
//
//   node scripts/principles-scan.mjs            counts per principle
//   node scripts/principles-scan.mjs --list=2   the files for principle 2 (or 1, 3, 6, 7)
//
// A hit is a lead, not a verdict: a Check button an open build needs is allowed (principle 2).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = join(fileURLToPath(import.meta.url), '..', '..');
const lumina = join(app, 'src', 'components', 'lumina');

function walk(dir, keep, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, keep, out);
    else if (keep(name)) out.push(path);
  }
  return out;
}

const isSource = (name) => name.endsWith('.tsx') && !/\.test\.tsx$|Tester\.tsx$/.test(name);
const primitives = walk(join(lumina, 'primitives'), isSource);
const canvases = walk(join(app, 'qa', 'canvas'), (n) => n.endsWith('.tsx'));

// Principle 1: catalog entries that record no act. An entry counts when it neither submits an evaluation
// (`supportsEvaluation` in the catalog or the registry) nor is wired to a boss (`bossEntry`): what the child does
// there is not judged or kept.
// Each is decided in qa/principles/the-child-acts.md (becomes a canvas, gains an act, or stays as an opener).
const catalogDir = join(lumina, 'service', 'manifest', 'catalog');
const registry = readFileSync(join(lumina, 'config', 'primitiveRegistry.tsx'), 'utf8');
const evaluatedInRegistry = (id) => {
  const at = registry.indexOf(`\n  '${id}': {`);
  return at >= 0 && /supportsEvaluation:\s*true/.test(registry.slice(at, registry.indexOf('\n  },', at)));
};
const noAct = [];
for (const name of readdirSync(catalogDir).filter((n) => n.endsWith('.ts') && !n.endsWith('.test.ts'))) {
  const text = readFileSync(join(catalogDir, name), 'utf8');
  for (const entry of text.split(/\n  \{\n\s+id: '/).slice(1)) {
    const id = entry.slice(0, entry.indexOf("'"));
    const body = entry.split(/\n  \},?\n/)[0];
    if (!/supportsEvaluation:\s*true|bossEntry\(/.test(body) && !evaluatedInRegistry(id)) noAct.push(`${name}: ${id}`);
  }
}

const rules = {
  1: {
    what: 'catalog entries that record no act (no evaluation, no boss)',
    hits: noAct,
  },
  2: {
    what: 'native primitives with a Check or Submit button',
    files: primitives,
    test: /Check Answer|Check answer|Submit Answer|Submit answer|>\s*(Check|Submit)\s*</,
  },
  3: {
    what: 'controls disabled while the tutor talks or a judge is pending',
    files: [...primitives, ...canvases],
    test: /disabled=\{[^}]*\b(isSpeaking|speaking|tutorSpeaking|isTalking|isJudging|judging|isPending|awaitingJudge)\b/,
  },
  6: {
    what: 'speech judged on the page (mic level or audio analysis)',
    files: [...primitives, ...canvases],
    test: /getUserMedia|AnalyserNode|createAnalyser|getByteFrequencyData|getFloatTimeDomainData|useVoice\(/,
  },
  7: {
    what: 'native primitives that draw emoji pictures',
    files: primitives,
    test: /[\u{1F300}-\u{1FAFF}]/u,
  },
};

const listArg = process.argv.find((a) => a.startsWith('--list='));
const only = listArg ? Number(listArg.slice(7)) : null;

for (const [id, rule] of Object.entries(rules)) {
  if (only && Number(id) !== only) continue;
  const hits = rule.hits ?? rule.files.filter((f) => rule.test.test(readFileSync(f, 'utf8'))).map((f) => relative(app, f));
  console.log(`principle ${id}: ${hits.length} ${rule.what}`);
  if (only) for (const h of hits) console.log(`  ${h}`);
}
if (!only) console.log('List one: --list=<principle>. Rules and sweeps: PRINCIPLES.md');
