/**
 * Grammar sorts for word-sorter (service/wordSpace), K Language Arts LA004: the tutor says a word and the child says
 * which group it goes in. Code picks the groups and the words; the model writes nothing. Before this the model wrote
 * every grammar sort (the concept-sort space returns null for noun/verb), with no check that "fly" or "watch" is not
 * both a thing and an action.
 *
 * The words are hand-picked so that each belongs to one group only: no noun that is also a verb (fish, duck, rain,
 * brush), no position word that is also a direction (over, off). A word the word library knows must be known by the
 * grade. Cards carry no picture: an action's library picture is often a thing (sit is a chair, dig a pick), and a
 * picture only on the things would sort them by itself. The tutor says every word; the groups keep their pictures.
 *
 * Difficulty: two groups the child meets earlier (things, actions) before later ones (where vs which way, names vs
 * kinds); a less familiar word adds a little.
 */
import 'server-only';
import { knownByForGrade, lexWord } from './lexicon';
import type { WordSpaceItem } from './pick';

export type GrammarSortKind = 'thing_action' | 'people_places_things' | 'name_kind' | 'where_way' | 'action_being';

export interface GrammarSortCard { word: string; group: string }
export interface GrammarSortPayload {
  kind: GrammarSortKind;
  groups: Array<{ label: string; emoji: string }>;
  cards: GrammarSortCard[];
}

interface SortDef {
  beta: number;
  /** Small words the skill itself names (on, under; is, are): the word library's grade ratings for them are spotty
   *  (it rates beside and across grade 1), so they are not checked against it. */
  ownWords?: boolean;
  /** `per`: cards from this group in one sort. A session takes three sorts and never repeats a word, so each group
   *  holds more than three times its `per`. */
  groups: Array<{ label: string; emoji: string; per: number; words: readonly string[] }>;
}

const DEFS: Record<GrammarSortKind, SortDef> = {
  // Nouns and action verbs (LA004-01-A).
  thing_action: { beta: 0, groups: [
    { label: 'Things', emoji: '📦', per: 3, words: ['ball', 'cup', 'hat', 'book', 'car', 'shoe', 'kite', 'drum', 'spoon', 'box', 'bed', 'apple', 'sock', 'bus'] },
    { label: 'Actions', emoji: '🏃', per: 3, words: ['run', 'jump', 'sing', 'eat', 'sleep', 'hop', 'clap', 'sit', 'dig', 'read', 'kick', 'throw', 'laugh', 'cry'] },
  ] },
  // Person, place or thing (LA004-01-A).
  people_places_things: { beta: 0.3, groups: [
    { label: 'People', emoji: '🧑', per: 2, words: ['girl', 'boy', 'man', 'woman', 'baby', 'teacher', 'farmer', 'dad'] },
    { label: 'Places', emoji: '🗺️', per: 2, words: ['park', 'school', 'zoo', 'farm', 'beach', 'house', 'city', 'pool'] },
    { label: 'Things', emoji: '📦', per: 2, words: ['ball', 'cup', 'hat', 'book', 'shoe', 'kite', 'spoon', 'box', 'bed', 'sock'] },
  ] },
  // Common vs proper nouns (LA004-01-D): a name is one dog, one girl, one city.
  name_kind: { beta: 0.6, groups: [
    { label: 'Names', emoji: '🏷️', per: 3, words: ['Spot', 'Max', 'Mia', 'Sam', 'Boston', 'Texas', 'Monday', 'Friday', 'Lily', 'Ben'] },
    { label: 'Kinds', emoji: '🗂️', per: 3, words: ['dog', 'cat', 'girl', 'boy', 'city', 'day', 'teacher', 'town', 'street', 'friend'] },
  ] },
  // Prepositions as location or direction words (LA004-05-I).
  where_way: { beta: 0.8, ownWords: true, groups: [
    { label: 'Where', emoji: '📍', per: 3, words: ['in', 'on', 'under', 'behind', 'beside', 'between', 'below', 'near', 'above', 'at'] },
    { label: 'Which way', emoji: '➡️', per: 3, words: ['up', 'down', 'around', 'through', 'across', 'into', 'toward', 'past', 'along', 'away'] },
  ] },
  // Action verbs vs is, are, am (LA004-06-C).
  action_being: { beta: 0.7, ownWords: true, groups: [
    { label: 'Actions', emoji: '🏃', per: 3, words: ['run', 'jump', 'sing', 'eat', 'hop', 'clap', 'dig', 'kick', 'throw', 'swim'] },
    { label: 'Being', emoji: '🟰', per: 2, words: ['is', 'are', 'am', 'was', 'were', 'be'] },
  ] },
};

const hash = (s: string): number => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 100003; return h; };

/** Every sort of this kind at this grade: several word sets, each with `per` cards from every group. */
export function grammarSortSpace(kind: GrammarSortKind, grade: string): WordSpaceItem<GrammarSortPayload>[] {
  const def = DEFS[kind];
  const allowed = knownByForGrade(grade);
  const fits = (w: string) => { const x = def.ownWords || /^[A-Z]/.test(w) ? undefined : lexWord(w); return !x || allowed.has(x.knownBy); };
  const lists = def.groups.map((g) => g.words.filter(fits));
  if (lists.some((l, i) => l.length < 3 * def.groups[i].per)) return [];
  const items: WordSpaceItem<GrammarSortPayload>[] = [];
  // Each salt deals every group's words into disjoint sorts, so a session of three can always be drawn with no word
  // said twice.
  for (let salt = 0; salt < 6; salt++) {
    const dealt = lists.map((l) => [...l].sort((x, y) => hash(`${kind}:${salt}:${x}`) - hash(`${kind}:${salt}:${y}`)));
    const rounds = Math.min(...dealt.map((l, i) => Math.floor(l.length / def.groups[i].per)));
    for (let r = 0; r < rounds; r++) {
      const cards = def.groups.flatMap((g, i) => dealt[i].slice(r * g.per, (r + 1) * g.per).map((word) => ({ word, group: g.label })));
      const later = cards.filter((c) => { const x = /^[A-Z]/.test(c.word) ? undefined : lexWord(c.word); return !!x && x.knownBy !== 'K'; }).length;
      items.push({
        beta: +(def.beta + 0.1 * later).toFixed(2), structure: kind, key: `${kind}:${salt}:${r}`,
        words: cards.map((c) => c.word.toLowerCase()),
        payload: { kind, groups: def.groups.map(({ label, emoji }) => ({ label, emoji })), cards },
      });
    }
  }
  return items;
}

/**
 * Three sorts for one session, with no word said twice: the rounds one deal made (the space deals each group's words
 * into disjoint sorts). The deal is drawn at random among those at the tier's end of the space. Empty when the grade
 * leaves too few words.
 */
export function grammarSortSession(kind: GrammarSortKind, grade: string, tier: 'easy' | 'medium' | 'hard', rand: () => number): WordSpaceItem<GrammarSortPayload>[] {
  const space = grammarSortSpace(kind, grade);
  const deals = new Map<string, WordSpaceItem<GrammarSortPayload>[]>();
  for (const it of space) { const d = (it.key ?? '').split(':').slice(0, 2).join(':'); deals.set(d, [...(deals.get(d) ?? []), it]); }
  const full = Array.from(deals.values()).filter((d) => d.length >= 3)
    .map((d) => [...d].sort((a, b) => a.beta - b.beta).slice(tier === 'hard' ? -3 : 0, tier === 'hard' ? undefined : 3));
  return full.length ? full[Math.floor(rand() * full.length)] : [];
}

/** The kind of grammar sort an objective asks for, or null when it names none. */
export function grammarSortKindOf(text: string): GrammarSortKind | null {
  const t = text.toLowerCase();
  if (/\bproper\b|\bcommon\b.*\bnouns?\b/.test(t)) return 'name_kind';
  if (/linking|\bis, are\b|\bis\/are\b|being verbs?/.test(t)) return 'action_being';
  if (/preposition|location (or|and) direction|position words?/.test(t)) return 'where_way';
  if (/people, places|person, place|people places/.test(t)) return /\bverbs?\b|action/.test(t) ? 'thing_action' : 'people_places_things';
  if (/\bnouns?\b.*\b(verbs?|actions?)\b|\b(verbs?|actions?)\b.*\bnouns?\b/.test(t)) return 'thing_action';
  return null;
}

/** Whether a kind sorts into three groups (ternary_sort) rather than two. */
export const grammarSortBins = (kind: GrammarSortKind): 2 | 3 => (DEFS[kind].groups.length === 3 ? 3 : 2);
