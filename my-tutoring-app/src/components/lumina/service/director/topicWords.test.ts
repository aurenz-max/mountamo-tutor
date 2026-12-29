import { describe, expect, it } from 'vitest';
import { doneLine, helloLine } from './topicWords';

const STANDARD = 'Match and name basic 2D shapes (circles, squares, triangles, rectangles) regardless of size, color, or orientation';
describe('what Pip calls the lesson', () => {
  it('says a plain topic as it is', () => {
    expect(helloLine('the letter S', 'We will find S.')).toBe("Hi, I'm Pip! Today we're learning about the letter S.");
    expect(doneLine('excavators')).toBe('You did it! Today we learned about excavators.');
  });
  // She read the kindergarten standard out word for word, first and last (2026-12-29).
  it('never reads a standard out', () => {
    expect(helloLine(STANDARD, 'We will match and name circles and squares')).toBe("Hi, I'm Pip! We will match and name circles and squares.");
    for (const topic of [STANDARD, 'Blend and segment sounds', 'Counting objects to 20 (one-to-one)']) {
      expect(helloLine(topic)).not.toContain(topic);
      expect(doneLine(topic)).not.toContain(topic);
    }
  });
});
