import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const dir = resolve(process.cwd(), 'public/live-animals');
const load = (file: string) => import(/* @vite-ignore */ `${dir}/${file}`);
const IDS = ['dog', 'cat', 'elephant'];
const finite = (v: unknown): boolean => (typeof v === 'number' ? Number.isFinite(v) : Array.isArray(v) ? v.every(finite) : true);
const view = { from: [-5, 2, 8], under: () => [-1, 0.9, 0.4], project: () => [0.4, 0.4], ray: () => [0, 0, -1], draw: () => {}, props: [], dots: [], touches: [], pupil: 1 };

describe.each(IDS)('living %s', (id) => {
  it('has a skin whose bones still match the model', async () => {
    const A = await load(`${id}.js`);
    const bytes = readFileSync(resolve(dir, `${id}.bin`));
    expect(bytes.length).toBeGreaterThan(100_000);
    expect(bytes.length).toBeLessThan(900_000);
    const rest = A.pose(A.REST);
    const head = JSON.parse(bytes.subarray(4, 4 + bytes.readUInt32LE(0)).toString('utf8'));
    const fix = `the model moved: run node scripts/live-animal-bake.mjs ${id}`;
    expect(head.bones, fix).toBe(rest.n);
    expect(Math.abs(head.rest - rest.bones().reduce((a: number, v: number, i: number) => a + v * (1 + (i % 7)), 0) * 1000), fix).toBeLessThan(5);
  });

  it('takes every treat, is stroked, and never loses its shape', async () => {
    const A = await load(`${id}.js`);
    const { Alive } = await load('alive.js');
    const pet = new Alive({ ...view }, A, { still: false, sound: () => {} });
    const said = new Set<string>();
    const run = (seconds: number) => {
      for (let i = 0; i < seconds * 30; i++) {
        pet.tick(1 / 30);
        said.add(pet.doing);
        for (const t of pet.rig.tubes) if (!finite(t.st)) throw new Error(`${t.name} broke while ${pet.doing}`);
      }
    };
    run(1);
    for (const treat of Object.keys(A.mind.treats)) {
      pet.offer(treat, 0.4, 0.4);
      pet.release(); // let go before it was ever drawn
      run(9);
    }
    pet.touch(0.5, 0.5, true, true);
    run(2);
    pet.leave();
    run(1);
    expect(said.size).toBeGreaterThan(1);
  });
});

it('ships every file the page asks for', () => {
  for (const f of ['live.js', 'player.js', 'alive.js', 'rig.js', 'body.js', 'sounds.js']) expect(existsSync(resolve(dir, f))).toBe(true);
});
