// Curriculum demand for a backlog: every audited subskill, and what the backlog holds for it.
// Reads qa/curriculum-coverage/<scope>/audit.json (written by /curriculum-lumina-audit). A QA record only:
// nothing here is read when a lesson is served. The manifest and the library summaries still choose at run time.
//
//   loadDemand({ entries, builtIds, statusOf, notFit, subjects })
//     entries   backlog entries; each may carry covers: ["<scope>:<family id>" | "<scope>:<subskill id>"]
//     builtIds  ids of built things on disk (spec folders, plans); an audit's own canvas list is matched against it
//     statusOf  id -> status string; 'idea' means not built
//     notFit    { "<scope>:<family or subskill id>": "why this backlog cannot hold it" }
//   returns { scopes, unaudited, errors }
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const covDir = fileURLToPath(new URL('.', import.meta.url));
export const SUBJECT_KEY = { MATHEMATICS: 'math', LANGUAGE_ARTS: 'literacy', SOCIAL_STUDIES: 'social-studies', SCIENCE: 'science' };
const AUDIT_GRADES = ['K', '1', '2', '3', '4', '5'];
const STATES = ['built', 'entry', 'notfit', 'open'];

export function loadDemand({ entries, builtIds = [], statusOf = () => 'idea', notFit = {}, subjects = Object.values(SUBJECT_KEY) }) {
  const errors = [];
  const scopes = [];
  for (const name of readdirSync(covDir).sort()) {
    const p = join(covDir, name, 'audit.json');
    if (!existsSync(p)) continue;
    const a = JSON.parse(readFileSync(p, 'utf8'));
    const subs = new Map(a.subskills.map(s => [s.id, { id: s.id, n: s.n, text: (s.text || '').trim(), level: s.level ?? 0, family: s.family, by: [], notfit: '' }]));
    const fams = new Map(a.families.map(f => {
      const id = f.id || f.key;
      return [id, { id, name: f.name || f.strand || '', action: f.action || '', evidence: f.evidence || '', access: f.access || '',
        route: f.route || '', target: f.target || '', subs: [...subs.values()].filter(s => s.family === id) }];
    }));
    scopes.push({ scope: name, subject: SUBJECT_KEY[a.subject] || a.subject, grade: String(a.grade), auditedAt: a.auditedAt || '', subs, fams, audit: a });
  }
  const byScope = new Map(scopes.map(s => [s.scope, s]));

  // A token names a family (every member) or one subskill.
  const resolve = (token, at) => {
    const i = String(token).indexOf(':');
    const sc = byScope.get(String(token).slice(0, i));
    const id = String(token).slice(i + 1);
    if (i < 1 || !sc) { errors.push(`${at}: ${token} names no audited scope (${[...byScope.keys()].join(', ')})`); return []; }
    if (sc.fams.has(id)) return sc.fams.get(id).subs;
    if (sc.subs.has(id)) return [sc.subs.get(id)];
    errors.push(`${at}: ${token} is not a family or subskill id in ${sc.scope}/audit.json`);
    return [];
  };

  for (const e of entries) {
    if (e.covers === undefined) continue;
    if (!Array.isArray(e.covers)) { errors.push(`${e.id}: covers must be an array`); continue; }
    for (const t of e.covers) for (const s of resolve(t, e.id)) if (!s.by.includes(e.id)) s.by.push(e.id);
  }
  for (const [t, why] of Object.entries(notFit)) {
    if (!why || typeof why !== 'string') errors.push(`not-fit ${t}: needs a reason`);
    for (const s of resolve(t, 'not-fit')) s.notfit = why;
  }
  // Canvases the audit itself names count once they exist on disk.
  for (const sc of scopes) for (const c of sc.audit.canvases || []) {
    const id = String(c.canvas || '').split(' ')[0];
    if (!builtIds.includes(id)) continue;
    const byN = new Map([...sc.subs.values()].map(s => [s.n, s]));
    let list = (c.subskillIds || []).map(i => sc.subs.get(i)).concat((c.subskillNumbers || []).map(n => byN.get(n))).filter(Boolean);
    if (!list.length) list = (c.families || []).flatMap(f => sc.fams.get(f)?.subs || []);
    for (const s of list) if (!s.by.includes(id)) s.by.push(id);
  }
  // A family the audit routed to a canvas names it in target ("trade-day (built 11-14, ...)"): it covers every member.
  for (const sc of scopes) for (const f of sc.fams.values()) {
    const id = /^canvas/.test(f.route) ? String(f.target).split(/[ (,]/)[0] : '';
    if (id && builtIds.includes(id)) for (const s of f.subs) if (!s.by.includes(id)) s.by.push(id);
  }

  const out = scopes.map(sc => {
    const totals = Object.fromEntries(STATES.map(s => [s, 0]));
    let openLevel0 = 0, untaught = 0;
    for (const s of sc.subs.values()) {
      s.state = s.by.some(id => statusOf(id) !== 'idea') ? 'built' : s.by.length ? 'entry' : s.notfit ? 'notfit' : 'open';
      totals[s.state]++;
      if (s.state === 'open' && s.level === 0) openLevel0++;
      // Level 1 is not coverage (the audit's rule): open and below level 2 means nothing teaches it today.
      if (s.state === 'open' && s.level < 2) untaught++;
    }
    const families = [...sc.fams.values()].filter(f => f.subs.length).map(f => ({
      ...f,
      minLevel: Math.min(...f.subs.map(s => s.level)),
      open: f.subs.filter(s => s.state === 'open').length,
      by: [...new Set(f.subs.flatMap(s => s.by))],
    }));
    // Open first; inside that, the lowest level, then families the audit already routed to a canvas, then the largest.
    const canvasRoute = f => /^canvas/.test(f.route) ? 0 : 1;
    families.sort((a, b) => (b.open > 0) - (a.open > 0) || a.minLevel - b.minLevel || canvasRoute(a) - canvasRoute(b) || b.open - a.open);
    return { scope: sc.scope, subject: sc.subject, grade: sc.grade, auditedAt: sc.auditedAt, total: sc.subs.size, totals, openLevel0, untaught, families };
  });

  const audited = new Set(out.map(s => `${s.subject}:${s.grade}`));
  const unaudited = subjects.flatMap(s => AUDIT_GRADES.filter(g => !audited.has(`${s}:${g}`)).map(g => `${s}:${g}`));
  // Next scope: the one with the most open subskills at level 0, then the most open.
  const next = out.filter(s => s.totals.open).sort((a, b) => b.openLevel0 - a.openLevel0 || b.untaught - a.untaught || b.totals.open - a.totals.open)[0] || null;
  return { scopes: out, unaudited, errors, next: next && next.scope };
}

// Does an audit cover this entry's subject and any of its grades? Such an entry must say what it covers.
export const auditedFor = (demand, e) => demand.scopes.filter(s => s.subject === e.subject && (e.grades || []).includes(s.grade)).map(s => s.scope);

export function printScope(sc, limit = 12) {
  const open = sc.families.filter(f => f.open);
  console.log(`${sc.scope}: ${sc.total} subskills · ${sc.totals.built} built · ${sc.totals.entry} entry only · ${sc.totals.notfit} not for this backlog · ${sc.totals.open} open (${sc.untaught} of them below level 2: nothing teaches them today), in ${open.length} families\n`);
  for (const f of open.slice(0, limit)) {
    console.log(`${sc.scope}:${f.id}  ${f.name}  [level ${f.minLevel} · ${f.route}${f.target ? ' -> ' + f.target : ''}]`);
    console.log(`  action:   ${f.action}`);
    console.log(`  evidence: ${f.evidence}`);
    if (f.access) console.log(`  access:   ${f.access}`);
    for (const s of f.subs.filter(s => s.state === 'open')) console.log(`    ${s.id} (L${s.level}) ${s.text}`);
    console.log('');
  }
  if (open.length > limit) console.log(`... ${open.length - limit} more open families (pass a number after the scope to list more)`);
}
