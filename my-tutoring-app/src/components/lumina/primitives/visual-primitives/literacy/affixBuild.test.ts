import { describe, expect, it } from 'vitest';
import { askableBuildItem, type AffixBuildItem, type BuildPart } from './affixBuild';

const board: BuildPart[] = [
  { id: 'root-play', text: 'play', type: 'root', meaning: 'have fun' },
  { id: 'root-jump', text: 'jump', type: 'root', meaning: 'hop up' },
  { id: 'suf-ed', text: 'ed', type: 'suffix', meaning: 'in the past' },
];
const item = (ask: string): AffixBuildItem => ({ id: 'b1', ask, ways: 1, examples: [['root-play', 'suf-ed'], ['root-jump', 'suf-ed']] });

describe('build_affix asks', () => {
  it('keeps an ask that names only a meaning', () => {
    expect(askableBuildItem(item('Make a word that means it already happened.'), board)?.examples).toHaveLength(2);
  });
  it('drops an ask that prints the answers as part ids', () => {
    expect(askableBuildItem(item('Make a word that means it already happened: root-play+suf-ed, root-jump+suf-ed.'), board)).toBeNull();
    expect(askableBuildItem(item('Make a word with suf-ed.'), board)).toBeNull();
  });
});
