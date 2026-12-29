import { expect, it } from 'vitest';
import type { StoryMapData } from './StoryMap';
import payload from '../../../components/live-activity/runtime/testing/w1-payloads/story-map.bme.json';
import { storyMapAsk, storyMapItems, storyMapWhenRight } from './storyMapWorkspace';

const data = ((payload as any).data ?? payload) as StoryMapData;
it('a child who cannot read hears the story and the names to choose from', () => {
  const [k] = storyMapItems({ ...data, gradeLevel: 'Kindergarten' }), [two] = storyMapItems({ ...data, gradeLevel: 'Grade 2' });
  expect(storyMapAsk(k)).toContain(data.passage.text.trim());
  expect(storyMapAsk(k)).not.toMatch(/\bRead\b/);
  data.elements.characters.forEach(c => expect(storyMapAsk(k)).toContain(c.name));
  expect(storyMapAsk(two)).toMatch(/^Read the story/);
});
it('the director is told the order the events go in', () => {
  const line = storyMapWhenRight({ phase: 'sequence' }, data)!;
  const inOrder = [...data.events].sort((a, b) => a.order - b.order).map(e => line.indexOf(e.text));
  expect(inOrder).toEqual([...inOrder].sort((a, b) => a - b));
  expect(inOrder[0]).toBeGreaterThan(0);
});
