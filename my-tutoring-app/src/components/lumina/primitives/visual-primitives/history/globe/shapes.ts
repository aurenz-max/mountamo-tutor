/**
 * The true outlines of every place in `atlas.ts`, decoded from one TopoJSON file so a border two places share is one
 * line. Loaded on demand (about 400 KB) by the globe; nothing else needs it.
 */
import type { Feature, MultiLineString, MultiPolygon } from 'geojson';
import type { PlaceKind } from './atlas';

interface TopoGeometry { type: 'Polygon' | 'MultiPolygon' | null; id: string; arcs?: number[][] | number[][][] }
interface Topo {
  arcs: [number, number][][];
  transform: { scale: [number, number]; translate: [number, number] };
  objects: Record<'continents' | 'countries' | 'states', { geometries: TopoGeometry[] }>;
}

export type PlaceShape = Feature<MultiPolygon, { id: string; kind: PlaceKind }>;
export interface GlobeShapes {
  shape: Map<string, PlaceShape>;
  /** Every outline of these places, each shared border once. */
  borders: (ids: readonly string[]) => MultiLineString;
}

export function decodeShapes(topo: Topo): GlobeShapes {
  const { scale: [kx, ky], translate: [tx, ty] } = topo.transform;
  const lines = topo.arcs.map(arc => { let x = 0, y = 0; return arc.map(([dx, dy]) => { x += dx; y += dy; return [x * kx + tx, y * ky + ty]; }); });
  const line = (i: number) => (i < 0 ? lines[~i].slice().reverse() : lines[i]);
  const ring = (arcs: number[]) => arcs.flatMap((a, i) => (i ? line(a).slice(1) : line(a)));
  const shape = new Map<string, PlaceShape>();
  const arcsOf = new Map<string, number[]>();
  for (const [key, kind] of [['continents', 'continent'], ['countries', 'country'], ['states', 'state']] as const)
    for (const g of topo.objects[key].geometries) {
      if (!g.type || !g.arcs) continue;
      const polys = (g.type === 'Polygon' ? [g.arcs] : g.arcs) as number[][][];
      shape.set(g.id, { type: 'Feature', properties: { id: g.id, kind }, geometry: { type: 'MultiPolygon', coordinates: polys.map(p => p.map(ring)) } });
      arcsOf.set(g.id, polys.flat(2));
    }
  return { shape, borders: ids => ({ type: 'MultiLineString',
    coordinates: Array.from(new Set(ids.flatMap(id => (arcsOf.get(id) ?? []).map(a => (a < 0 ? ~a : a))))).map(i => lines[i]) }) };
}

let loaded: Promise<GlobeShapes> | null = null;
export const loadShapes = (): Promise<GlobeShapes> =>
  (loaded ??= import('./shapes.json').then(m => decodeShapes((m.default ?? m) as unknown as Topo))
    .catch(err => { loaded = null; throw err; }));
