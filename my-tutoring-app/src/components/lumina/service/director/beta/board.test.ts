import { describe, expect, it } from 'vitest';
import { boardLines, waitingBoard } from './board';

describe('the board while an activity is made', () => {
  it('shows the lesson\'s thing with its parts, also when the topic names two things or is misspelled', () => {
    expect(waitingBoard('Excavators and backhoes', [])).toMatchObject({ show: 'parts', thing: 'excavator' });
    // Chris typed "exavators and backhoes" (12-28): the objectives spell it.
    expect(waitingBoard('exavators and backhoes', ['Point to the bucket', 'Tell excavators from backhoes'])).toMatchObject({ show: 'parts', thing: 'excavator' });
    // A bucket is a part of the excavator, not the lesson's thing.
    expect(waitingBoard('Digging machines', ['Find the bucket', 'Say what an excavator does'])).toMatchObject({ show: 'parts', thing: 'excavator' });
    expect(waitingBoard('Volcanoes', [])).toMatchObject({ show: 'parts', thing: 'volcano' });
  });
  it('counts in a counting lesson, even one about trucks', () => {
    expect(waitingBoard('Counting from 5 to 10', []).show).toBe('count');
    expect(waitingBoard('Counting trucks', []).show).toBe('count');
  });
  it('draws what a lesson talks about, and always has something', () => {
    expect(waitingBoard('Fairness', ['Take turns with a friend']).show).toBe('wonders');
    expect(waitingBoard('Kindness', ['Share an apple and a banana'])).toMatchObject({ show: 'parts' });
    expect(waitingBoard('Fairness', [], { wonders: [{ emoji: '⚖️', text: 'I wonder what fair means' }, { emoji: '🍪', text: 'I wonder who gets the last cookie' }] }))
      .toMatchObject({ show: 'wonders', wonders: [{ emoji: '⚖️' }, { emoji: '🍪' }] });
  });
  it('gives Pip lines about what is really there: two parts, then the child finds one', () => {
    const board = waitingBoard('excavators', []);
    const lines = boardLines(board);
    expect(lines[0].about).toBe(board.show === 'parts' ? board.parts[0] : '');
    expect(lines[2]).toMatchObject({ about: null, find: lines[0].about });
    for (const topic of ['Fairness', 'Counting to 5', 'Volcanoes']) expect(boardLines(waitingBoard(topic, []))[0].say).toBeTruthy();
  });
});
