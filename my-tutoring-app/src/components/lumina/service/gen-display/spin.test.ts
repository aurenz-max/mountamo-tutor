/**
 * Things a child turns (`spinSource.ts`, the kit's Spin): every file in public/drawn-spins loads, draws clean paths from
 * every side, is painted in the right order, stays small, and is one the authors are told about.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { misplaced } from '../../../../../qa/drawings/kit/spin.mjs';
import { SDK_NAMES, SDK_REFERENCE } from './sdkSource';
import { SPIN_SOURCE } from './spinSource';

type Path = [fill: string, opacity: number, d: string, edge: number];
const Spin3D = new Function(`${SPIN_SOURCE}; return Spin3D;`)() as { read(json: unknown): { n: number; front: number }; frame(m: unknown, view: Record<string, unknown>): Path[]; seen(m: unknown, slot: string): { seen: number; x: number; y: number }; meant(m: unknown, x: number, y: number): string | null };
const dir = resolve(process.cwd(), 'public/drawn-spins'), ids = readdirSync(dir).map(f => f.replace('.json', '')), text = (id: string) => readFileSync(resolve(dir, `${id}.json`), 'utf8');

describe('things to spin', () => {
  it('tells the authors exactly which things there are', () => {
    expect(SDK_NAMES).toContain('Spin');
    expect(SPIN_SOURCE).not.toMatch(/`|\$\{/);
    const told = SDK_REFERENCE.match(/thing is one of ([^;]+);/)![1].split(', ').sort();
    expect(told).toEqual([...ids].sort());
  });

  it.each(ids)('%s: small, clean from every side, and painted in order', (id) => {
    const json = text(id), m = Spin3D.read(JSON.parse(json));
    expect(gzipSync(json).length / 1024).toBeLessThan(340);
    for (const pitch of [-26, 10, 76]) for (let yaw = 0; yaw < 360; yaw += 60) for (const tones of [5, 30]) {
      const paths = Spin3D.frame(m, { yaw, pitch, tones });
      expect(paths.length).toBeGreaterThan(40);
      expect(paths.length).toBeLessThan(5000);
      const bad = paths.find(([c, o, d]) => !/^#[0-9a-f]{6}$/.test(c) || !(o > 0 && o <= 1) || /[^MLZz0-9 .,-]/.test(d));
      expect(bad, `${id} yaw ${yaw} pitch ${pitch}`).toBeUndefined();
    }
    expect(misplaced(m, { looks: 24, spots: 300 }).share).toBeLessThan(0.012);
  }, 30_000);

  it('turns: another side is another picture, and a full turn is the same one', () => {
    const m = Spin3D.read(JSON.parse(text('robot'))), at = (yaw: number) => JSON.stringify(Spin3D.frame(m, { yaw, pitch: 12 }));
    expect(m.front).toBe(0);
    expect(at(180)).not.toBe(at(0));
    expect(at(360)).toBe(at(0));
  });

  it('hides what stands behind it: an animal on the far side cannot be seen or tapped until the digger is turned', () => {
    const m = Spin3D.read(JSON.parse(text('excavator'))), model = Spin3D.read(JSON.parse(text('frog')));
    const look = (yaw: number) => { Spin3D.frame(m, { yaw, pitch: 14, riders: [{ slot: 'far', model }] }); return Spin3D.seen(m, 'far'); };
    expect(look(0).seen).toBe(0);
    const turned = look(180);
    expect(turned.seen).toBeGreaterThan(0.5);
    expect(Spin3D.meant(m, turned.x, turned.y)).toBe('far');
  });
});
