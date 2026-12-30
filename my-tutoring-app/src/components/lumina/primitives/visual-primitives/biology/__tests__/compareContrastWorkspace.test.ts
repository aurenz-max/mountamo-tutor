/**
 * Compare and contrast's answer key and its live-tutor wiring (pure): the key cannot contradict itself, every region is
 * reachable, and each wrong pick names its miss.
 */
import { describe, it, expect } from 'vitest';
import type { CompareContrastData } from '../CompareContrast';
import { buildComparisonItems, compareKey, compareMiss, compareSpokenMisses, compareTraits } from '../compareContrastWorkspace';
import { validateCompareContrastData } from '../compareContrast.boss';

const IMAGE_PROMPT_A = 'a friendly golden retriever sitting on grass, wagging its tail';
const IMAGE_PROMPT_B = 'a fluffy orange tabby cat sitting on a windowsill';

const kData = (over: Partial<CompareContrastData> = {}): CompareContrastData => ({
  title: 'Dogs and Cats',
  mode: 'venn-interactive',
  gradeBand: 'K-2',
  entityA: {
    name: 'Dog',
    imagePrompt: IMAGE_PROMPT_A,
    attributes: [
      { category: 'Sound', value: 'Barks', isShared: false },
      { category: 'Size', value: 'Bigger', isShared: false },
    ],
  },
  entityB: {
    name: 'Cat',
    imagePrompt: IMAGE_PROMPT_B,
    attributes: [
      { category: 'Sound', value: 'Meows', isShared: false },
      { category: 'Size', value: 'Smaller', isShared: false },
    ],
  },
  sharedAttributes: [{ category: 'Body covering', value: 'Covered in fur' }],
  keyInsight: 'Dogs and cats are both furry pets that live in our homes.',
  ...over,
});


describe('buildComparisonItems — the B-only region must be reachable', () => {
  it('keeps entity B attributes that reuse a category with a different value', () => {
    // Pre-fix: entityB was filtered with `!entityA.some(a => a.category === b.category)`,
    // while the generator prompt demands parallel categories. Probed live, entity B
    // contributed 0 cards at K, G1 AND G4 — one of three Venn regions was never
    // correct for anything, and the K three-target tap task would be unanswerable.
    const items = buildComparisonItems(kData());
    const bOnly = items.filter((i) => i.correctRegion === 'B-only');
    expect(bOnly.length).toBeGreaterThan(0);
    expect(bOnly.map((i) => i.value)).toEqual(expect.arrayContaining(['Meows', 'Smaller']));
  });

  it('produces all three regions for a normal parallel-category draw', () => {
    const regions = new Set(buildComparisonItems(kData()).map((i) => i.correctRegion));
    expect(regions).toEqual(new Set(['A-only', 'shared', 'B-only']));
  });
});

describe('buildComparisonItems — the answer key cannot contradict itself', () => {
  /** The generator's OWN K-2 example (Dog vs Cat), verbatim in shape. */
  const generatorExample = (): CompareContrastData =>
    kData({
      entityA: {
        name: 'Dog',
        imagePrompt: IMAGE_PROMPT_A,
        attributes: [
          { category: 'Size', value: 'Usually bigger than a cat', isShared: false },
          { category: 'Body covering', value: 'Covered in fur', isShared: true },
          { category: 'Diet', value: 'Eats meat and some plants', isShared: true },
        ],
      },
      entityB: {
        name: 'Cat',
        imagePrompt: IMAGE_PROMPT_B,
        attributes: [
          { category: 'Size', value: 'Usually smaller than a dog', isShared: false },
          { category: 'Body covering', value: 'Covered in fur', isShared: true },
          { category: 'Diet', value: 'Eats meat and some plants', isShared: true },
        ],
      },
      sharedAttributes: [
        { category: 'Body covering', value: 'Covered in fur' },
        { category: 'Diet', value: 'Eats meat and some plants' },
      ],
    });

  it('emits each card key exactly once', () => {
    const items = buildComparisonItems(generatorExample());
    const keys = items.map((i) => i.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('a perfect player can score 100% on the generator\'s own K-2 example', () => {
    // Pre-fix ceiling on this exact input was 60%: "Body covering: Covered in fur"
    // and "Diet: Eats meat and some plants" each existed twice, once as A-only and
    // once as shared, under one placement key.
    const items = buildComparisonItems(generatorExample());

    // Score a player who places every card in its declared correct region.
    // Pre-fix this could not reach 100 because one key carried two answers.
    const placements = new Map<string, string>();
    items.forEach((i) => placements.set(i.key, i.correctRegion));
    const correct = items.filter((i) => placements.get(i.key) === i.correctRegion).length;
    expect((correct / items.length) * 100).toBe(100);

    const byKey = new Map<string, Set<string>>();
    items.forEach((i) => {
      if (!byKey.has(i.key)) byKey.set(i.key, new Set());
      byKey.get(i.key)!.add(i.correctRegion);
    });
    for (const regions of Array.from(byKey.values())) expect(regions.size).toBe(1);
  });

  it('files identical text as shared rather than claiming it for entity A', () => {
    const items = buildComparisonItems(generatorExample());
    const fur = items.find((i) => i.value === 'Covered in fur');
    expect(fur?.correctRegion).toBe('shared');
  });

  it('files a claim BOTH entities state identically as shared, even with no sharedAttributes entry', () => {
    // The shared-first ordering already rescues the case above. This is the path
    // it does NOT cover: the generator states "Covered in fur" on both entities
    // but forgets to list it under sharedAttributes. Pre-fix that card was
    // scored 'A-only', so a student who correctly answered "both" was marked
    // wrong — and entity B's identical card was dropped entirely.
    const items = buildComparisonItems(
      kData({
        entityA: {
          name: 'Dog',
          imagePrompt: IMAGE_PROMPT_A,
          attributes: [{ category: 'Body covering', value: 'Covered in fur', isShared: true }],
        },
        entityB: {
          name: 'Cat',
          imagePrompt: IMAGE_PROMPT_B,
          attributes: [{ category: 'Body covering', value: 'Covered in fur', isShared: true }],
        },
        sharedAttributes: [],
      }),
    );
    const fur = items.filter((i) => i.value === 'Covered in fur');
    expect(fur).toHaveLength(1);
    expect(fur[0].correctRegion).toBe('shared');
  });

  it('does NOT trust isShared when the value is entity-specific prose', () => {
    // "Vertebrate mammal belonging to the canine family" is flagged isShared by
    // the live generator but is dog-specific — filing it in the middle of a Venn
    // would be a wrong answer key.
    const items = buildComparisonItems(
      kData({
        entityA: {
          name: 'Dog',
          imagePrompt: IMAGE_PROMPT_A,
          attributes: [
            { category: 'Classification', value: 'Vertebrate mammal in the canine family', isShared: true },
          ],
        },
        entityB: { name: 'Cat', imagePrompt: IMAGE_PROMPT_B, attributes: [] },
        sharedAttributes: [{ category: 'Classification', value: 'Both are vertebrate mammals' }],
      }),
    );
    const canine = items.find((i) => i.value.includes('canine'));
    expect(canine?.correctRegion).toBe('A-only');
  });
});

describe('the boss wiring', () => {
  it('names the miss each wrong pick shows', () => {
    const [shared, , ] = compareTraits(kData());
    const aOnly = compareTraits(kData()).find(t => t.correctRegion === 'A-only')!;
    expect(shared.correctRegion).toBe('shared');
    expect(compareMiss(shared, 'A-only')).toBe('only_one');
    expect(compareMiss(aOnly, 'shared')).toBe('said_both');
    expect(compareMiss(aOnly, 'B-only')).toBe('other_one');
    expect(compareMiss(aOnly, 'A-only')).toBeUndefined();
  });

  it('keys a spoken answer from the menu, and lists the other two as misses', () => {
    const aOnly = compareTraits(kData()).find(t => t.correctRegion === 'A-only')!;
    expect(compareKey(aOnly)).toMatchObject({ answer: 'Dog', menu: ['Dog', 'Cat', 'both'] });
    expect(compareSpokenMisses(aOnly).map(m => m.id).sort()).toEqual(['other_one', 'said_both']);
  });

  it('takes only taps when a name cannot be said', () => {
    const long = compareTraits(kData({ entityA: { ...kData().entityA, name: 'A very large golden retriever dog' } }))[0];
    expect(compareKey(long)).toBeNull();
    expect(compareSpokenMisses(long)).toEqual([]);
  });

  it('refuses a comparison of a thing with itself', () => {
    expect(() => validateCompareContrastData(kData({ entityB: { ...kData().entityB, name: 'dog' } }))).toThrow();
  });
});
