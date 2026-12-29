import { describe, expect, it } from 'vitest';
import type { StoryMapData } from '../../primitives/visual-primitives/literacy/StoryMap';
import payload from '../../components/live-activity/runtime/testing/w1-payloads/story-map.bme.json';
import { printProblemsOf } from '../../components/live-activity/lessonWorkspacePlan';
import { buildLearnerProfile } from './profile';
import { printProblems, readLineProblems, tellsToRead } from './printCheck';

const preReader = buildLearnerProfile({ grade: 'kindergarten' });
const reader = buildLearnerProfile({ grade: 'Grade 2' });
const data = ((payload as any).data ?? payload) as StoryMapData;

describe('tellsToRead', () => {
  it('finds a line that tells the child to read, and not one that reads to them', () => {
    expect(['Read the story.', 'Your turn! Read the story. Pick every character.', 'Now read each card.'].map(tellsToRead)).toEqual([true, true, true]);
    expect(['Listen to the story.', "I'll read it to you.", 'We read stories together.', 'Read along with me!'].map(tellsToRead)).toEqual([false, false, false, false]);
  });
});

describe('printProblems', () => {
  it('passes print that is said or drawn, and fails print alone', () => {
    expect(printProblems(preReader, 'Tap the dog.', [{ text: 'The big dog', heard: true }, { text: 'cat', picture: true }])).toEqual([]);
    expect(printProblems(preReader, 'Tap the dog.', [{ text: 'The big dog' }])).toHaveLength(1);
    expect(printProblems(reader, 'Read the story.', [{ text: 'The big dog' }])).toEqual([]);
  });
});

// The story retell lesson (2026-12-29): the story map told a kindergartner "Read the story" and printed four sentence cards.
describe('the story map, for a child who cannot read yet', () => {
  it('passes its first step, which reads the story and the choices aloud, and fails its event cards, which are print alone', () => {
    const k = printProblemsOf('story-map', { ...data, gradeLevel: 'Kindergarten' }, preReader);
    expect(k.some(p => p.startsWith('item identify'))).toBe(false);
    expect(k.some(p => p.startsWith('item sequence') && /printed things? to read/.test(p))).toBe(true);
  });
  it('fails the first step too where the content would not read it aloud ("Read the story")', () => {
    const asGrade2 = printProblemsOf('story-map', { ...data, gradeLevel: 'Grade 2' }, preReader);
    expect(asGrade2.some(p => p.startsWith('item identify') && /tells a child/.test(p))).toBe(true);
  });
  it('is fine for a child who reads', () => {
    expect(printProblemsOf('story-map', { ...data, gradeLevel: 'Grade 2' }, reader)).toEqual([]);
  });
});

describe('readLineProblems', () => {
  const child = { reads: 'not yet' as const, says: 'This child cannot read yet.' };
  it('stops Pip telling a child who cannot read to read, in any line', () => {
    expect(readLineProblems({ handOver: 'Your turn! Read the story.', right: 'Yes!' }, child)).toHaveLength(1);
    expect(readLineProblems({ taps: [{ name: 'Lily', line: 'Read her name again.' }] }, child)).toHaveLength(1);
    expect(readLineProblems({ handOver: 'Your turn! Listen, then tap.' }, child)).toEqual([]);
    expect(readLineProblems({ handOver: 'Read the story.' }, { reads: 'reads', says: '' })).toEqual([]);
  });
});

/**
 * Every saved test lesson, as a kindergartner who cannot read yet would get it. These activities still ask such a child to read
 * print; the beta leaves them out of a lesson for that child until they read it aloud or draw it. The list only shrinks.
 */
const STILL_ASK_A_PRE_READER_TO_READ = new Set(['poetry-lab', 'shape-tracer', 'story-map', 'text-structure-analyzer', 'time-sequencer', 'vehicle-comparison-lab']);
describe('saved test lessons, for a child who cannot read yet', () => {
  it('only the listed activities ask them to read print', async () => {
    const fs = await import('node:fs'), path = await import('node:path');
    const dir = path.resolve(__dirname, '../../components/live-activity/runtime/testing/w1-payloads');
    const asking = new Set<string>();
    for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
      const raw = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), id = f.split('.')[0];
      if (printProblemsOf(id, { ...(raw.data ?? raw), gradeLevel: 'Kindergarten' }, preReader).length) asking.add(id);
    }
    expect(Array.from(asking).filter(id => !STILL_ASK_A_PRE_READER_TO_READ.has(id))).toEqual([]);
  });
});
