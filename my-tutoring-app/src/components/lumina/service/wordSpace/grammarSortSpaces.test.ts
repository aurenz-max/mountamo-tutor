import { describe, expect, it } from 'vitest';
import { grammarSortBins, grammarSortKindOf, grammarSortSession, grammarSortSpace, type GrammarSortKind } from './grammarSortSpaces';
import { mulberry32 } from './pick';

const KINDS: GrammarSortKind[] = ['thing_action', 'people_places_things', 'name_kind', 'where_way', 'action_being'];
const TIERS = ['easy', 'medium', 'hard'] as const;

describe('grammar sort spaces', () => {
  it('reads the K word-kind objectives', () => {
    expect(grammarSortKindOf('Sort basic nouns (people, places, things) and action verbs using picture cards with 90% accuracy')).toBe('thing_action');
    expect(grammarSortKindOf('Distinguish between common and proper nouns using familiar examples (dog vs. Spot, city vs. Boston)')).toBe('name_kind');
    expect(grammarSortKindOf('Identify and categorize prepositions as location or direction words in spoken and written contexts')).toBe('where_way');
    expect(grammarSortKindOf('Distinguish between action verbs and linking verbs (is, are, am) using picture cards')).toBe('action_being');
    expect(grammarSortKindOf('Sort nouns into people, places and things')).toBe('people_places_things');
    expect(grammarSortKindOf('Sort common objects into categories such as animals and food')).toBeNull();
  });

  it.each(KINDS)('%s: every sort holds every group, no word twice, no word in two groups', (kind) => {
    const space = grammarSortSpace(kind, 'K');
    expect(space.length).toBeGreaterThanOrEqual(4);
    const groupOf = new Map<string, string>();
    for (const it of space) {
      expect(it.payload.groups).toHaveLength(grammarSortBins(kind));
      expect(new Set(it.payload.cards.map((c) => c.group)).size).toBe(grammarSortBins(kind));
      expect(new Set(it.words).size).toBe(it.words.length);
      for (const c of it.payload.cards) {
        expect(groupOf.get(c.word) ?? c.group, `${kind} ${c.word}`).toBe(c.group);
        groupOf.set(c.word, c.group);
      }
    }
  });

  it.each(KINDS)('%s: a session of three sorts never says a word twice', (kind) => {
    for (const tier of TIERS) for (let seed = 1; seed < 30; seed++) {
      const session = grammarSortSession(kind, 'K', tier, mulberry32(seed));
      expect(session).toHaveLength(3);
      const words = session.flatMap((s) => s.words);
      expect(new Set(words).size).toBe(words.length);
    }
  });

  it('word-sorter builds three gated sorts from the space for each kind and tier', async () => {
    const { grammarSortsForTest } = await import('../literacy/generate-word-sorter');
    const objectives: Record<GrammarSortKind, string> = {
      thing_action: 'Sort basic nouns (people, places, things) and action verbs using picture cards',
      people_places_things: 'Sort nouns into people, places and things',
      name_kind: 'Distinguish between common and proper nouns (dog vs. Spot)',
      where_way: 'Identify and categorize prepositions as location or direction words',
      action_being: 'Distinguish between action verbs and linking verbs (is, are, am)',
    };
    for (const kind of KINDS) for (const tier of TIERS) {
      const type = grammarSortBins(kind) === 2 ? 'binary_sort' : 'ternary_sort';
      const sorts = grammarSortsForTest(type, objectives[kind], 'K', tier);
      expect(sorts, `${kind} ${tier}`).not.toBeNull();
      expect(sorts!).toHaveLength(3);
      for (const s of sorts!) expect(s.words?.length ?? 0, `${kind} ${tier}`).toBeGreaterThanOrEqual(grammarSortBins(kind) === 2 ? 4 : 6);
      // The other number of groups is not this sort.
      expect(grammarSortsForTest(type === 'binary_sort' ? 'ternary_sort' : 'binary_sort', objectives[kind], 'K', tier)).toBeNull();
    }
  });
});
