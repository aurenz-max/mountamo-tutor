import { afterEach, describe, expect, it } from 'vitest';
import { drawnSet, drawnThingNamed, drawnThingsNamed, lessonPart, setLessonThings } from './things';

afterEach(() => setLessonThings([]));

describe('a label that says only the part', () => {
  it('is the lesson\'s own machine\'s part (Chris, 12-28)', () => {
    expect(drawnThingNamed('Bucket')?.id).toBe('bucket');
    setLessonThings(['excavator']);
    expect(drawnThingNamed('Bucket')?.id).toBe('excavator/bucket');
    expect(drawnThingsNamed(['Bucket', 'Tracks'])?.map(t => t.id)).toEqual(['excavator/bucket', 'excavator/tracks']);
    const set = drawnSet(['🪣', '🦾', '🚕'], ['Bucket', 'Arm', 'Cab']);
    expect(['🪣', '🦾', '🚕'].map(e => set?.get(e)?.id)).toEqual(['excavator/bucket', 'excavator/arm', 'excavator/cab']);
  });
  it('is nothing outside such a lesson, for the lesson\'s own thing, or for a sentence', () => {
    expect(lessonPart('Bucket')).toBeNull();
    setLessonThings(['excavator', 'bucket']);
    expect(lessonPart('Bucket')).toBeNull();
    expect(lessonPart('Excavator')).toBeNull();
    expect(lessonPart('The driver sits in the cab')).toBeNull();
    expect(lessonPart(undefined)).toBeNull();
  });
  it('keeps all or none, and never shows one picture for two things', () => {
    setLessonThings(['excavator']);
    expect(drawnSet(['🪣', '🫥'], ['Bucket', 'Nothing drawn'])).toBeNull();
    expect(drawnSet(['🪣', '🪣'], ['Bucket', 'Pail'])).toBeNull();
    expect(drawnSet(['🪣', '🪣'], ['Bucket', 'Bucket'])?.size).toBe(1);
    expect(drawnSet(['🪣'])?.get('🪣')?.id).toBe('bucket');
  });
});
