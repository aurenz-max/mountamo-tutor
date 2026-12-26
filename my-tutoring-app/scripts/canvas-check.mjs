// Check a canvas spec the way the canvas author's ship checks do, with no model call. Needs Chromium.
// A spec is a folder: qa/canvas/specs/<id>/spec.json + program.tsx. Any author can write one (the model's saved run,
// Claude Code, a person); this script is the gate they all pass. See .claude/skills/canvas-primitive/SKILL.md.
//
// Usage:
//   node scripts/canvas-check.mjs --from=<qa/canvas run name> --id=<spec id>   start a spec folder from a saved run
//   node scripts/canvas-check.mjs --spec=<spec id>                              play every problem both ways
//   node scripts/canvas-check.mjs --spec=<spec id>                              ...on a pass, a spec with serves enters the pilot tier
//   node scripts/canvas-check.mjs --spec=<spec id> --promote                    ...and, on a pass, put it in the lesson library
//   node scripts/canvas-check.mjs --spec=<spec id> --verify                     the gate: play it, write no tier file, fail when its tier entry is missing or stale
//   node scripts/canvas-check.mjs --reindex                                     copy each spec's serves into its tier entry and rewrite both indexes (no browser)
//
// --spec plays each problem at rest, through its proof and through its miss, saves the three screenshots to
// specs/<id>/plays/ (plus <n>-proof-<name>.png after any step marked "shot": "<name>"), and when every problem passes writes qa/canvas/<id>.json (the tester's "Saved" list opens it).
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as vite from 'vite';

const arg = (name) => process.argv.find(a => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const root = process.cwd();
const specsDir = resolve(root, 'qa/canvas/specs');
const ID = /^[a-z0-9][a-z0-9-]{0,60}$/;

const libDir = resolve(root, 'src/components/lumina/service/core/agent-canvas/library');
const pilotDir = resolve(libDir, 'pilot');
const LIB_WHAT = 'every canvas a lesson can be served. Each entry passed the check (every problem played\n * both ways in a browser) and was approved by the user (a play in the tester, or a thumbs up in a lesson).';
const PILOT_WHAT = 'canvases that passed the check and wait for the user\'s vote. Offered only to the pilot\n * student (`canvasCandidates.ts`); a thumbs up runs --promote, which moves the entry to the library.';
const PILOT_IMPORT = "import type { CanvasLibraryEntry } from '../index';\n\n";

// The tags selection reads beside the summary. They are facts about the canvas (what the child does in it and the idea
// its world models); none names a curriculum id or a lesson.
const SUBJECTS = ['MATHEMATICS', 'LANGUAGE_ARTS', 'SCIENCE', 'SOCIAL_STUDIES'];
// build: assemble or construct the answer. experiment: set something, run it, read the result. place: put one thing
// at a position. sort / order / count / measure / predict: as named. choose: pick which things to use.
const ACTIONS = ['build', 'experiment', 'place', 'sort', 'order', 'count', 'measure', 'predict', 'choose'];
const SERVES_SHAPE = `serves: { grades: ["8"], subject: "${SUBJECTS.join(' | ')}", action: ["<1-2 of ${ACTIONS.join(', ')}>"], mechanism: "<the idea its world models, 2-8 words>", summary: "<what the learner does and the skill it shows, one sentence>" }`;

/** What keeps a spec's `serves` out of a lesson tier. Empty = it can enter. */
function servesIssues(serves) {
  const issues = [];
  if (!Array.isArray(serves?.grades) || !serves.grades.length) issues.push('grades');
  if (typeof serves?.summary !== 'string' || serves.summary.length < 20) issues.push('summary');
  if (!SUBJECTS.includes(serves?.subject)) issues.push('subject');
  if (!Array.isArray(serves?.action) || !serves.action.length || serves.action.length > 2 || serves.action.some(a => !ACTIONS.includes(a))) issues.push('action');
  if (typeof serves?.mechanism !== 'string' || serves.mechanism.trim().length < 4 || serves.mechanism.length > 60) issues.push('mechanism');
  return issues;
}

/** The difficulty bands a tier entry's problems cover (`bandsOf` in canvasPractice.ts, without the module runner). */
const bandsIn = (problems) => ['easy', 'medium', 'hard'].filter(b => problems.some(p => p.difficulty?.band === b));

/** Regenerate a tier's index.ts from the .json entries in its folder. Returns the entry count. */
function writeIndex(dir, name, what, typeImport = '') {
  const entries = readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(readFileSync(resolve(dir, f), 'utf8')));
  const head = typeImport || `export type CanvasSubject = ${SUBJECTS.map(v => `'${v}'`).join(' | ')};
/** What the child does in the canvas. */
export type CanvasAction = ${ACTIONS.map(v => `'${v}'`).join(' | ')};
export interface CanvasLibraryEntry { id: string; title: string; grades: string[]; subject: CanvasSubject; action: CanvasAction[]; /** The idea the canvas's world models. */ mechanism: string; summary: string; problems: number; /** Apply practice: the rule the child already knows and uses here; the canvas never states it. */ knows?: string; /** The difficulty bands its problems cover, as code computed them. */ bands?: Array<'easy' | 'medium' | 'hard'>; /** Named misconceptions (service/misconceptions) it was built to test and fix. */ targets?: string[]; load: () => Promise<unknown> }

`;
  writeFileSync(resolve(dir, 'index.ts'), `/**
 * The canvas ${name === 'CANVAS_LIBRARY' ? 'library' : 'pilot'}: ${what}
 * GENERATED by \`scripts/canvas-check.mjs\`; do not edit. This file holds only what selection reads; a program loads when
 * its canvas is served.
 */
${head}export const ${name}: CanvasLibraryEntry[] = [
${entries.map(e => `  { id: ${JSON.stringify(e.id)}, title: ${JSON.stringify(e.title)}, grades: ${JSON.stringify(e.serves.grades)}, subject: ${JSON.stringify(e.serves.subject)}, action: ${JSON.stringify(e.serves.action)}, mechanism: ${JSON.stringify(e.serves.mechanism)}, summary: ${JSON.stringify(e.serves.summary)}, problems: ${e.problems.length}, ${e.practice?.knows ? `knows: ${JSON.stringify(e.practice.knows)}, ` : ''}${bandsIn(e.problems).length ? `bands: ${JSON.stringify(bandsIn(e.problems))}, ` : ''}${e.serves.targets?.length ? `targets: ${JSON.stringify(e.serves.targets)}, ` : ''}load: () => import('./${e.id}.json').then(m => m.default) },`).join('\n')}
];
`);
  return entries.length;
}

if (arg('from')) {
  const id = arg('id');
  if (!id || !ID.test(id)) throw new Error('need --id (lowercase letters, digits, hyphens)');
  const saved = JSON.parse(readFileSync(resolve(root, 'qa/canvas', `${arg('from')}.json`), 'utf8'));
  const dir = resolve(specsDir, id);
  if (existsSync(resolve(dir, 'spec.json'))) throw new Error(`${dir} already holds a spec`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, 'program.tsx'), saved.source);
  writeFileSync(resolve(dir, 'spec.json'), JSON.stringify({
    id, title: saved.title, request: saved.request, from: arg('from'), program: 'program.tsx',
    problems: [{ params: saved.params ?? {}, ask: saved.ask, goal: saved.goal, proof: saved.proof, miss: saved.miss ?? [] }],
  }, null, 2));
  console.log(`wrote ${dir}: program.tsx and spec.json with 1 problem. Add problems, then --spec=${id}`);
  process.exit(0);
}

if (process.argv.includes('--reindex')) {
  // `serves` is selection metadata, not the program, so it reaches a tier entry without replaying the problems.
  let synced = 0;
  const untagged = [];
  for (const tier of [libDir, pilotDir]) {
    for (const f of readdirSync(tier).filter(f => f.endsWith('.json'))) {
      const entry = JSON.parse(readFileSync(resolve(tier, f), 'utf8'));
      const specFile = resolve(specsDir, entry.id, 'spec.json');
      const serves = existsSync(specFile) ? JSON.parse(readFileSync(specFile, 'utf8')).serves : entry.serves;
      const issues = servesIssues(serves);
      if (issues.length) { untagged.push(`${entry.id} (${issues.join(', ')})`); continue; }
      if (JSON.stringify(serves) !== JSON.stringify(entry.serves)) { writeFileSync(resolve(tier, f), `${JSON.stringify({ ...entry, serves }, null, 1)}\n`); synced++; }
    }
  }
  if (untagged.length) { console.log(`BLOCKED: ${untagged.length} tier entr${untagged.length === 1 ? 'y' : 'ies'} with an incomplete serves; nothing indexed:\n - ${untagged.join('\n - ')}\nspec.json needs ${SERVES_SHAPE}`); process.exit(1); }
  const n = writeIndex(libDir, 'CANVAS_LIBRARY', LIB_WHAT);
  const m = writeIndex(pilotDir, 'CANVAS_PILOT', PILOT_WHAT, PILOT_IMPORT);
  console.log(`reindexed: ${synced} entr${synced === 1 ? 'y' : 'ies'} updated; ${n} in the library, ${m} in the pilot.`);
  process.exit(0);
}

const id = arg('spec');
if (!id || !ID.test(id)) throw new Error('need --spec=<id> or --from=<saved run> --id=<id>');
const dir = resolve(specsDir, id);
const spec = JSON.parse(readFileSync(resolve(dir, 'spec.json'), 'utf8'));
// A Windows checkout gives the program CRLF line ends; the tier entry holds the source, so it is read with LF either way.
const source = readFileSync(resolve(dir, spec.program ?? 'program.tsx'), 'utf8').split(String.fromCharCode(13)).join('');
if (!Array.isArray(spec.problems) || !spec.problems.length) throw new Error('the spec has no problems');

const server = await vite.createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, resolve: { alias: { '@': resolve(root, 'src'), 'server-only': resolve(root, 'vitest.stubs/server-only.ts') } } });
let failed = false;
try {
  const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
  const { compileDisplay, MAX_SPEC_SOURCE } = await runner.import('/src/components/lumina/service/gen-display/compile.ts');
  const { displayDocument } = await runner.import('/src/components/lumina/service/gen-display/document.ts');
  const { CanvasStage, callsGoal, restIssues, wordsIssues } = await runner.import('/src/components/lumina/service/agent-kit/canvas/stage.ts');
  const { drawnIssues } = await runner.import('/src/components/lumina/things/things.ts');
  const { styleNotes } = await runner.import('/src/components/lumina/service/agent-kit/canvas/canvasStyle.ts');
  const { readSpoken, spokenIssues, ruleIssues, canvasSpokenKey, canvasSpokenMisses } = await runner.import('/src/components/lumina/service/agent-kit/canvas/canvasSpoken.ts');
  const { spokenKeyText } = await runner.import('/src/components/lumina/components/live-activity/spokenKey.ts');
  const { hearKeyOf } = await runner.import('/src/components/lumina/components/live-activity/boss.ts');
  const { hearCandidates } = await runner.import('/src/components/lumina/service/typesafe/blindWordCandidates.ts');
  // How a said answer is heard: blind by the decisions model when code can offer it enough wrong options, else by the
  // tutor alone (an open answer has no closed set).
  const heardBy = (spoken) => {
    const misses = canvasSpokenMisses(spoken), hear = hearKeyOf(canvasSpokenKey(spoken), misses);
    return hear ? `heard blind by the decisions model among ${hearCandidates(hear, misses).candidates.length} options` : spoken.open ? 'open answer: the tutor judges it' : 'NOT heard by the decisions model: fewer than 3 wrong options, so list the 3 wrong answers children give as misrules';
  };
  const { sayAnyExamplesFor, sayAnyIssues } = await runner.import('/src/components/lumina/service/agent-kit/sayAnyWords.ts');
  const { canvasDifficulty, demandIssues, explainIssues, leverIssues, leverShapeIssues, practiceIssues, readPractice, readTeach } = await runner.import('/src/components/lumina/service/agent-kit/canvas/canvasPractice.ts');
  const compiled = compileDisplay(source, { maxSource: MAX_SPEC_SOURCE });
  if (!compiled.ok) throw new Error(`the program does not compile: ${compiled.errors.join('; ')}`);

  const blocking = [], advisories = [];
  // The shared look (canvasStyle.ts): advisory, since a canvas may need what the guide avoids.
  for (const n of styleNotes(source)) advisories.push(`style: ${n}`);
  if (!callsGoal(source)) blocking.push('the program never calls lumina.goal(met)');
  // Every value a problem sets must be one the program reads; otherwise the problems are the same canvas.
  const keys = [...new Set(spec.problems.flatMap(p => [...Object.keys(p.params ?? {}), ...(Array.isArray(p.levers) ? p.levers : []).flatMap(l => Object.keys(l?.params ?? {}))]))];
  for (const k of keys) if (!new RegExp(`params\\??\\.${k}\\b|params\\[['"]${k}['"]\\]|\\b${k}\\b[^;]*=\\s*params`).test(source)) blocking.push(`the program never reads params.${k}`);

  const stage = new CanvasStage();
  const plays = resolve(dir, 'plays');
  mkdirSync(plays, { recursive: true });
  const playLog = [], problems = [], restSeen = new Map();
  try {
    for (let i = 0; i < spec.problems.length; i++) {
      const p = spec.problems[i], n = i + 1, issues = [];
      // An explain item (`teach`) is said to a character, not built: its playthroughs are optional.
      const teach = p.teach != null ? readTeach(p.teach) : undefined;
      const html = displayDocument(compiled.js, p.params ?? {});
      // Proof and miss each load the page fresh; the proof's own rest screenshot is the problem's first screen.
      const [proof, miss] = await Promise.all([stage.play(html, p.proof ?? [], { restShot: true }), stage.play(html, p.miss ?? [])]);
      const rest = proof.rest;
      writeFileSync(resolve(plays, `${n}-rest.png`), proof.restPng);
      writeFileSync(resolve(plays, `${n}-proof.png`), proof.png);
      writeFileSync(resolve(plays, `${n}-miss.png`), miss.png);
      for (const [kind, run] of [['proof', proof], ['miss', miss]]) {
        for (const s of run.shots ?? []) writeFileSync(resolve(plays, `${n}-${kind}-${s.name.replace(/[^a-z0-9-]/gi, '-')}.png`), s.png);
      }
      // Advisory: a long proof passes through screens nobody looks at unless some steps are marked `shot`.
      if ((p.proof ?? []).length > 6 && !(p.proof ?? []).some(s => s.shot)) advisories.push(`problem ${n}: the proof has ${p.proof.length} steps and no "shot"; mark the step that ends each phase so its screen can be read`);
      issues.push(...drawnIssues([...new Set([...proof.pics, ...miss.pics])]));
      issues.push(...restIssues(rest)); // the same rest rules the AI author ships under
      if (!(p.proof ?? []).length) { if (!teach) issues.push('no proof steps'); }
      else if (proof.stepErrors.length || proof.after.errors.length) issues.push(`the proof did not run: ${[...proof.stepErrors, ...proof.after.errors].slice(0, 2).join('; ')}`);
      else if (proof.after.goal !== true) issues.push(`the proof ends with the goal unmet (scene ${JSON.stringify(proof.after.scene).slice(0, 200)})`);
      issues.push(...wordsIssues(proof), ...wordsIssues(miss).map(s => `the miss: ${s}`));
      if (!(p.miss ?? []).length) { if (!teach) issues.push('no miss steps'); }
      else if (miss.stepErrors.length || miss.after.errors.length) issues.push(`the miss did not run: ${[...miss.stepErrors, ...miss.after.errors].slice(0, 2).join('; ')}`);
      else if (miss.after.goal !== false) issues.push('the wrong attempt meets the goal');
      // Open build (USER 2026-12-17): `also` holds other right builds, each a list of steps. Each must meet the goal and
      // end on a scene unlike the proof's and the other builds', so the gate shows the problem has more than one right
      // answer and the scene tells the tutor which build the child made. A spec with `"build": "open"` needs one per problem.
      const also = Array.isArray(p.also) ? p.also : [];
      if (spec.build === 'open' && !teach && !also.length) issues.push('an open build needs at least one other right build in "also"');
      const endScenes = [JSON.stringify(proof.after.scene)];
      for (const [k, steps] of also.entries()) {
        const run = await stage.play(html, Array.isArray(steps) ? steps : []);
        writeFileSync(resolve(plays, `${n}-also-${k + 1}.png`), run.png);
        const sc = JSON.stringify(run.after.scene);
        if (!Array.isArray(steps) || !steps.length) issues.push(`also ${k + 1}: no steps`);
        else if (run.stepErrors.length || run.after.errors.length) issues.push(`also ${k + 1}: did not run: ${[...run.stepErrors, ...run.after.errors].slice(0, 2).join('; ')}`);
        else if (run.after.goal !== true) issues.push(`also ${k + 1}: this other build ends with the goal unmet (scene ${sc.slice(0, 200)})`);
        else if (endScenes.includes(sc)) issues.push(`also ${k + 1}: ends on the same scene as an earlier build, so the scene cannot tell the two apart`);
        endScenes.push(sc);
      }
      if (!p.ask && spec.problems.length > 1) issues.push('each problem needs its own ask');
      // Say and show: a problem whose page reports lumina.answer can be answered out loud (the AI author's rules).
      // An explain item is judged on meaning, so the page's one-value answer is not its key.
      if (!teach) issues.push(...spokenIssues(p.ask ?? spec.ask ?? '', rest.answer, [proof.after.answer, miss.after.answer]));
      let spoken = teach ? null : readSpoken(rest.answer);
      // An open answer (any word a rule holds for): the gate finds the library words it holds for and stores them as the
      // judge's examples (sayAnyWords.ts); the program never writes them.
      if (spoken?.open && 'say' in spoken.open) {
        const examples = sayAnyExamplesFor(spoken.open.say, p.ask ?? spec.ask ?? '', spec.serves?.grades?.[0]);
        issues.push(...sayAnyIssues(spoken.open.say, examples, (spoken.misrules ?? []).map(m => String(m.says))).map(x => `open answer: ${x}`));
        spoken = { ...spoken, examples };
      }
      issues.push(...explainIssues(p.teach, p.ask ?? spec.ask ?? '', rest.text));
      // Difficulty: code scores the author's two stated facts and the proof it just ran (canvasPractice.ts).
      issues.push(...demandIssues(p.demand));
      const difficulty = canvasDifficulty({ demand: p.demand, proof: p.proof, teach });
      // Levers: each is this problem with changed params, played both ways like a problem.
      issues.push(...leverShapeIssues(p.levers));
      const levers = [];
      for (const [k, l] of (Array.isArray(p.levers) && !leverShapeIssues(p.levers).length ? p.levers : []).entries()) {
        const lp = { ...(p.params ?? {}), ...l.params }, lProof = l.proof ?? p.proof ?? [], lMiss = l.miss ?? p.miss ?? [];
        const lHtml = displayDocument(compiled.js, lp);
        const [a, b] = await Promise.all([stage.play(lHtml, lProof, { restShot: true }), stage.play(lHtml, lMiss)]);
        writeFileSync(resolve(plays, `${n}-${l.kind}-${k + 1}-rest.png`), a.restPng);
        writeFileSync(resolve(plays, `${n}-${l.kind}-${k + 1}-proof.png`), a.png);
        const playIssues = [...restIssues(a.rest), ...drawnIssues([...new Set([...a.pics, ...b.pics])])];
        if (!lProof.length) playIssues.push('no proof steps');
        else if (a.stepErrors.length || a.after.errors.length) playIssues.push(`its proof did not run: ${[...a.stepErrors, ...a.after.errors].slice(0, 2).join('; ')}`);
        else if (a.after.goal !== true) playIssues.push(`its proof ends with the goal unmet (scene ${JSON.stringify(a.after.scene).slice(0, 200)})`);
        playIssues.push(...wordsIssues(a));
        if (!lMiss.length) playIssues.push('no miss steps');
        else if (b.stepErrors.length || b.after.errors.length) playIssues.push(`its miss did not run: ${[...b.stepErrors, ...b.after.errors].slice(0, 2).join('; ')}`);
        else if (b.after.goal !== false) playIssues.push('its wrong attempt meets the goal');
        const lRead = readSpoken(a.rest.answer);
        // A lever keeps its problem's open answer, and so its library examples.
        const lSpoken = lRead?.open && spoken?.examples ? { ...lRead, examples: spoken.examples } : lRead;
        const lDifficulty = canvasDifficulty({ demand: l.demand ?? p.demand, proof: lProof });
        const refused = leverIssues(l, { ask: p.ask ?? spec.ask ?? '', spoken, difficulty },
          { playIssues, sameScreen: Buffer.compare(a.restPng, proof.restPng) === 0, spoken: lSpoken, difficulty: lDifficulty });
        issues.push(...refused.map(s => `lever ${k + 1} (${l.kind}): ${s}`));
        if (!refused.length) levers.push({ kind: l.kind, when: l.when.trim(), says: l.says.trim(), params: lp, ...(l.ask ? { ask: l.ask } : {}), ...(l.goal ? { goal: l.goal } : {}),
          proof: lProof, miss: lMiss, scene: a.rest.scene, proofScene: a.after.scene, missScene: b.after.scene, ...(lSpoken ? { spoken: lSpoken } : {}), ...(lDifficulty ? { difficulty: lDifficulty } : {}) });
      }
      // Two problems whose first screen and facts are the same are one problem.
      // The facts alone miss a picture that differs only in geometry (a longer ribbon, a wider turn), so the rest
      // pixels decide: same facts and same pixels blocks; same facts, different pixels is an advisory, since the
      // tutor reads the scene and cannot tell the two apart (name what differs, never the count it gives away).
      const face = JSON.stringify([rest.text, rest.scene]);
      // An explain item talks about a screen another problem may already show.
      const seen = teach ? null : restSeen.get(face);
      if (teach) { /* not compared */ }
      else if (seen && Buffer.compare(seen.png, proof.restPng) === 0) issues.push(`its first screen is the same as problem ${seen.n}: the params change nothing the child sees`);
      else if (seen) advisories.push(`problem ${n}: its picture differs from problem ${seen.n} but its text and scene are the same, so the tutor cannot tell them apart; name in the scene what differs (never the count it gives away)`);
      else restSeen.set(face, { n, png: proof.restPng });
      // Advisory: the tutor reads the scene, so a verdict or an answer in it reaches the child through the tutor.
      const verdictKeys = Object.keys(rest.scene && typeof rest.scene === 'object' ? rest.scene : {}).filter(k => /goal|met$|correct|solved|answer|success/i.test(k));
      if (verdictKeys.length) advisories.push(`problem ${n}: the scene reports ${verdictKeys.join(', ')}; the scene must hold what is on screen, never the verdict`);
      const record = (kind, run, steps) => playLog.push({ version: n, steps, restGoal: run.rest.goal, afterGoal: run.after.goal, errors: run.after.errors, stepErrors: run.stepErrors, kept: `problem ${n} ${kind}` });
      record('proof', proof, p.proof ?? []); record('miss', miss, p.miss ?? []);
      problems.push({ params: p.params ?? {}, ask: p.ask ?? spec.ask, goal: p.goal ?? spec.goal, proof: p.proof ?? [], miss: p.miss ?? [], scene: rest.scene, proofScene: proof.after.scene, missScene: miss.after.scene, ...(p.missId ? { missId: p.missId } : {}), ...(spoken ? { spoken } : {}),
        ...(p.demand ? { demand: p.demand } : {}), ...(difficulty ? { difficulty } : {}), ...(levers.length ? { levers } : {}), ...(teach ? { teach } : {}) });
      console.log(`problem ${n} ${JSON.stringify(p.params ?? {})}: ${issues.length ? 'FAIL' : 'pass'}${difficulty ? ` [${difficulty.band} ${difficulty.score}]` : ''}${levers.length ? ` [levers: ${levers.map(l => l.kind).join(', ')}]` : ''}${teach ? ` (explained to ${teach.character})` : spoken ? ` (said or shown: ${JSON.stringify(spoken.answer)}; the tutor accepts: ${spokenKeyText(canvasSpokenKey(spoken))}; ${heardBy(spoken)})` : ' (shown only)'}${issues.map(s => `\n   - ${s}`).join('')}`);
      blocking.push(...issues.map(s => `problem ${n}: ${s}`));
    }
  } finally {
    await stage.close();
  }
  // A spec that states a rule is a DI canvas: it also meets the range and misrule checks (canvasSpoken.ts).
  // The workspace runs at most 6 challenges (validateAgentCanvasData), so a 7th problem can never reach a child.
  // A DI spec's polish is where its design is read: which half carries the rule, where each misrule's number comes from.
  if (typeof spec.rule === 'string' && spec.rule.trim() && !(Array.isArray(spec.polish) && spec.polish.some(s => typeof s === 'string' && s.trim()))) blocking.push('spec: a spec with a rule needs polish lines (which half carries the rule, the misrules and where their numbers come from, what the picture leaves out)');
  // A misconception canvas (`serves.targets`) is built for named misconceptions: a problem's `missId` says its recorded
  // wrong attempt is the move that idea produces, and the last problem is the recheck, so it carries one too.
  const targets = spec.serves?.targets, missIds = problems.map(p => p.missId).filter(Boolean);
  if (targets !== undefined || missIds.length) {
    const { MISCONCEPTIONS } = await runner.import('/src/components/lumina/service/misconceptions/registry.ts');
    if (!Array.isArray(targets) || !targets.length || targets.length > 2) blocking.push('targets: serves.targets is 1 or 2 misconception ids');
    else {
      for (const t of targets) {
        if (!MISCONCEPTIONS.has(t)) blocking.push(`targets: "${t}" is not in the misconception registry`);
        else if (missIds.filter(m => m === t).length < 2) blocking.push(`targets: "${t}" needs at least 2 problems whose missId is it (one to find it, one to recheck)`);
      }
      for (const m of missIds) if (!targets.includes(m)) blocking.push(`targets: a problem's missId "${m}" is not in serves.targets`);
      if (problems.filter(p => !p.teach).length > 5) blocking.push('targets: at most 5 built problems; a lesson shows 5 (MAX_PROBLEMS), so a sixth would cut the recheck');
      if (!problems[problems.length - 1]?.missId) blocking.push('targets: the last problem is the recheck, so it needs a missId');
      const scenes = problems.filter(p => p.missId).map(p => JSON.stringify(p.missScene ?? null));
      if (scenes.some(sc => sc === 'null' || sc === '{}')) blocking.push('targets: a problem with a missId has no scene after its wrong attempt, so code cannot recognise that attempt');
    }
  }
  // A lesson runs at most 6 challenges (validateAgentCanvasData). A canvas with easy, normal and stretch runs (USER
  // 2026-12-16, the number ladder) may hold up to 8 when every problem carries a computed difficulty, easiest first:
  // a lesson then shows one run of them (`pickSet`, `pickProblems` in canvasLesson.ts), never all.
  const scored = problems.every(p => p.difficulty && !p.teach) && problems.every((p, i) => !i || p.difficulty.score >= problems[i - 1].difficulty.score);
  if (problems.length > 8 || (problems.length > 6 && !scored)) blocking.push(`spec: ${problems.length} problems; a canvas lesson holds at most 6 (validateAgentCanvasData), or 8 when every problem states a demand and they run easiest first`);
  // A spec that states practice (Bloom's Apply) also meets the part of the Apply bar code can check.
  blocking.push(...practiceIssues(spec.practice, problems).map(s => `practice: ${s}`));
  const practice = readPractice(spec.practice);
  if (typeof spec.rule === 'string' && spec.rule.trim()) blocking.push(...ruleIssues(problems.map(p => p.spoken ?? null)).map(s => `rule: ${s}`));
  for (const a of advisories) console.log(`advisory: ${a}`);
  if (blocking.length) {
    failed = true;
    console.log(`\nBLOCKED (${blocking.length}):${blocking.map(s => `\n - ${s}`).join('')}\nscreenshots: ${plays}`);
  } else {
    const first = problems[0];
    const out = resolve(root, 'qa/canvas', `${id}.json`);
    writeFileSync(out, JSON.stringify({
      request: spec.request ?? {}, title: spec.title, ask: first.ask, goal: first.goal, html: displayDocument(compiled.js, first.params), source,
      params: first.params, proof: first.proof, miss: first.miss, scene: first.scene, proofScene: first.proofScene, missScene: first.missScene, ...(first.spoken ? { spoken: first.spoken } : {}), problems,
      agentDebug: { spec: `qa/canvas/specs/${id}`, from: spec.from, advisories, plays: playLog.length, versions: problems.length, playLog },
    }, null, 2));
    console.log(`\nPASS: ${problems.length} problem(s), each played both ways. Wrote ${out}; open it in the dev panel "Canvas (agent)" saved list.\nscreenshots: ${plays}`);
    // Every passing spec with `serves` enters a lesson tier. Without --promote it is a PILOT canvas: offered only to the
    // pilot student, who plays it in a real lesson and votes (thumbs up promotes it through this script; thumbs down
    // holds it with a reason, `qa/canvas/votes.jsonl`). With --promote it enters the library every lesson can use.
    const serves = spec.serves ?? {};
    const servesGaps = servesIssues(serves);
    if (servesGaps.length) {
      // A spec that has `serves` may already be in a tier, so a missing tag fails the run and does not leave a stale entry.
      if (process.argv.includes('--promote') || spec.serves) failed = true;
      console.log(`NOT IN A LESSON TIER (${spec.serves ? `serves needs ${servesGaps.join(', ')}` : 'no serves'}): spec.json needs ${SERVES_SHAPE}`);
    } else {
      const lib = libDir, pilot = pilotDir;
      mkdirSync(pilot, { recursive: true });
      const promote = process.argv.includes('--promote');
      const entry = `${JSON.stringify({ id, title: spec.title, serves, ...(practice ? { practice } : {}), request: spec.request ?? {}, source, problems }, null, 1)}\n`;
      if (process.argv.includes('--verify')) {
        // The gate's mode (scripts/canvas-ci.mjs): write no tier file. The entry a lesson is served must already be
        // what this spec builds, so a spec changed without re-running the check cannot serve an old program.
        const at = [resolve(lib, `${id}.json`), resolve(pilot, `${id}.json`)].find(p => existsSync(p));
        const same = !!at && readFileSync(at, 'utf8').split(String.fromCharCode(13)).join('') === entry;
        if (!same) failed = true;
        console.log(same ? `TIER ENTRY CURRENT: ${id}` : `${at ? 'STALE TIER ENTRY' : 'NO TIER ENTRY'}: ${id}. Run: node scripts/canvas-check.mjs --spec=${id}  then commit the library files it writes.`);
      } else if (promote) {
        writeFileSync(resolve(lib, `${id}.json`), entry);
        if (existsSync(resolve(pilot, `${id}.json`))) rmSync(resolve(pilot, `${id}.json`));
      } else if (existsSync(resolve(lib, `${id}.json`))) {
        writeFileSync(resolve(lib, `${id}.json`), entry); // already promoted: refresh it in place
      } else {
        writeFileSync(resolve(pilot, `${id}.json`), entry);
      }
      const n = process.argv.includes('--verify') ? 0 : writeIndex(lib, 'CANVAS_LIBRARY', LIB_WHAT);
      const m = process.argv.includes('--verify') ? 0 : writeIndex(pilot, 'CANVAS_PILOT', PILOT_WHAT, PILOT_IMPORT);
      if (!process.argv.includes('--verify')) console.log(promote ||existsSync(resolve(lib, `${id}.json`)) ? `PROMOTED: ${id} is in the lesson library (${n} canvas(es); ${m} in the pilot).` : `PILOT: ${id} is in the pilot tier (${m} canvas(es)); a thumbs up in a lesson promotes it.`);
    }
  }
} finally {
  await server.close();
}
if (failed) process.exitCode = 1;
