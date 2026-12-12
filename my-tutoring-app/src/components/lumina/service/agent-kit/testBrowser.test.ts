/** Every browser this repo launches uses the shared flags, and the flags keep what Playwright itself switches off. */
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NO_USB_SCAN, TEST_BROWSER_ARGS } from './testBrowser.mjs';

const app = resolve(__dirname, '../../../../..');

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.name === 'node_modules' ? [] : e.isDirectory() ? files(join(dir, e.name)) : /\.(mjs|cjs|js|ts|tsx)$/.test(e.name) ? [join(dir, e.name)] : []);
}

describe('test browser flags', () => {
  it('switch off the USB scan and everything Playwright switches off', () => {
    const ours = NO_USB_SCAN.slice('--disable-features='.length).split(',');
    const source = readFileSync(join(app, 'node_modules/playwright-core/lib/server/chromium/chromiumSwitches.js'), 'utf8');
    const list = /const disabledFeatures = \[([\s\S]*?)\n\];/.exec(source)?.[1].replace(/\/\/.*$/gm, '') ?? '';
    const theirs = Array.from(list.matchAll(/"(\w+)"/g), m => m[1]);
    expect(theirs.length).toBeGreaterThan(5);
    expect(ours).toEqual(expect.arrayContaining(theirs));
    expect(ours).toContain('WebUsbDeviceDetection');
    expect(TEST_BROWSER_ARGS).toContain(NO_USB_SCAN);
  });

  it('are used by every chromium.launch in scripts, src and skills', () => {
    const bad = [join(app, 'scripts'), join(app, 'src'), resolve(app, '../.claude/skills')].flatMap(files)
      .filter(f => !f.endsWith('testBrowser.test.ts'))
      .filter(f => {
        const calls = readFileSync(f, 'utf8').split(/chromium\.launch(?:PersistentContext)?\(/).slice(1);
        return calls.some(c => !/NO_USB_SCAN|TEST_BROWSER_ARGS/.test(c.slice(0, 600)));
      });
    expect(bad).toEqual([]);
  });
});
