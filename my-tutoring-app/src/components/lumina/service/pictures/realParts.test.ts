import { describe, expect, it } from 'vitest';
import { thingsWithParts } from '../../things/lessonThings';
import { partOfName } from '../../things/partPictures';
import { madeUpParts, realPartsRule, withRealParts } from './realParts';

const q = (question: string, ...options: string[]) => ({ question, options: options.map((text, i) => ({ id: 'ABCD'[i], text, emoji: '⭐' })), correctOptionId: 'A' });
const EXCAVATOR = ['excavator'];

describe('a question about a machine we have drawn', () => {
  it('finds the choices that are not its parts (the generated question of 12-28)', () => {
    expect(madeUpParts(q('What part of an excavator scoops dirt?', 'Bucket', 'Wheel', 'Seat'), EXCAVATOR)).toEqual(['Wheel', 'Seat']);
    expect(madeUpParts(q('What part of an excavator scoops dirt?', 'Bucket', 'Cab', 'Tracks'), EXCAVATOR)).toEqual([]);
  });
  it('finds a job pictured by a stand-in for a part (generated 12-29)', () => {
    const job = { question: 'What job does the bucket do?', correctOptionId: 'B', options: [
      { id: 'A', text: 'Moves along', emoji: '🚜' }, { id: 'B', text: 'Scoops dirt', emoji: '🪣' }, { id: 'C', text: 'Driver sits', emoji: '👷' }] };
    expect(madeUpParts(job, EXCAVATOR)).toEqual(['Scoops dirt']);
    expect(madeUpParts(withRealParts(job, EXCAVATOR)!, EXCAVATOR)).toEqual([]);
    expect(madeUpParts(job, [])).toEqual([]);
  });
  it('leaves other questions alone', () => {
    expect(madeUpParts(q('What does an excavator dig?', 'Dirt', 'Soup', 'Clouds'), EXCAVATOR)).toEqual([]);
    expect(madeUpParts(q('What does the bucket scoop?', 'Dirt', 'The arm', 'Soup'), EXCAVATOR)).toEqual([]);
    expect(madeUpParts(q('Which part does an excavator not have?', 'Wheels', 'Cab', 'Bucket'), EXCAVATOR)).toEqual([]);
    expect(madeUpParts(q('What part of an excavator scoops dirt?', 'Bucket', 'Wheel'), [])).toEqual([]);
  });
  it('is put right in code when the writer cannot', () => {
    const three = withRealParts(q('What part scoops dirt?', 'Bucket', 'Wheel', 'Tracks'), EXCAVATOR)!;
    expect(three.options.map(o => o.text)).toEqual(['Bucket', 'Tracks']);
    expect(three.correctOptionId).toBe('A');
    const ours = withRealParts(q('What part scoops dirt?', 'Bucket', 'Wheel', 'Seat'), EXCAVATOR)!;
    expect(ours.options.length).toBe(3);
    expect(madeUpParts(ours, EXCAVATOR)).toEqual([]);
    expect(ours.options.every(o => partOfName(o.emoji!)?.thing === 'excavator')).toBe(true);
    expect(ours.options.some(o => o.id === ours.correctOptionId)).toBe(true);
  });
  it('tells the writer the real parts, and says nothing in any other lesson', () => {
    expect(realPartsRule(thingsWithParts('Excavators', []))).toMatch(/Tracks.*Cab.*Bucket/);
    expect(realPartsRule(thingsWithParts('Adding to ten', []))).toBe('');
  });
});
