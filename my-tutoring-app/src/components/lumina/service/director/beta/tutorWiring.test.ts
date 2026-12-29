/**
 * Every activity the beta tutor can put on the board must be heard by the lesson: it is introduced, a right answer is
 * praised, and its end is reported, or the child is left in silence (Chris's comparison panel, 2026-12-28: no boss, its
 * notes dropped, its last question never shown).
 *
 * An activity with a boss gets all of it from the shared runtime (`activityContract.ts`, `useTeachingWorkspace`). The rest
 * are read here from their source. The lists are exact: a new activity that is not wired fails, and so does a list entry
 * that has since been wired.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LIVE_ADAPTERS } from '../../../components/live-activity/activityContract';
import { REPORTS_NOTHING, SILENT_ON_A_RIGHT_ANSWER, onBoss, pieceMenu } from './pieces';
import { noteVerdict } from '../praise';

const LUMINA = join(__dirname, '../../..');
const registry = readFileSync(join(LUMINA, 'config/primitiveRegistry.tsx'), 'utf8');
const paths = new Map<string, string>();
for (const m of Array.from(registry.matchAll(/import\s+(?:\{([^}]+)\}|(\w+))\s+from\s+'([^']+)'/g)))
  (m[1] ?? m[2]).split(',').forEach(n => paths.set(n.split(' as ').pop()!.trim(), m[3]));

/** The source of the component the registry draws an activity with. */
function source(id: string): string {
  const component = registry.match(new RegExp(`'${id}':\\s*\\{[\\s\\S]*?component:\\s*(\\w+)`))?.[1];
  const path = component && paths.get(component);
  const file = path && ['.tsx', '.ts', '/index.tsx'].map(e => join(LUMINA, 'config', normalize(path)) + e).find(existsSync);
  if (!file) throw new Error(`No component file found for ${id}`);
  const own = readFileSync(file, 'utf8');
  // The parts it is made of, one step down: a shared act plays the "correct" sound for the card that shows it.
  const parts = Array.from(own.matchAll(/from '(\.{1,2}\/[^']+)'/g)).map(m => join(dirname(file), m[1]))
    .filter(p => /primitives/.test(p)).map(p => ['.tsx', '.ts', '/index.tsx', '/index.ts'].map(e => p + e).find(existsSync)).filter((p): p is string => !!p);
  return [own, ...parts.map(p => readFileSync(p, 'utf8'))].join('\n');
}

/** On the menu with no boss. Shorten this list by giving one a boss (`/add-live-tutor-tools`); never add to it. */
const NO_BOSS = [
  'airfoil-lab', 'annotated-example', 'bio-compare-contrast', 'bio-process-animator', 'blueprint-canvas', 'bridge-builder',
  'character-web', 'dna-explorer', 'dot-plot', 'dump-truck-loader',
  'energy-cycle-engine', 'engine-explorer', 'evolution-timeline', 'excavator-arm-simulator', 'flashcard-deck', 'foundation-builder',
  'foundation-explorer', 'hydraulics-lab', 'inheritance-lab', 'lever-lab', 'machine-profile', 'media-player',
  'microscope-viewer', 'molecule-viewer', 'moon-phases-lab', 'organism-card', 'paper-airplane-designer', 'passage-studio',
  'propulsion-timeline', 'protein-folder', 'pulley-system-builder', 'safety-lab', 'scale-comparator', 'scale-spectrum',
  'shape-strength-tester', 'species-profile', 'story-talk', 'tape-diagram', 'vehicle-design-studio', 'wheel-axle-explorer',
];


const offered = Array.from(new Set(pieceMenu('').map(o => o.componentId)));
const noBoss = offered.filter(id => !(id in LIVE_ADAPTERS)).sort();

describe('every activity the beta tutor offers is wired to the lesson', () => {
  it('has a boss, or is on the shrinking list of those that do not', () => {
    expect(noBoss).toEqual([...NO_BOSS].sort());
    // What the lesson reads from the catalog to put these last for a pre-reader is the same list.
    expect(offered.filter(id => !onBoss(id)).sort()).toEqual(noBoss);
  });

  it('reports a result, or the lesson knows to end it itself', () => {
    const silent = noBoss.filter(id => !/usePrimitiveEvaluation/.test(source(id)));
    expect(silent).toEqual(Array.from(REPORTS_NOTHING).sort());
  });

  it('says when an answer is right, or is on the shrinking list of those that do not', () => {
    const quiet = noBoss.filter(id => {
      const src = source(id);
      const tags = Array.from(src.matchAll(/\[[A-Z][A-Z0-9_]{3,}\]/g)).map(m => m[0]);
      return !/play(Correct|Streak|Perfect)\(|ANSWER_\$\{|CHALLENGE_RESULT\]|_ANSWERED\]/.test(src) && !(src.includes('sendText') && tags.some(t => noteVerdict(t) === true));
    });
    expect(quiet).toEqual(Array.from(SILENT_ON_A_RIGHT_ANSWER).sort());
  });
});
