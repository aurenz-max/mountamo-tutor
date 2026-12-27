// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { lessonParts, requestLessonGoTo, LESSON_GO_TO_EVENT } from './lessonMap';

describe('lesson map', () => {
  it('names the parts of each kind of activity from its data', () => {
    expect(lessonParts({ title: 'Trucks', sections: [{ heading: 'The arms', ideas: [] }, { heading: 'The hopper', ideas: [] }] }))
      .toEqual(['The arms', 'The hopper']);
    expect(lessonParts({ diagram: { description: 'x' }, concepts: [{ id: 'a', name: 'Fulcrum' }, { id: 'b', name: 'Load' }] }))
      .toEqual(['Fulcrum', 'Load']);
    expect(lessonParts({ panels: [{ label: 'Factory' }, { label: 'Warehouse' }] })).toEqual(['Factory', 'Warehouse']);
    expect(lessonParts({ steps: [{ stepNumber: 1, title: 'Grab' }, { stepNumber: 2, title: 'Lift' }], summary: { text: '' } }))
      .toEqual(['Grab', 'Lift']);
  });

  it('finds a nested list, skips debug data, and gives nothing when nothing is named', () => {
    expect(lessonParts({ agentDebug: { calls: [{ name: 'a' }, { name: 'b' }] }, body: { items: [{ label: 'One' }, { label: 'Two' }] } }))
      .toEqual(['One', 'Two']);
    expect(lessonParts({ problems: [{ question: 'q1' }, { question: 'q2' }] })).toEqual([]);
    expect(lessonParts(null)).toEqual([]);
    expect(lessonParts({ items: Array.from({ length: 20 }, (_, i) => ({ name: `n${i}` })) })).toHaveLength(8);
  });

  it('asks the mounted layout to move', () => {
    const seen = vi.fn();
    const on = (e: Event) => seen((e as CustomEvent).detail);
    window.addEventListener(LESSON_GO_TO_EVENT, on);
    requestLessonGoTo('dive-1');
    window.removeEventListener(LESSON_GO_TO_EVENT, on);
    expect(seen).toHaveBeenCalledWith({ instanceId: 'dive-1' });
  });
});
