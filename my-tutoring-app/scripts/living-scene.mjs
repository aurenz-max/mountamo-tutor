// Turns the drawings a living scene uses into one file of 3D meshes. No model call.
//   node scripts/living-scene.mjs farm              writes public/living-scenes/farm.meshes (about a minute)
//   node scripts/living-scene.mjs farm cow barn     makes only these again and keeps the rest
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';

const root = resolve(import.meta.dirname, '../qa/drawings'), load = (p) => import(pathToFileURL(resolve(root, p)).href);
if (!isMainThread) {
  const { creatureMesh, modelMesh } = await load('kit/mesh3d.mjs'), { creatures, things } = await load(`living/${workerData}/assets.mjs`);
  parentPort.on('message', async (id) => {
    const t = Date.now(), model = (n) => load(`specs/${n}/model.mjs`);
    const mesh = creatures[id] ? creatureMesh((await model(id)).creature, creatures[id]) : modelMesh(things[id][0] === 'drawing' ? (await model(id)).build(0) : things[id][0](), things[id][1]);
    parentPort.postMessage({ id, mesh, ms: Date.now() - t });
  });
} else {
  const [scene, ...only] = process.argv.slice(2), { creatures, things } = await load(`living/${scene}/assets.mjs`), { bundle } = await load('kit/mesh3d.mjs'), { readMeshes } = await import(pathToFileURL(resolve(import.meta.dirname, '../public/living-scenes/engine.js')).href);
  const dir = resolve(import.meta.dirname, '../public/living-scenes'), file = resolve(dir, `${scene}.meshes`), all = [...Object.keys(creatures), ...Object.keys(things)];
  const made = only.length && existsSync(file) ? readMeshes(Uint8Array.from(gunzipSync(readFileSync(file))).buffer) : {}, jobs = only.length ? [...only] : [...all];
  await Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism()) }, () => new Promise((done, fail) => {
    const w = new Worker(new URL(import.meta.url), { workerData: scene }), next = () => { const id = jobs.shift(); if (id) w.postMessage(id); else { w.terminate(); done(); } };
    w.on('error', fail); w.on('message', ({ id, mesh, ms }) => { made[id] = mesh; console.log(`${id.padEnd(10)} ${String(mesh.nv).padStart(6)} spots, triangles ${mesh.lods.map(l => l.length / 3).join(' / ')}, ${Math.round((mesh.poses.byteLength + mesh.base.byteLength) / 1024)} KB, ${(ms / 1000).toFixed(1)} s`); next(); }); next();
  })));
  const out = bundle(Object.fromEntries(all.filter(id => made[id]).map(id => [id, made[id]])));
  mkdirSync(dir, { recursive: true }); const zip = gzipSync(out, { level: 9 }); writeFileSync(file, zip);
  console.log(`${scene}.meshes: ${Math.round(zip.length / 1024)} KB (${Math.round(out.length / 1024)} KB unzipped)`);
}
