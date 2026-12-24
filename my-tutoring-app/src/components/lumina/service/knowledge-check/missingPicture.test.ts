import { describe, expect, it } from 'vitest';
import { drawsWithEmoji, missingPictureReasons } from './missingPicture';

const mc = (question: string, extra: object = {}) => ({ type: 'multiple_choice', question, options: [], ...extra }) as any;

describe('missingPictureReasons', () => {
  it('flags questions that point at a picture nobody drew (excavator quizzes, 2026-12-24)', () => {
    for (const q of [
      'Look at the excavator picture. The [blank_1] scoops the soil.',
      'At a building site, which picture shows the bucket at the end of the arm?',
      'Which scene shows the part that helps an excavator move steadily?',
      '[Picture 1: a whole excavator] [Picture 2: a dump truck] Which is the excavator?',
      'What is the part marked in the diagram?',
    ]) expect(missingPictureReasons(mc(q)), q).toHaveLength(1);
    expect(missingPictureReasons({ type: 'matching_activity', prompt: 'Look at the excavator picture. Match each part.' } as any)).toHaveLength(1);
  });

  it('passes word questions, word cards, and problems that do show something', () => {
    for (const q of [
      'Which part does the driver sit in?',
      'Mia painted a picture of a truck. Which word is the noun?',
      'Why do authors add pictures to a book?',
    ]) expect(missingPictureReasons(mc(q)), q).toEqual([]);
    expect(missingPictureReasons({ type: 'sequencing_activity', instruction: 'Put the picture cards in order.' } as any)).toEqual([]);
    expect(missingPictureReasons(mc('Look at the picture. Which coin is it?', { visual: { type: 'object-collection' } }))).toEqual([]);
  });

  it('knows when the question draws its own picture in emoji', () => {
    expect(drawsWithEmoji(mc('Which picture has three apples? \u{1F34E}\u{1F34E}\u{1F34E}'))).toBe(true);
    expect(drawsWithEmoji(mc('Look at the picture.'))).toBe(false);
  });
});
