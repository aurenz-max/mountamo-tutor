/** What a pretend child's counting lesson showed (2026-12-29), held in the shared parts so it stays fixed for every activity. */
import { describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
import { taskLine } from '../../components/live-activity/runtime/contract';
import { tapLine, waitingBoard } from './beta/board';
import { givesAnswer } from './director';
import { onePiece, PIECE_ITEMS } from './lessonActivities';

const task = (say: string) => ({ task: say, workspace: { progression: 'observer' } });

describe('a counting lesson', () => {
  it('counts along with taps on the opening board', () => {
    const board = waitingBoard('Counting from 5 to 10', []);
    expect(board.show).toBe('count');
    expect(tapLine(board, '1')).toBe('One!');
    expect(tapLine(board, '5')).toMatch(/^Five! You counted five \w+!$/);
  });
  it('helps before it tells the answer', () => {
    const q = { task: 'Count the stars. How many stars?', expectedAnswer: '"five". Counting aloud and ending on five is that answer.' };
    expect(givesAnswer("That's okay! There are five stars.", q)).toBe(true);
    expect(givesAnswer('Not quite. There are Five.', q)).toBe(true);
    expect(givesAnswer("That's okay! Touch each star and count with me.", q)).toBe(false);
    expect(givesAnswer('Yes! There are five stars.', q)).toBe(false);
    expect(givesAnswer('Not quite. There are five stars.', { ...q, last: true })).toBe(false);
    expect(givesAnswer('Not quite. Look at a star.', { task: 'What letter is this?', expectedAnswer: '"A"' })).toBe(false);
    expect(givesAnswer('Not quite. It says sss.', { task: 'What sound does the letter "s" make?', expectedAnswer: '"sss". It is held.' })).toBe(true);
  });
  it('says only the question when the next one is asked in the same words', () => {
    const stars = task('Count the stars. Your turn. How many stars?');
    expect(taskLine(stars, stars).say).toBe('How many stars?');
    expect(taskLine(stars, task('Count the ducks. How many ducks?')).say).toBe(stars.task);
    expect(taskLine(task('Tap the star.'), task('Tap the star.')).say).toBe('Tap the star.');
  });
  it('is a few problems, still from the first to the last', () => {
    const data = { title: 't', challenges: [5, 6, 7, 8, 9, 10, 8].map((count, i) => ({ id: `c${i + 1}`, count })) };
    const cut = onePiece(data).challenges;
    expect(cut).toHaveLength(PIECE_ITEMS);
    expect(new Set(cut.map(c => c.id)).size).toBe(PIECE_ITEMS);
    expect([cut[0].id, cut.at(-1)!.id]).toEqual(['c1', 'c7']);
    expect(onePiece({ cards: [1] })).toEqual({ cards: [1] });
  });
});
