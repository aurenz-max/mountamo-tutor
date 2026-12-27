/**
 * The child agent's five calls on one child's profile: find, read, count, note and answer. None names a subject, a game
 * or a letter, so a new game adds rows and never a tool. The child is fixed before the run: no call takes one.
 *
 * Code checks every answer line before anyone sees it:
 *   - its tries exist and were read during this run (by read or count);
 *   - every number in it was given by a count or a read;
 *   - "knows" and "mixes up" agree with the rule's note on a part it cites;
 *   - anything in quotes is a game, a word or an answer found in the records.
 * A line that fails goes back once with the reason; if it fails again it is dropped and the answer says so.
 * A note is only suggested: it is shown as the agent's and saved nowhere (Chris has not yet said the agent may save).
 *
 * Pure: `askChild.ts` runs it through the kit's loop.
 */
import type { FunctionDeclaration } from '../aiProvider/aiTypes';
import type { Args } from '../agent-kit/authorLoop';
import type { FinishOutcome } from '../agent-kit/askLoop';
import { isPart, triesAbout, type Profile, type ProfileTry, type RuleNote, type RuleState } from './profile';

export interface AnswerLine { says: string; because: string[] }
export interface AgentNote { about: string; says: string; because: string[] }
export interface ChildAnswer {
  lines: AnswerLine[];
  /** Suggested by the agent, saved nowhere. */
  notes: AgentNote[];
  /** Lines dropped because they failed the checks twice. */
  leftOut: number;
}

const MAX_ROWS = 60;
const MAX_LINES = 8;
const MAX_LINE_CHARS = 400;
/** A word's stem, so "counting" finds "counts" and "rhyming" finds "rhyme". */
const stem = (w: string) => (w.length > 5 ? w.replace(/(ing|ed|es|s)$/, '') : w.replace(/s$/, '')).replace(/(.)\1$/, '$1');
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

const S = (type: string, more: Record<string, unknown> = {}) => ({ type, ...more });
const strings = (description: string) => S('ARRAY', { items: S('STRING'), description });
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const strs = (v: unknown) => (Array.isArray(v) ? v.map(str).filter(Boolean) : str(v) ? [str(v)] : []);

export const DECLS: Record<'find' | 'read' | 'count' | 'note' | 'answer', FunctionDeclaration> = {
  find: {
    name: 'find',
    description: 'Turns loose words into ids of things to know: groups (letter:sound), exact parts (letter:sound:p), curriculum subskills (skill:...), play games (game:...). Says how many tries each has.',
    parameters: S('OBJECT', { required: ['words'], properties: { words: S('STRING', { description: 'e.g. "satpin", "the letter p", "counting to ten", "rhyming"' }) } }) as FunctionDeclaration['parameters'],
  },
  read: {
    name: 'read',
    description: 'Returns rows. kind "tries": what the child was asked and did, newest first. "rules": the fixed rule\'s note on each part (knows, mixes up, still learning). "sittings": play sessions. "things": ids and what they mean.',
    parameters: S('OBJECT', { required: ['kind'], properties: {
      kind: S('STRING', { enum: ['tries', 'rules', 'sittings', 'things'] }),
      about: strings('Ids from find. Empty: everything. A group id takes every part under it.'),
      since: S('STRING', { description: 'YYYY-MM-DD, the child\'s own date' }),
      limit: S('INTEGER'),
    } }) as FunctionDeclaration['parameters'],
  },
  count: {
    name: 'count',
    description: 'Adds up tries so you never do arithmetic. Each group gives tries, right first time, wrong first time, finished with the first pick unseen, helped, and days.',
    parameters: S('OBJECT', { required: ['about', 'by'], properties: {
      about: strings('Ids from find'),
      by: S('STRING', { enum: ['part', 'day', 'game', 'how', 'subskill', 'all'] }),
      since: S('STRING', { description: 'YYYY-MM-DD' }),
    } }) as FunctionDeclaration['parameters'],
  },
  note: {
    name: 'note',
    description: 'Suggests something you noticed, marked as yours. It needs at least two tries you have read. It is shown to the grown-up as a suggestion and never counts as proof.',
    parameters: S('OBJECT', { required: ['about', 'says', 'because'], properties: { about: S('STRING'), says: S('STRING'), because: strings('Try refs, e.g. t12') } }) as FunctionDeclaration['parameters'],
  },
  answer: {
    name: 'answer',
    description: 'Ends the run. Each line is one claim with the refs of the tries it rests on. Code checks every line.',
    parameters: S('OBJECT', { required: ['lines'], properties: { lines: S('ARRAY', { items: S('OBJECT', { required: ['says', 'because'], properties: {
      says: S('STRING', { description: 'One or two plain sentences for a parent' }),
      because: strings('Refs of the tries or sittings it rests on'),
    } }) }) } }) as FunctionDeclaration['parameters'],
  },
};

/** One run's state: what was read, which numbers code gave, the notes suggested. */
export class ProfileSession {
  readonly read = new Set<string>();
  readonly numbers = new Set<number>();
  readonly notes: AgentNote[] = [];
  private readonly byRef: Map<string, ProfileTry>;
  private readonly sittingRefs: Set<string>;
  private readonly quotable: Set<string>;

  constructor(readonly profile: Profile) {
    this.byRef = new Map(profile.tries.map(t => [t.ref, t]));
    this.sittingRefs = new Set(profile.sittings.map(s => s.ref));
    this.quotable = new Set([
      ...profile.things.filter(t => t.kind === 'game').map(t => t.says.split(':')[0].toLowerCase()),
      ...profile.tries.flatMap(t => [t.game, t.asked, t.wanted, t.gave].filter((x): x is string => !!x).map(x => x.toLowerCase())),
      ...profile.tries.flatMap(t => t.about.map(l => l.split(':')[2]).filter((x): x is string => !!x).map(x => x.toLowerCase())),
      ...profile.sittings.map(s => s.title.toLowerCase()),
    ]);
  }

  private keep(n: number) { this.numbers.add(n); }
  private seen(tries: readonly ProfileTry[]) {
    for (const t of tries) { this.read.add(t.ref); this.keep(Number(t.on.slice(8, 10))); if (t.outOf) this.keep(t.outOf); if (t.seconds !== undefined) this.keep(t.seconds);
      for (const m of Array.from([t.asked, t.wanted, t.gave, ...t.about].join(' ').matchAll(/\d+/g))) this.keep(Number(m[0])); }
  }
  private select(about: string[], since?: string): ProfileTry[] {
    return this.profile.tries.filter(t => (!about.length || about.some(a => triesAbout(a, t))) && (!since || t.on >= since));
  }

  find(a: Args) {
    const q = str(a.words).toLowerCase().replace(/[’']s\b/g, '');
    if (!q) return { error: 'say what to find' };
    const words = q.split(/[^a-z0-9]+/).filter(w => w.length > 1 && !['the', 'and', 'with', 'how', 'is', 'doing', 'she', 'he', 'her', 'his', 'my'].includes(w));
    const letter = q.match(/\bletters?\s+([a-z])\b|^([a-z])$|\b([a-z])\s+sound\b/);
    const exact = letter ? (letter[1] ?? letter[2] ?? letter[3]) : undefined;
    const hits = this.profile.things.filter(t => {
      if (/sat\s?pin|satip/.test(q) && t.id === 'group:satpin') return true;
      if (exact && t.kind === 'part' && t.id.split(':')[2]?.toLowerCase() === exact) return true;
      const hay = `${t.id} ${t.says}`.toLowerCase();
      return words.length > 0 && words.every(w => hay.includes(stem(w)));
    });
    const ranked = hits.map(t => ({ id: t.id, kind: t.kind, says: t.says, tries: this.select([t.id]).length }))
      .sort((x, y) => Number(y.tries > 0) - Number(x.tries > 0) || ['group', 'part', 'subskill', 'game'].indexOf(x.kind) - ['group', 'part', 'subskill', 'game'].indexOf(y.kind));
    ranked.forEach(r => this.keep(r.tries));
    return { found: ranked.slice(0, 30), more: Math.max(0, ranked.length - 30), ...(ranked.length ? {} : { hint: 'Try fewer or plainer words, or read kind "things".' }) };
  }

  readRows(a: Args) {
    const kind = str(a.kind), about = strs(a.about), since = str(a.since) || undefined;
    const limit = Math.min(MAX_ROWS, Math.max(1, Number(a.limit) || 40));
    if (kind === 'tries') {
      const all = this.select(about, since), rows = all.slice(-limit).reverse();
      this.seen(rows);
      this.keep(all.length);
      return { total: all.length, shown: rows.length, tries: rows.map(t => ({
        ref: t.ref, on: t.on, game: t.game, about: t.about, ...(t.asked ? { asked: t.asked } : {}), ...(t.wanted ? { wanted: t.wanted } : {}),
        ...(t.gave ? { gave: t.gave } : {}), right: t.right, how: t.how, helped: t.helped, ...(t.outOf ? { outOf: t.outOf } : {}), ...(t.seconds !== undefined ? { seconds: t.seconds } : {}),
      })) };
    }
    if (kind === 'rules') {
      const rules = this.profile.rules.filter(r => !about.length || about.some(x => triesAbout(x, { about: [r.about] })));
      rules.forEach(r => r.because.forEach(ref => { const t = this.byRef.get(ref); if (t) this.seen([t]); }));
      for (const r of rules) for (const m of Array.from(r.says.matchAll(/\d+/g))) this.keep(Number(m[0]));
      this.keep(rules.length);
      return { total: rules.length, rules: rules.slice(0, MAX_ROWS) };
    }
    if (kind === 'sittings') {
      const rows = this.profile.sittings.filter(s => !since || s.on >= since).slice(-limit).reverse();
      for (const s of rows) { this.read.add(s.ref); this.keep(Number(s.on.slice(8, 10))); for (const m of Array.from([s.went, ...s.games].join(' ').matchAll(/\d+/g))) this.keep(Number(m[0])); }
      this.keep(rows.length);
      return { total: this.profile.sittings.length, sittings: rows };
    }
    if (kind === 'things') {
      const rows = this.profile.things.filter(t => !about.length || about.some(x => t.id === x || t.id.startsWith(`${x}:`)));
      return { total: rows.length, things: rows.slice(0, MAX_ROWS) };
    }
    return { error: 'kind is tries, rules, sittings or things' };
  }

  count(a: Args) {
    const about = strs(a.about), by = str(a.by) || 'all', since = str(a.since) || undefined;
    if (!about.length) return { error: 'name what to count, with ids from find' };
    const of = this.select(about, since);
    const keyOf = (t: ProfileTry): string[] => {
      if (by === 'part') return t.about.filter(isPart).filter(l => about.some(x => triesAbout(x, { about: [l] })));
      if (by === 'day') return [t.on];
      if (by === 'game') return [t.game];
      if (by === 'how') return [`${t.how}${t.outOf ? ` from ${t.outOf}` : ''}`];
      if (by === 'subskill') return t.about.filter(l => l.startsWith('skill:'));
      return ['all'];
    };
    const groups = new Map<string, ProfileTry[]>();
    for (const t of of) for (const k of keyOf(t)) groups.set(k, [...(groups.get(k) ?? []), t]);
    this.seen(of);
    const rows = Array.from(groups).sort((x, y) => y[1].length - x[1].length).slice(0, MAX_ROWS).map(([key, ts]) => {
      const row = {
        key, tries: ts.length,
        rightFirstTime: ts.filter(t => t.right === 'yes' && !t.helped).length,
        wrongFirstTime: ts.filter(t => t.right === 'no' && !t.helped).length,
        firstPickUnseen: ts.filter(t => t.right === 'in the end' && !t.helped).length,
        helped: ts.filter(t => t.helped).length,
        days: new Set(ts.map(t => t.on)).size,
        first: ts[0].on, last: ts[ts.length - 1].on,
        refs: ts.slice(-12).map(t => t.ref),
      };
      [row.tries, row.rightFirstTime, row.wrongFirstTime, row.firstPickUnseen, row.helped, row.days].forEach(n => this.keep(n));
      return row;
    });
    this.keep(of.length);
    return { total: of.length, by, groups: rows, ...(groups.size > MAX_ROWS ? { more: groups.size - MAX_ROWS } : {}) };
  }

  note(a: Args) {
    const about = str(a.about), says = str(a.says), because = strs(a.because);
    if (!about || !says) return { error: 'a note needs about and says' };
    if (because.length < 2) return { error: 'a note needs at least two tries' };
    const unread = because.filter(r => !this.read.has(r));
    if (unread.length) return { error: `read these tries first: ${unread.join(', ')}` };
    this.notes.push({ about, says: says.slice(0, MAX_LINE_CHARS), because });
    return { ok: true, saved: 'shown as your suggestion only' };
  }

  /** What is wrong with one line, or null. */
  lineFault(line: AnswerLine): string | null {
    if (!line.says) return 'empty line';
    if (line.says.length > MAX_LINE_CHARS) return `longer than ${MAX_LINE_CHARS} characters`;
    const missing = line.because.filter(r => !this.byRef.has(r) && !this.sittingRefs.has(r));
    if (missing.length) return `no such try: ${missing.join(', ')}`;
    const unread = line.because.filter(r => !this.read.has(r));
    if (unread.length) return `not read in this run: ${unread.join(', ')}`;
    const text = line.says.toLowerCase();
    const numbers = [
      ...Array.from(line.says.matchAll(/\b\d+\b/g)).map(m => Number(m[0])),
      ...NUMBER_WORDS.flatMap((w, n) => (n >= 2 && new RegExp(`\\b${w}\\b`).test(text) ? [n] : [])),
    ];
    const made = numbers.filter(n => !this.numbers.has(n));
    if (made.length) return `the number ${made[0]} came from no count or read; call count and use its numbers`;
    if (!line.because.length && /\b\d+\b|\bknows\b|\bmix(es|ed)? up\b|\bconfuses\b|\bstruggl/.test(text)) return 'a claim about the child needs the refs it rests on';
    const claims: RuleState[] = [...(/\bknows\b|\bhas learned\b|\bmastered\b/.test(text) ? ['knows' as const] : []), ...(/\bmix(es|ed)? up\b|\bconfuses\b/.test(text) ? ['mixes up' as const] : [])];
    for (const claim of claims) {
      const cited = line.because.flatMap(r => this.byRef.get(r)?.about.filter(isPart) ?? []);
      const rules = this.profile.rules.filter((r: RuleNote) => cited.includes(r.about));
      if (!rules.some(r => r.state === claim)) {
        const states = Array.from(new Set(rules.map(r => `${r.about} ${r.state}`))).slice(0, 4).join('; ');
        return `"${claim}" disagrees with the rule's note on the parts these tries are about${states ? ` (${states})` : ''}. Say what the tries show instead`;
      }
    }
    const quoted = Array.from(line.says.matchAll(/["“]([^"”]{1,60})["”]/g)).map(m => m[1].toLowerCase().trim());
    const unknown = quoted.filter(q => !this.quotable.has(q) && !Array.from(this.quotable).some(x => x.includes(q)));
    if (unknown.length) return `"${unknown[0]}" is not a game, word or answer in the records`;
    return null;
  }

  /** The answer tool: done when every line passes, or sent back once with the faults; the second time, failing lines are dropped. */
  answer(a: Args, last: boolean): FinishOutcome<ChildAnswer> {
    const lines = (Array.isArray(a.lines) ? a.lines : []).slice(0, MAX_LINES).map((l): AnswerLine => {
      const o = (l ?? {}) as Args;
      return { says: str(o.says), because: strs(o.because) };
    });
    if (!lines.length && !last) return { again: { error: 'an answer needs at least one line' } };
    const faults = lines.map(l => this.lineFault(l));
    if (faults.some(Boolean) && !last) {
      return { again: { sentBack: faults.flatMap((f, i) => (f ? [{ line: i, says: lines[i].says, fault: f }] : [])), do: 'Fix these lines or leave them out, then call answer again with every line. This is the last check: a line that fails now is dropped.' } };
    }
    const kept = lines.filter((_, i) => !faults[i]);
    return { done: { lines: kept, notes: this.notes, leftOut: lines.length - kept.length } };
  }
}

