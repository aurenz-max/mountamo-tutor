import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { UNIVERSAL_CATALOG } from './catalog';
import { catalogForGradeLevel } from './generate-manifest';
import { isPreschoolLesson } from '../core/agent-canvas/canvasCandidates';

const ids = (c: ReadonlyArray<{ id: string }>) => new Set(c.map(x => x.id));

describe('catalogForGradeLevel', () => {
  it('drops the 3D construction diorama from toddler and preschool lessons', () => {
    for (const band of ['toddler', 'preschool', ' Preschool ']) {
      const shown = ids(catalogForGradeLevel(UNIVERSAL_CATALOG, band));
      expect(shown.has('construction-site-diorama')).toBe(false);
      expect(shown.has('skid-steer-yard')).toBe(false);
      expect(UNIVERSAL_CATALOG.filter(c => !c.scene3d).every(c => shown.has(c.id))).toBe(true);
    }
  });

  it('drops them when every objective is pre-K, whatever the band says', () => {
    expect(isPreschoolLesson('kindergarten', [{ grade: 'PK' }, { grade: 'PK' }])).toBe(true);
    expect(isPreschoolLesson('kindergarten', [{ grade: 'PK' }, { grade: 'K' }])).toBe(false);
    expect(isPreschoolLesson('elementary', [])).toBe(false);
  });

  it('keeps the full catalog from kindergarten up', () => {
    for (const band of ['kindergarten', 'elementary', 'middle-school', undefined]) {
      expect(catalogForGradeLevel(UNIVERSAL_CATALOG, band)).toHaveLength(UNIVERSAL_CATALOG.length);
    }
  });

  it('flags every catalog primitive whose component renders a three.js scene', () => {
    // A scene file imports three or @react-three; the primitive that mounts it is the catalog entry to flag.
    const root = resolve(__dirname, '../../primitives/visual-primitives');
    const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.tsx') && !f.includes('.test.'));
    const read = (f: string) => readFileSync(resolve(root, f), 'utf8');
    const scenes = files.filter(f => /from ['"](three|@react-three\/[^'"]+)['"]/.test(read(f))).map(f => f.replace(/^.*[\\/]/, '').replace('.tsx', ''));
    const mounts = new Set<string>();
    for (let frontier = scenes; frontier.length; ) {
      const next: string[] = [];
      for (const f of files) {
        const name = f.replace(/^.*[\\/]/, '').replace('.tsx', '');
        if (!mounts.has(name) && !scenes.includes(name) && frontier.some(s => new RegExp(`from ['"]\\./${s}['"]`).test(read(f)))) { mounts.add(name); next.push(name); }
      }
      frontier = next;
    }
    const registry = readFileSync(resolve(__dirname, '../../config/primitiveRegistry.tsx'), 'utf8');
    const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    const flagged = new Set<string>(UNIVERSAL_CATALOG.filter(c => c.scene3d).map(c => c.id));
    const missing = Array.from(mounts)
      .filter(m => new RegExp(`component: ${m},`).test(registry))
      .map(kebab)
      .filter(id => UNIVERSAL_CATALOG.some(c => (c.id as string) === id) && !flagged.has(id));
    expect(missing).toEqual([]);
    expect(flagged.size).toBeGreaterThanOrEqual(11);
  });
});
