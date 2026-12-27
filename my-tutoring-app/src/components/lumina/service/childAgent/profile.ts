/**
 * One child's records as the child agent reads them (plan: "Lumina child agent: goal and data spec"). Three kinds, the
 * same for every game and subject:
 *   things  what there is to know: the groups of `about.ts`, each exact part the child was asked, the linked curriculum
 *           subskills and the play games. The map is the same for every child, so the agent can see what was never asked.
 *   tries   every problem the child was given (`savedTries`), each with a short ref the answer must cite.
 *   notes   what someone believes. Here, the fixed rule's note for each part, written from the tries. The agent may
 *           explain a rule note; it cannot overrule one.
 * A sitting (one play session from the play notes) is a row too, with its own ref.
 *
 * Pure, and named after no model: the five tools (`profileTools.ts`) and the checks run on this.
 */
import { PLAY_CANVASES } from '../manifest/preschool-play/playCanvases';
import { gameLine, noteHeadline, type PlayNote } from '../manifest/preschool-play/playNotes';
import { ABOUT_GROUPS, type AboutGroup } from '../tries/about';
import type { SavedTry } from '../tries/savedTries';
import { SUBSKILL_WORDS } from './subskillWords';

export type ThingKind = 'group' | 'part' | 'subskill' | 'game';
export interface Thing { id: string; kind: ThingKind; says: string }

export interface ProfileTry extends SavedTry {
  /** `t1` is the oldest try. */
  ref: string;
  /** The child's own date, YYYY-MM-DD. */
  on: string;
}

export interface Sitting { ref: string; on: string; title: string; went: string; games: string[]; reaction?: string }

export type RuleState = 'knows' | 'mixes up' | 'still learning' | 'not checked';
export interface RuleNote { about: string; state: RuleState; says: string; because: string[] }

export interface Profile {
  things: Thing[];
  tries: ProfileTry[];
  sittings: Sitting[];
  rules: RuleNote[];
}

/** Letters taught first, so "satpin" finds them. */
export const SATPIN = ['s', 'a', 't', 'p', 'i', 'n'];

export const groupOf = (label: string): string => label.split(':').slice(0, 2).join(':');
const exactOf = (label: string): string | undefined => label.split(':')[2];
/** A label with an exact letter, number or word, under one of the groups. */
export const isPart = (label: string): boolean => groupOf(label) in ABOUT_GROUPS && !!exactOf(label);

/** The child's date for a saved time, in their time zone. Saved times without a zone are UTC. */
export function localDay(iso: string, zone?: string): string {
  const d = new Date(/Z|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  try {
    return d.toLocaleDateString('en-CA', { timeZone: zone || 'UTC' });
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

const partWords = (label: string): string => {
  const group = groupOf(label) as AboutGroup, exact = exactOf(label) ?? '';
  return `${ABOUT_GROUPS[group]}: ${exact}`;
};

/**
 * The rule, for one part. Only first answers seen and given without help count.
 *   knows           right the last three times (twice when both were said out loud), on two different days
 *   mixes up        the same wrong answer twice or more, and not known since
 *   still learning  tried, and neither of those
 *   not checked     never asked, or only with help, or only finished with the first pick unseen
 * The same rule as the "How is she doing with...?" box (`progressAnswer/answer.ts`), on every kind of part.
 */
export function ruleFor(about: string, tries: readonly ProfileTry[]): RuleNote {
  const counted = tries.filter(t => !t.helped && t.right !== 'in the end').sort((a, b) => b.at.localeCompare(a.at));
  const words = partWords(about);
  if (!counted.length) return { about, state: 'not checked', says: `${words}: not checked`, because: [] };
  const said = counted.slice(0, 2).every(t => t.how === 'said'), need = said ? 2 : 3, last = counted.slice(0, need);
  const days = new Set(counted.filter(t => t.right === 'yes').map(t => t.on)).size;
  if (last.length >= need && last.every(t => t.right === 'yes') && days >= 2) {
    return { about, state: 'knows', says: `${words}: knows (right the last ${need} times, on ${days} days)`, because: last.map(t => t.ref) };
  }
  const by = new Map<string, ProfileTry[]>();
  for (const t of counted) if (t.right === 'no' && t.gave) by.set(t.gave.toLowerCase(), [...(by.get(t.gave.toLowerCase()) ?? []), t]);
  const top = Array.from(by).sort((a, b) => b[1].length - a[1].length)[0];
  if (top && top[1].length >= 2) {
    return { about, state: 'mixes up', says: `${words}: mixes up, gave "${top[0]}" ${top[1].length} times`, because: top[1].map(t => t.ref) };
  }
  const right = counted.filter(t => t.right === 'yes').length;
  return { about, state: 'still learning', says: `${words}: still learning (${right} of ${counted.length} right first time)`, because: counted.slice(0, 6).map(t => t.ref) };
}

/** The whole profile, from the saved tries and the play notes. Nothing is written back. */
export function buildProfile(saved: readonly SavedTry[], notes: readonly PlayNote[] = [], zone?: string): Profile {
  const tries = [...saved].sort((a, b) => a.at.localeCompare(b.at)).map((t, i): ProfileTry => ({ ...t, ref: `t${i + 1}`, on: localDay(t.at, zone) }));
  const sittings = [...notes].sort((a, b) => a.startedAt.localeCompare(b.startedAt)).map((n, i): Sitting => ({
    ref: `s${i + 1}`, on: n.on, title: n.title, went: noteHeadline(n),
    games: n.games.map(g => `${PLAY_CANVASES[g.id]?.title ?? g.id}: ${gameLine(g)}`),
    ...(n.reaction ? { reaction: n.reaction } : {}),
  }));

  const parts = new Map<string, ProfileTry[]>();
  for (const t of tries) for (const l of t.about) if (isPart(l)) parts.set(l, [...(parts.get(l) ?? []), t]);
  const rules = Array.from(parts).sort((a, b) => a[0].localeCompare(b[0])).map(([about, of]) => ruleFor(about, of));

  const seenSkills = new Set(tries.flatMap(t => t.about.filter(l => l.startsWith('skill:')).map(l => l.slice(6))));
  const things: Thing[] = [
    ...Object.entries(ABOUT_GROUPS).map(([id, says]): Thing => ({ id, kind: 'group', says })),
    { id: 'group:satpin', kind: 'group', says: `The first letters taught: ${SATPIN.join(', ')}. Their names, sounds and the words made from them` },
    ...Array.from(parts.keys()).sort().map((id): Thing => ({ id, kind: 'part', says: partWords(id) })),
    ...Array.from(new Set([...Object.keys(SUBSKILL_WORDS), ...Array.from(seenSkills)])).sort()
      .map((id): Thing => ({ id: `skill:${id}`, kind: 'subskill', says: SUBSKILL_WORDS[id] ?? 'A curriculum subskill' })),
    ...Object.entries(PLAY_CANVASES).map(([id, c]): Thing => ({ id: `game:${id}`, kind: 'game', says: `${c.title}: ${c.skill}` })),
  ];
  return { things, tries, sittings, rules };
}

/**
 * Whether a try is about this id. A group takes every part under it ("letter:sound" takes "letter:sound:p");
 * "group:satpin" takes the names and sounds of its letters and the words made only from them; a bare subskill id works too.
 */
export function triesAbout(id: string, t: Pick<ProfileTry, 'about'>): boolean {
  const want = id.trim();
  if (!want) return false;
  if (want === 'group:satpin') {
    return t.about.some(l => {
      const [kind, group, exact] = l.split(':');
      if (!exact) return false;
      if (kind === 'letter' && (group === 'name' || group === 'sound')) return SATPIN.includes(exact.toLowerCase());
      return kind === 'word' && exact.toLowerCase().split('').every(c => SATPIN.includes(c));
    });
  }
  const skill = want.startsWith('skill:') ? want : /^[A-Z]+\d+-\d+-[A-Z]$|^[A-Z_]+-U/.test(want) ? `skill:${want}` : want;
  return t.about.some(l => l === skill || l.startsWith(`${skill}:`));
}
