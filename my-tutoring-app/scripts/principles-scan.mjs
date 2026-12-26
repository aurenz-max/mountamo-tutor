#!/usr/bin/env node
// Counts the places that still break one of Chris's principles (PRINCIPLES.md), so every sweep
// measures the same thing. Free: reads source files only.
//
//   node scripts/principles-scan.mjs            counts per principle
//   node scripts/principles-scan.mjs --list=2   the files for principle 2 (or 3, 6, 7, 8)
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

const rules = {
  2: {
    what: 'native primitives with a Check or Submit button (left: open builds, typed or drawn work, wrong builds)',
    files: primitives,
    test: /action="check"|Check Answers?\b|Submit Answers?\b|Verify Answer|>\s*(Check|Submit)\s*</,
  },
  3: {
    what: 'controls disabled while the tutor talks or a judge is pending',
    files: [...primitives, ...canvases],
    test: /disabled[=:]\s*\{?[^}\n]*\b(isSpeaking|speaking|tutorSpeaking|isTalking|isAudioPlaying|tutorAudible|isJudging|judging|isPending|awaitingJudge)\b/,
  },
  6: {
    what: 'speech judged on the page (mic level or audio analysis)',
    files: [...primitives, ...canvases],
    test: /getUserMedia|AnalyserNode|createAnalyser|getByteFrequencyData|getFloatTimeDomainData|useVoice\(/,
  },
  7: {
    what: 'native primitive files with an emoji picture of a thing the library draws (badge icons left out), shown with no drawing step (neither the file nor any file that imports it uses LuminaDrawn, LuminaPicture or drawnSet)',
    hits: () => {
      const rows = JSON.parse(readFileSync(join(lumina, 'things', 'things-night.json'), 'utf8'));
      // Badges and hints (a light bulb by "Hint", a magnifier by "Explore") are the kit's icons' work, not pictures of things.
      const CHROME = new Set([...'💡🔍🎯🧩👀✏📐📏✂🔒🏆⚡🎨📍🔨🧠📖📚🎬✨🎉👆👂🖐👍👎📌🗣🔦🔧⚙🧰💰🏷🚩🔔⭐🌟'].map((e) => e.replace(/\uFE0F/g, '')));
      const drawable = new Set(Object.values(rows).flatMap((t) => (t.group ? [] : t.emoji)).filter((e) => !CHROME.has(e)));
      const all = walk(join(lumina, 'primitives'), (n) => /\.tsx?$/.test(n) && !/\.test\.tsx?$|Tester\.tsx$/.test(n));
      const text = new Map(all.map((f) => [f, readFileSync(f, 'utf8')]));
      const base = (f) => f.replace(/\.tsx?$/, '').split(/[\\/]/).pop();
      const importers = (f) => all.filter((g) => g !== f && new RegExp(`from ['"][^'"]*/${base(f)}['"]`).test(text.get(g)));
      const drawn = (f, seen = new Set()) => !seen.has(f) && (seen.add(f), /LuminaDrawn|LuminaPicture|usePictureSet|drawnSet\(|drawnThing\(/.test(text.get(f)) || importers(f).some((g) => drawn(g, seen)));
      const PICTURE = /\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})*(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})*)*/gu;
      return all.filter((f) => (text.get(f).match(PICTURE) ?? []).some((e) => drawable.has(e.replace(/\uFE0F/g, ''))) && !drawn(f));
    },
  },
  8: {
    what: 'native primitives that ask the image model with no library step (each has its reason in things/pictures.guard.test.ts)',
    hits: () => primitives.filter((f) => {
      const t = readFileSync(f, 'utf8');
      return /\bdrawPicture\(/.test(t) && !/drawnThingNamed|drawnThingsNamed|LuminaSubjectPicture|useSubjectDrawing|useNamedDrawings|findPicture|usePictureSet|viewedThing|LuminaThreeViews|LuminaFilm|things\/film/.test(t);
    }),
  },
};

const listArg = process.argv.find((a) => a.startsWith('--list='));
const only = listArg ? Number(listArg.slice(7)) : null;

for (const [id, rule] of Object.entries(rules)) {
  if (only && Number(id) !== only) continue;
  const hits = rule.hits ? rule.hits() : rule.files.filter((f) => rule.test.test(readFileSync(f, 'utf8')));
  console.log(`principle ${id}: ${hits.length} ${rule.what}`);
  if (only) for (const f of hits) console.log(`  ${relative(app, f)}`);
}
if (!only) console.log('List one: --list=<principle>. Rules and sweeps: PRINCIPLES.md');
