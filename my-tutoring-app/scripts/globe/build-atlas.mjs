/**
 * Builds world-globe's two data files from Natural Earth 1:50m (public domain, naturalearthdata.com):
 *
 *   primitives/visual-primitives/history/globe/atlas.json   every place: name, parent, centre, area, neighbours (small)
 *   primitives/visual-primitives/history/globe/shapes.json  the true outlines, as TopoJSON (loaded only when a globe opens)
 *
 * Run it only to change the data. It needs three packages the app does not ship, and four Natural Earth files:
 *
 *   mkdir /tmp/geo && cd /tmp/geo && npm i topojson-server topojson-client topojson-simplify d3-geo
 *   for f in admin_0_countries admin_1_states_provinces populated_places_simple; do
 *     curl -O https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_$f.geojson; done
 *   node <app>/scripts/globe/build-atlas.mjs /tmp/geo
 *
 * What it changes in the source, and why:
 *   - Crimea is drawn as part of Ukraine (UN General Assembly resolution 68/262); Natural Earth draws who holds it.
 *   - French Guiana is its own place, so France is the shape a child knows and Brazil does not "touch France".
 *   - Russia is split along the Urals for the continents only. Hawaii counts as Oceania for the continents only.
 *   - Somalia and Cyprus are drawn whole, and Western Sahara apart from Morocco.
 *   - A place whose status is disputed is drawn and named when tapped, but never asked for (`ask` is absent), and no
 *     "which countries touch it" item is built on a country that touches one.
 */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const src = resolve(process.argv[2] ?? '.');
const need = createRequire(join(src, 'package.json'));
const { topology } = need('topojson-server');
const topo = need('topojson-client');
const { presimplify, simplify, sphericalTriangleArea, quantile } = need('topojson-simplify');
const load = f => JSON.parse(readFileSync(join(src, `ne_50m_${f}.geojson`), 'utf8')).features;
const { geoArea, geoContains, geoDistance } = await import(pathToFileURL(need.resolve('d3-geo')).href);

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../../src/components/lumina/primitives/visual-primitives/history/globe');
const KM2 = 6371.0088 ** 2;
const DEG = 180 / Math.PI;
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_|_$/g, '');
const polys = g => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
const mid = ring => { const x = ring.map(p => p[0]), y = ring.map(p => p[1]);
  return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2]; };

// ── Names, tiers and exceptions ─────────────────────────────────────────────────────────────────────
const NAME = { USA: 'United States', RUS: 'Russia', LAO: 'Laos', BRN: 'Brunei', COD: 'DR Congo', COG: 'Republic of the Congo', CZE: 'Czechia', CIV: 'Ivory Coast',
  SWZ: 'Eswatini', TLS: 'East Timor', CPV: 'Cape Verde', MKD: 'North Macedonia', BIH: 'Bosnia and Herzegovina',
  VAT: 'Vatican City', GMB: 'The Gambia', BHS: 'The Bahamas', STP: 'Sao Tome and Principe', FSM: 'Micronesia', PSX: 'Palestine',
  SAH: 'Western Sahara', TUR: 'Turkey', KOR: 'South Korea', PRK: 'North Korea' };
/** Where a place's own label point is not where a child would point at it. */
const CENTRE = { RUS: [96, 62] };
/** On two continents: never the end of a "which continent, then which country" flight. */
const TWO_CONTINENTS = new Set(['RUS', 'TUR', 'KAZ', 'EGY', 'AZE', 'GEO', 'IDN']);
/** Borders that are a point or a disputed line, so "which ones touch it" has no clean answer. */
const NO_NEAR = new Set(['ZMB', 'BWA', 'NAM', 'ZWE', 'arizona', 'new_mexico', 'colorado', 'utah', 'maryland', 'virginia', 'michigan', 'minnesota',
  'northwest_territories', 'nunavut', 'saskatchewan', 'manitoba']);
/** Never asked for: disputed or not a state. Dependencies are left out by their Natural Earth type. */
const NO_ASK = new Set(['TWN', 'SOL', 'CYN', 'KOS', 'SAH', 'PSX', 'KAS', 'HKG', 'MAC', 'GRL', 'ABW', 'CUW', 'SXM', 'JEY', 'GGY', 'IMN', 'ALD', 'GUF', 'ATA']);
/** 1: a child is likely to have heard of it. 2: a grade 2-4 atlas page. Everything else asked is 3. */
const COUNTRY_TIER = {
  1: 'USA CAN MEX BRA ARG PER CHL GBR FRA ITA ESP DEU RUS NOR ISL GRC EGY ZAF KEN MDG CHN IND JPN AUS NZL SAU IDN TUR',
  2: 'CUB JAM GTM CRI PAN COL VEN ECU BOL PRY URY PRT IRL NLD BEL CHE AUT POL UKR SWE FIN DNK ROU HUN CZE MAR DZA LBY SDN ETH '
    + 'NGA GHA TZA COD AGO ZWE NAM BWA MOZ MLI NER TCD SOM SEN CIV ZMB UGA CMR IRN IRQ PAK AFG MNG KAZ THA VNM PHL KOR PRK MYS NPL '
    + 'LKA BGD MMR ISR SYR YEM OMN ARE PNG FJI HTI DOM HND NIC GUY SUR BLR BGR TUN',
};
const STATE_TIER = {
  1: 'california texas florida alaska hawaii new_york washington colorado michigan ontario quebec british_columbia '
    + 'queensland western_australia tasmania amazonas',
  2: 'arizona nevada utah oregon idaho montana wyoming new_mexico oklahoma kansas nebraska minnesota wisconsin illinois ohio indiana '
    + 'pennsylvania virginia north_carolina south_carolina georgia alabama louisiana tennessee kentucky maine massachusetts '
    + 'new_jersey missouri iowa alberta manitoba saskatchewan yukon nunavut new_south_wales victoria south_australia '
    + 'northern_territory bahia sao_paulo para mato_grosso minas_gerais',
};
const tierOf = (table, id) => (table[1].split(' ').includes(id) ? 1 : table[2].split(' ').includes(id) ? 2 : 3);

const CONTINENTS = {
  north_america: ['North America', [-100, 46]], south_america: ['South America', [-60, -14]], europe: ['Europe', [18, 52]],
  africa: ['Africa', [20, 4]], asia: ['Asia', [92, 45]], oceania: ['Australia', [134, -25]], antarctica: ['Antarctica', [60, -82]],
};
const HOME = { SYC: 'africa', MUS: 'africa', MDV: 'asia', IOT: 'asia', SHN: 'africa', ATF: null, HMD: null, SGS: null, GUF: 'south_america' };
const STATE_COUNTRIES = ['USA', 'CAN', 'AUS', 'BRA'];

const US_CAPITAL = Object.fromEntries(('alabama:Montgomery alaska:Juneau arizona:Phoenix arkansas:Little Rock california:Sacramento '
  + 'colorado:Denver connecticut:Hartford delaware:Dover florida:Tallahassee georgia:Atlanta hawaii:Honolulu idaho:Boise '
  + 'illinois:Springfield indiana:Indianapolis iowa:Des Moines kansas:Topeka kentucky:Frankfort louisiana:Baton Rouge '
  + 'maine:Augusta maryland:Annapolis massachusetts:Boston michigan:Lansing minnesota:Saint Paul mississippi:Jackson '
  + 'missouri:Jefferson City montana:Helena nebraska:Lincoln nevada:Carson City new_hampshire:Concord new_jersey:Trenton '
  + 'new_mexico:Santa Fe new_york:Albany north_carolina:Raleigh north_dakota:Bismarck ohio:Columbus oklahoma:Oklahoma City '
  + 'oregon:Salem pennsylvania:Harrisburg rhode_island:Providence south_carolina:Columbia south_dakota:Pierre tennessee:Nashville '
  + 'texas:Austin utah:Salt Lake City vermont:Montpelier virginia:Richmond washington:Olympia west_virginia:Charleston '
  + 'wisconsin:Madison wyoming:Cheyenne').match(/[a-z_]+:[A-Z][A-Za-z ]*?(?= [a-z_]+:|$)/g).map(s => s.split(':')));

// ── Countries, as lists of polygons ─────────────────────────────────────────────────────────────────
const countries = new Map();
for (const f of load('admin_0_countries')) {
  const p = f.properties;
  countries.set(p.ADM0_A3, { id: p.ADM0_A3, name: NAME[p.ADM0_A3] ?? p.NAME_LONG, type: p.TYPE, cont: p.CONTINENT, polys: polys(f.geometry),
    c: CENTRE[p.ADM0_A3] ?? [round(p.LABEL_X), round(p.LABEL_Y)], iso2: p.ISO_A2_EH });
}
const inBox = (poly, [w, e, s, n]) => { const [x, y] = mid(poly[0]); return x > w && x < e && y > s && y < n; };
const take = (id, box) => { const c = countries.get(id); const out = c.polys.filter(p => inBox(p, box));
  c.polys = c.polys.filter(p => !inBox(p, box)); if (!out.length) throw new Error(`${id}: nothing in ${box}`); return out; };
countries.get('UKR').polys.push(...take('RUS', [32, 37, 44, 46.5]));
countries.set('GUF', { id: 'GUF', name: 'French Guiana', type: 'Dependency', cont: 'South America', polys: take('FRA', [-56, -50, 1, 7]),
  c: [-53, 4], iso2: 'GF' });

// Somalia and Cyprus are drawn whole, and Western Sahara begins at its own border (27°40'N), as the UN maps draw them.
const join2 = new Set(['UKR', 'SOM', 'CYP', 'SAH']);
for (const [whole, part] of [['SOM', 'SOL'], ['CYP', 'CYN']]) { countries.get(whole).polys.push(...countries.get(part).polys); countries.delete(part); }
function half(ring, lat, north) {
  const out = [], keep = p => (p[1] >= lat) === north;
  for (let i = 0; i < ring.length - 1; i++) { const a = ring[i], b = ring[i + 1];
    if (keep(a)) out.push(a);
    if (keep(a) !== keep(b)) out.push([a[0] + (b[0] - a[0]) * (lat - a[1]) / (b[1] - a[1]), lat]); }
  return out.length > 3 ? [...out, out[0]] : null;
}
{ const mar = countries.get('MAR'), all = mar.polys;
  mar.polys = all.map(p => half(p[0], 27.6667, true)).filter(Boolean).map(r => [r]);
  countries.get('SAH').polys.push(...all.map(p => half(p[0], 27.6667, false)).filter(Boolean).map(r => [r])); }

// ── States ─────────────────────────────────────────────────────────────────────────────────────────
const states = [];
for (const f of load('admin_1_states_provinces')) {
  const p = f.properties;
  if (!STATE_COUNTRIES.includes(p.adm0_a3)) continue;
  if (/Jervis|Macquarie|Lord Howe/.test(p.name)) continue;
  const id = slug(p.name);
  const name = { quebec: 'Quebec' }[id] ?? p.name;
  states.push({ id, name, parent: p.adm0_a3, polys: polys(f.geometry), c: [round(p.longitude), round(p.latitude)] });
}

// ── Continents: country polygons, with Russia cut along the Urals and Hawaii in Oceania ──────────────
/** Longitude of the Ural divide at a latitude. */
const URALS = [[41, 51], [47, 51.8], [50.5, 53], [51.5, 58.5], [55, 59.5], [60, 59.3], [64, 59.8], [66, 63], [68.5, 67.5], [70, 69], [90, 69]];
const divide = lat => { const i = Math.max(1, URALS.findIndex(([y]) => y >= lat)); const [y0, x0] = URALS[i - 1], [y1, x1] = URALS[i];
  return x0 + (x1 - x0) * Math.min(1, Math.max(0, (lat - y0) / (y1 - y0))); };
function cut(ring, east) {
  const side = ([x, y]) => ((x < -160 ? x + 360 : x) - divide(y)) * (east ? 1 : -1);
  const out = [];
  let exit = null;
  const along = (a, b) => { const n = Math.ceil(Math.abs(b[1] - a[1])); for (let k = 1; k < n; k++) { const y = a[1] + (b[1] - a[1]) * k / n; out.push([divide(y), y]); } };
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i], b = ring[i + 1], sa = side(a), sb = side(b);
    if (sa >= 0) out.push(a);
    if ((sa >= 0) !== (sb >= 0)) { const t = sa / (sa - sb); const y = a[1] + (b[1] - a[1]) * t; const x = [divide(y), y];
      if (sa >= 0) { out.push(x); exit = x; } else { if (exit) along(exit, x); exit = null; out.push(x); } }
  }
  if (out.length < 4) return null;
  if (exit) along(exit, out[0]);
  return [...out, out[0]];
}
const contPolys = Object.fromEntries(Object.keys(CONTINENTS).map(k => [k, []]));
const contOf = c => (c.id in HOME ? HOME[c.id] : slug(c.cont) in CONTINENTS ? slug(c.cont) : null);
for (const c of countries.values()) {
  const home = contOf(c);
  if (!home) continue;
  if (c.id === 'RUS') {
    for (const poly of c.polys) for (const [k, east] of [['europe', false], ['asia', true]]) {
      const r = cut(poly[0], east);
      if (r) contPolys[k].push([r, ...poly.slice(1).filter(h => (mid(h)[0] > divide(mid(h)[1])) === east)]);
    }
  } else if (c.id === 'USA') for (const p of c.polys) contPolys[inBox(p, [-179, -150, 15, 30]) ? 'oceania' : home].push(p);
  else contPolys[home].push(...c.polys);
}

// ── One topology, so every border is one shared line ────────────────────────────────────────────────
const feature = (id, ps) => ({ type: 'Feature', id, properties: {}, geometry: { type: 'MultiPolygon', coordinates: ps } });
const fc = list => ({ type: 'FeatureCollection', features: list });
const raw = topology({
  countries: fc([...countries.values()].map(c => feature(c.id, c.polys))),
  states: fc(states.map(s => feature(s.id, s.polys))),
  continents: fc(Object.entries(contPolys).map(([k, ps]) => feature(k, ps))),
}, 1e5);
const dissolve = g => ({ ...topo.mergeArcs(raw, [g]), id: g.id });
raw.objects.continents.geometries = raw.objects.continents.geometries.map(dissolve);
raw.objects.countries.geometries = raw.objects.countries.geometries.map(g => (join2.has(g.id) ? dissolve(g) : g));

const near = (key, list) => { const g = raw.objects[key].geometries; const n = topo.neighbors(g);
  return new Map(g.map((x, i) => [x.id, n[i].map(j => g[j].id).filter(id => list.has(id))])); };
const countryNear = near('countries', countries);
const stateNear = near('states', new Map(states.map(s => [s.id, s])));

const pre = presimplify(raw, sphericalTriangleArea);
const small = topo.quantize(simplify(pre, quantile(pre, 0.42)), 2e4);
for (const o of Object.values(small.objects)) for (const g of o.geometries) { delete g.properties; }

// ── The atlas ──────────────────────────────────────────────────────────────────────────────────────
const shape = (key, id) => topo.feature(raw, raw.objects[key].geometries.find(g => g.id === id));
/** Angular radius (degrees) of the part around the centre: what the camera frames and a dropped piece is judged by. */
function measure(key, id, c) {
  const f = shape(key, id);
  const parts = polys(f.geometry).map(p => ({ p, a: geoArea({ type: 'Polygon', coordinates: p }) })).sort((a, b) => b.a - a.a);
  const km2 = parts.reduce((s, x) => s + x.a, 0) * KM2;
  const main = parts.filter(x => x.a > parts[0].a * 0.25);
  const r = Math.max(...main.flatMap(x => x.p[0].map(pt => geoDistance(c, pt)))) * DEG;
  return { km2: Math.round(km2 > 1e4 ? km2 / 100 : km2) * (km2 > 1e4 ? 100 : 1), r: round(Math.max(r, 0.2), 1) };
}
/** Capitals the source has out of date, in local spelling or missing. */
const CAPITAL = { BEN: 'Porto-Novo', BDI: 'Gitega', DNK: 'Copenhagen', KAZ: 'Astana', TZA: 'Dodoma', COL: 'Bogotá', PLW: 'Ngerulmud', SDS: 'Juba', MMR: 'Naypyidaw', CIV: 'Yamoussoukro' };
/** Never stated as a fact: disputed, on the move, or two cities share the job. */
const NO_CAPITAL = new Set(['ISR', 'LKA', 'IDN', 'GNQ']);
const capitals = new Map();
for (const { properties: p } of load('populated_places_simple')) if (p.featurecla === 'Admin-0 capital')
  capitals.set(p.adm0_a3, [...(capitals.get(p.adm0_a3) ?? []), p.name]);

const places = [];
for (const [id, [name, c]] of Object.entries(CONTINENTS)) places.push({ id, name, kind: 'continent', c, ...measure('continents', id, c), tier: 1, ask: 1 });
for (const c of [...countries.values()].sort((a, b) => a.name.localeCompare(b.name))) {
  const parent = contOf(c); if (!parent) continue;
  const m = measure('countries', c.id, c.c);
  const ask = !NO_ASK.has(c.id) && (c.id === 'ISR' || !/Dependency|Indeterminate|Disputed/.test(c.type));
  const cap = CAPITAL[c.id] ? [CAPITAL[c.id]] : capitals.get(c.id) ?? [];
  places.push({ id: c.id, name: c.name, kind: 'country', parent, c: c.c, ...m, tier: ask ? tierOf(COUNTRY_TIER, c.id) : 3, ...(ask ? { ask: 1 } : {}),
    near: countryNear.get(c.id), ...(cap.length === 1 && !NO_CAPITAL.has(c.id) ? { cap: cap[0].replace(/\s+/g, ' ') } : {}), ...(/^[A-Z]{2}$/.test(c.iso2) ? { iso2: c.iso2 } : {}) });
}
for (const s of states.sort((a, b) => a.name.localeCompare(b.name))) {
  const ask = !/district_of|distrito|capital_territory/.test(s.id);
  places.push({ id: s.id, name: s.name, kind: 'state', parent: s.parent, c: s.c, ...measure('states', s.id, s.c), tier: tierOf(STATE_TIER, s.id),
    ...(ask ? { ask: 1 } : {}), near: stateNear.get(s.id).filter(n => states.find(x => x.id === n)?.parent === s.parent),
    ...(s.parent === 'USA' && US_CAPITAL[s.id] ? { cap: US_CAPITAL[s.id] } : {}) });
}
/**
 * Which part of its parent a place is in ("south-west"), or '' near the middle: the thirds of the parent's real land,
 * so Pakistan is in the south of Asia although half of Asia's countries are further south. Alaska and Hawaii are left
 * out of the United States' land, or every state would be in its south-east.
 */
const land = new Map();
function landOf(id) {
  if (land.has(id)) return land.get(id);
  const drawn = (key, x) => topo.feature(small, small.objects[key].geometries.find(g => g.id === x));
  const f = id in CONTINENTS ? drawn('continents', id) : { type: 'Feature', geometry: { type: 'MultiPolygon',
    coordinates: states.filter(s => s.parent === id && !/alaska|hawaii/.test(s.id)).flatMap(s => polys(drawn('states', s.id).geometry)) } };
  const pts = [];
  for (let y = -89; y < 90; y += 2) for (let x = -180; x < 180; x += 2 / Math.cos(y / DEG)) if (geoContains(f, [x, y])) pts.push([x < -168 ? x + 360 : x, y]);
  land.set(id, pts); return pts;
}
for (const p of places) if (p.parent) {
  const pts = landOf(p.parent), share = i => pts.filter(q => q[i] < p.c[i]).length / pts.length;
  const x = share(0), y = share(1);
  p.part = [y > 0.67 ? 'north' : y < 0.33 ? 'south' : '', x > 0.67 ? 'east' : x < 0.33 ? 'west' : ''].filter(Boolean).join('-');
}
const asked = new Set(places.filter(p => p.ask).map(p => p.id));
for (const p of places) {
  if (TWO_CONTINENTS.has(p.id)) p.two = 1;
  if (p.ask && p.near?.length && !NO_NEAR.has(p.id) && p.near.every(n => asked.has(n))) p.nb = 1;
}
const ids = places.map(p => p.id);
if (new Set(ids).size !== ids.length) throw new Error(`repeated ids: ${ids.filter((x, i) => ids.indexOf(x) !== i)}`);

writeFileSync(join(OUT, 'atlas.json'), `[\n${places.map(p => JSON.stringify(p)).join(',\n')}\n]\n`);
writeFileSync(join(OUT, 'shapes.json'), JSON.stringify(small));
console.log(`${places.length} places, ${places.filter(p => p.ask).length} asked; shapes ${Math.round(JSON.stringify(small).length / 1024)} KB`);
