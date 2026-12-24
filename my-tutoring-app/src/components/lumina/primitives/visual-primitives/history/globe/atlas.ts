/**
 * The places world-globe knows: seven continents, every country, and the states or provinces of the United States,
 * Canada, Australia and Brazil. Names, centres, true areas and which places touch come from Natural Earth through
 * `scripts/globe/build-atlas.mjs`, so every key and check is worked out from the map and never by a model.
 * Pure: no React, no DOM, no outlines (those are `shapes.ts`, loaded only when a globe opens).
 */
import atlasJson from './atlas.json';

export type PlaceKind = 'continent' | 'country' | 'state';

export interface Place {
  /** A continent slug, a country's three-letter code, or a state slug. */
  id: string;
  name: string;
  kind: PlaceKind;
  /** A country's continent, a state's country. */
  parent?: string;
  /** [longitude, latitude] of the point the name sits on. */
  c: [number, number];
  /** True area in square kilometres, measured on the sphere. */
  km2: number;
  /** Degrees from `c` to the far edge of the main part. */
  r: number;
  /** 1: many children have heard of it. 2: an elementary atlas page. 3: the rest. */
  tier: 1 | 2 | 3;
  /** 1 when a child may be asked for it. Absent: drawn and named only (a territory, or a disputed status). */
  ask?: 1;
  /** Places of the same kind that share a land border. */
  near?: string[];
  /** 1 when "which ones touch it" has one clean answer. */
  nb?: 1;
  /** 1 when it lies on two continents. */
  two?: 1;
  /** Its capital city, when it has one. */
  cap?: string;
  iso2?: string;
  /** Which part of its parent's land it is in ("south-west"); '' near the middle. */
  part?: string;
}

export const PLACES = atlasJson as unknown as readonly Place[];
const BY_ID = new Map(PLACES.map(p => [p.id, p]));

export const placeOf = (id: string | null | undefined): Place | null => (id ? BY_ID.get(id) ?? null : null);
export const nameOf = (id: string): string => BY_ID.get(id)?.name ?? id;

/** Names that take "the" inside a sentence. */
const THE = /^(United|Netherlands|Philippines|DR Congo|Republic|Central African|Dominican Republic|Marshall|Solomon|Maldives|Seychelles|Northwest|Northern Territory|Yukon)/;
export const inWords = (id: string): string => { const n = nameOf(id); return THE.test(n) ? `the ${n}` : n.replace(/^The /, 'the '); };
export const startWords = (id: string): string => inWords(id).replace(/^the /, 'The ');

/** What one place of this kind is called, in the words of its country. */
export function kindWord(p: Pick<Place, 'kind' | 'parent'>, plural = false): string {
  const one = p.kind === 'state' && p.parent === 'CAN' ? 'province or territory' : p.kind === 'state' && p.parent === 'AUS' ? 'state or territory' : p.kind;
  if (!plural) return one;
  return { 'province or territory': 'provinces and territories', 'state or territory': 'states and territories', country: 'countries',
    continent: 'continents', state: 'states' }[one] ?? `${one}s`;
}

/** The set of places one lesson works on. */
export interface GlobeScope {
  kind: PlaceKind;
  /** Countries: a continent, or null for the whole world. States: their country. Continents: null. */
  parent: string | null;
}
export const STATE_COUNTRIES = ['USA', 'CAN', 'AUS', 'BRA'] as const;
export const WORLD: GlobeScope = { kind: 'continent', parent: null };

/** Every place drawn as one of the scope's own, asked or not. */
export const placesIn = (s: GlobeScope): Place[] => PLACES.filter(p => p.kind === s.kind && (!s.parent || p.parent === s.parent));
export const askable = (s: GlobeScope): Place[] => placesIn(s).filter(p => p.ask);

export function validScope(s: Partial<GlobeScope> | null | undefined): GlobeScope | null {
  if (!s) return null;
  if (s.kind === 'continent') return WORLD;
  if (s.kind === 'country') return { kind: 'country', parent: s.parent && placeOf(s.parent)?.kind === 'continent' && s.parent !== 'antarctica' ? s.parent : null };
  if (s.kind === 'state') return { kind: 'state', parent: (STATE_COUNTRIES as readonly string[]).includes(s.parent ?? '') ? s.parent! : 'USA' };
  return null;
}

/** "the countries of Africa", "the states of the United States", "the continents". */
export function scopeWords(s: GlobeScope): string {
  const what = `the ${kindWord({ kind: s.kind, parent: s.parent ?? undefined }, true)}`;
  return s.parent ? `${what} of ${s.parent === 'oceania' ? 'Australia and Oceania' : inWords(s.parent)}` : s.kind === 'country' ? `${what} of the world` : what;
}

// ── Geometry on the sphere ─────────────────────────────────────────────────────────────────────────
const RAD = Math.PI / 180;
/** Degrees between two points along the ground. */
export function degreesApart(a: readonly [number, number], b: readonly [number, number]): number {
  const h = Math.sin((b[1] - a[1]) * RAD / 2) ** 2
    + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin((b[0] - a[0]) * RAD / 2) ** 2;
  return 2 * Math.asin(Math.min(1, Math.sqrt(h))) / RAD;
}
/** How many times its true area a place covers on a flat Mercator wall map, taken at its centre. */
export const wallMapArea = (p: Place): number => p.km2 / Math.cos(Math.min(82, Math.abs(p.c[1])) * RAD) ** 2;

const listWords = (ids: readonly string[]): string => {
  const w = ids.map(inWords);
  return w.length < 2 ? w.join('') : `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}`;
};
export { listWords };

const CONTINENT_WHERE: Record<string, string> = {
  north_america: 'It is north of the equator, between the Pacific Ocean and the Atlantic Ocean.',
  south_america: 'Most of it is south of the equator, between the Pacific Ocean and the Atlantic Ocean.',
  europe: 'It is north of the equator, on the east side of the Atlantic Ocean.',
  africa: 'The equator runs through its middle, and the Atlantic Ocean is on its west side.',
  asia: 'Most of it is north of the equator, with the Pacific Ocean on its east side.',
  oceania: 'It is south of the equator, between the Indian Ocean and the Pacific Ocean.',
  antarctica: 'It is at the very bottom of the globe, around the South Pole.',
};

/** True things about where a place is, written by code, in an order that narrows. None names the place. */
export function whereFacts(p: Place): string[] {
  if (p.kind === 'continent') return [CONTINENT_WHERE[p.id]].filter(Boolean);
  const out: string[] = [];
  if (p.parent) out.push(p.part ? `It is in the ${p.part} part of ${p.parent === 'oceania' ? 'Oceania' : inWords(p.parent)}.`
    : `It is near the middle of ${p.parent === 'oceania' ? 'Oceania' : inWords(p.parent)}.`);
  const near = (p.near ?? []).filter(id => placeOf(id)?.ask);
  if (near.length) out.push(`It touches ${listWords([...near].sort((a, b) => placeOf(a)!.tier - placeOf(b)!.tier).slice(0, 2))}.`);
  else if (p.nb == null && !(p.near ?? []).length) out.push(`It has no land border with another ${kindWord(p)}.`);
  const mates = askable({ kind: p.kind, parent: p.parent ?? null }).sort((a, b) => b.km2 - a.km2);
  const rank = mates.findIndex(m => m.id === p.id);
  const whole = p.parent === 'oceania' ? 'Oceania' : p.parent ? inWords(p.parent) : 'the world';
  if (rank === 0 && !p.two) out.push(`It is the biggest ${kindWord(p)} in ${whole}.`);
  if (p.cap && !p.cap.includes(p.name)) out.push(`Its capital city is ${p.cap}.`);
  return out;
}
