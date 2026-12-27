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
