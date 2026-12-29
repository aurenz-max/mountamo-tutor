import { describe, expect, it } from 'vitest';
import { poseTask, taskLine } from './contract';

describe('a teaching stretch is never a line to say', () => {
  it('keeps a graded task as the exact line, and never a teaching direction (excavator lesson, 2026-12-27)', () => {
    expect(taskLine({ task: 'Tap the bucket.', workspace: { progression: 'observer' } })).toEqual({ say: 'Tap the bucket.' });
    const teach = { task: 'Teach At the Worksite from the picture.', workspace: { progression: 'observer', teaching: true } };
    expect(taskLine(teach)).toEqual({});
    expect(poseTask(teach)).not.toContain(teach.task);
    expect(poseTask(teach)).toContain('Never say what you are about to do');
  });
});

describe('the same ask again', () => {
  const again = (task: string) => taskLine({ task, workspace: { progression: 'observer' } }, { task }).say;
  it('is said short, and never loses what is asked', () => {
    expect(again('Count the stars. Your turn. How many stars?')).toBe('How many stars?');
    expect(again('Find the letter S. Your turn. Tap it in the boxes.')).toBe('Find the letter S.');
    expect(again('Look at the big letter. Your turn. Tap the little letter that is the same letter.')).toBe('Tap the little letter that is the same letter.');
    expect(again('Say each picture to yourself. Post it in the box of its first sound.')).toBe('Say each picture to yourself. Post it in the box of its first sound.');
  });
});
