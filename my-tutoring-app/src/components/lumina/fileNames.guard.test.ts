import { readdirSync, statSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

/**
 * Windows and macOS treat SizeItUp.tsx and sizeItUp.ts as one import path, so `import SizeItUp from './SizeItUp'`
 * loads the helper and the component's default export goes missing (12-26: 14 type errors and broken profile pages on
 * Chris's PC, none on Linux CI). No two files in a folder may share a name apart from capital letters and extension.
 */
function clashes(dir: string, out: string[] = []): string[] {
  const seen = new Map<string, string>();
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) { if (name !== 'node_modules') clashes(path, out); continue; }
    const key = name.replace(/\.(test\.)?[^.]+$/, (m) => (m.startsWith('.test') ? '.test' : '')).toLowerCase();
    const before = seen.get(key);
    if (before && before.replace(/\.[^.]+$/, '') !== name.replace(/\.[^.]+$/, '')) out.push(`${join(dir, before)} / ${name}`);
    else seen.set(key, name);
  }
  return out;
}

describe('file names', () => {
  it('no two files in a folder differ only by capital letters (one import path on Windows)', () => {
    expect(clashes(join(__dirname))).toEqual([]);
  });
});
