import { describe, expect, it } from 'vitest';
import { blockTools, buildBlock, type BlockContext } from './blocks';
import { libraryMenu } from './library';
import { buildAgentSystemPrompt } from './agent-prompt';
import type { DiagramBlockData, HeroImageBlockData, ProseBlockData } from '../../../primitives/visual-primitives/core/deep-dive/types';

const common = { label: 'Parts', tutoringBrief: 'Look.', transitionCue: 'Next.', section: 1, ideas: ['1.1'] };
const digging: BlockContext = { evalMode: 'apply', preReader: false, grade: 3, library: libraryMenu(['Excavators and backhoes']) };
const none: BlockContext = { evalMode: 'apply', preReader: false, grade: 3, library: libraryMenu(['The American Revolution']) };

describe('a deep dive shows only our library drawings (Chris, 12-28: "image library only please")', () => {
  it('offers the drawings the lesson names, with their parts', () => {
    expect(digging.library!.map(t => t.id)).toEqual(['excavator', 'backhoe']);
    expect(digging.library![0].parts.parts).toContain('Bucket');
    expect(none.library).toEqual([]);
  });

  it('puts the library drawing in a hero image and a prose figure, and refuses one not on the menu', () => {
    const hero = buildBlock('hero-image', { ...common, thing: 'excavator', caption: 'A digger.', altText: 'An excavator.' }, digging) as HeroImageBlockData;
    expect(hero.imageBase64).toMatch(/^\/views\/excavator-whole-/);
    expect(buildBlock('hero-image', { ...common, thing: 'sea-otter', caption: 'x', altText: 'x' }, digging)).toMatchObject({ error: expect.stringMatching(/Pictures/) });
    const prose = buildBlock('prose', { ...common, paragraphs: ['It digs.'], figureThing: 'backhoe', figureCaption: 'A backhoe.' }, digging) as ProseBlockData;
    expect(prose.figure?.imageBase64).toMatch(/backhoe/);
  });

  it('places a diagram\'s labels from the drawing\'s own parts', () => {
    const d = buildBlock('diagram', { ...common, thing: 'excavator', view: 'parts', caption: 'c', altText: 'a', learningObjective: 'o',
      labels: ['Boom', 'Arm', 'Bucket', 'Tracks'].map(text => ({ text, description: `The ${text}.` })) }, digging) as DiagramBlockData;
    expect(d.imageBase64).toMatch(/^\/views\/excavator-whole-/);
    expect(d.svg).toBeUndefined();
    expect(d.labels.every(l => l.position && l.position.x > 0 && l.position.y > 0)).toBe(true);
    expect(buildBlock('diagram', { ...common, thing: 'excavator', view: 'parts', caption: 'c', altText: 'a', learningObjective: 'o',
      labels: ['Boom', 'Arm', 'Wheels'].map(text => ({ text, description: 'x' })) }, digging)).toMatchObject({ error: expect.stringMatching(/no part named "Wheels"/) });
  });

  it('refuses every painted picture and every drawing of the author\'s own', () => {
    for (const [type, args] of [
      ['hero-image', { imagePrompt: 'an excavator' }], ['diagram', { svg: '<svg viewBox="0 0 4 3"></svg>' }], ['prose', { paragraphs: ['x'], figurePrompt: 'a digger' }],
      ['figure', { svg: '<svg viewBox="0 0 4 3"><rect/></svg>', caption: 'x', altText: 'x' }],
      ['figure', { display: JSON.stringify({ kind: 'system', title: 'A lever', parts: [{ id: 'a', label: 'Push', value: 1, min: 0, max: 5, step: 1 }], rules: [], scene: '<svg viewBox="0 0 4 3"></svg>' }), caption: 'x', altText: 'x' }],
    ] as const) expect(buildBlock(type, { ...common, ...args }, digging)).toMatchObject({ error: expect.stringMatching(/library/) });
  });

  it('without our drawing, a hero or figure is the stored picture of the thing (backup), and a diagram is not offered', () => {
    const names = (c: BlockContext) => blockTools(c).map(t => t.name);
    expect(names(none)).toContain('write_hero_image');
    expect(names(none)).not.toContain('write_diagram');
    const otter = buildBlock('hero-image', { ...common, pictureWord: 'Sea otters', caption: 'x', altText: 'x' }, none) as HeroImageBlockData;
    expect(otter).toMatchObject({ imageBase64: '', pictureWord: 'sea otters' });
    // A name we have drawn gives our drawing, never the stored backup.
    expect((buildBlock('hero-image', { ...common, pictureWord: 'excavator', caption: 'x', altText: 'x' }, none) as HeroImageBlockData).imageBase64).toMatch(/^\/views\/excavator-whole-/);
    expect(buildBlock('hero-image', { ...common, pictureWord: 'a sea otter floating on its back in the bay', caption: 'x', altText: 'x' }, none)).toMatchObject({ error: expect.stringMatching(/plain name/) });
    const prose = buildBlock('prose', { ...common, paragraphs: ['Otters float.'], figureWord: 'sea otter' }, none) as { figure?: { pictureWord?: string } };
    expect(prose.figure?.pictureWord).toBe('sea otter');
  });

  it('offers every picture tool when the library has the lesson\'s thing, and never a drawing tool', () => {
    const names = (c: BlockContext) => blockTools(c).map(t => t.name);
    expect(names(digging)).toEqual(expect.arrayContaining(['write_hero_image', 'write_diagram', 'write_figure']));
    const params = JSON.stringify(blockTools(digging));
    expect(params).not.toMatch(/"svg"|imagePrompt|figurePrompt/);
  });

  it('tells the author which drawings it has', () => {
    const prompt = buildAgentSystemPrompt({ topic: 'Excavators', gradeLevel: 'grade 3 student', preReader: false, scopeSection: '', shapes: [], softDeadlineSeconds: 60, drawers: [], displays: [], library: digging.library! });
    expect(prompt).toMatch(/- excavator: .*Parts: .*Bucket/);
    expect(prompt).not.toMatch(/image model|with svg|imagePrompt|figurePrompt/i);
  });
});
