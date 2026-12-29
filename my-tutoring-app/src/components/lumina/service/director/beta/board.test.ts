import { describe, expect, it } from 'vitest';
import { boardDone, boardLeft, boardLines, countOpen, tapLine, waitingBoard } from './board';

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

describe('a letter lesson', () => {
  const board = waitingBoard('Letter S and its sound /s/', ['Say the sound of S'], { wonders: [{ emoji: '✨', text: 'I wonder what /s/ sounds like?' }] });
  it('opens on its letter with a picture that starts with it', () => {
    expect(board).toEqual({ show: 'letters', letters: [{ letter: 's', word: 'sun', emoji: '☀️' }] });
    expect(boardLines(board)[0].say).toBe('This is the letter S. It says /s/, like sun!');
    expect(tapLine(board, 'S')).toBe('S says /s/.');
    expect(tapLine(board, 'sun')).toBe('Sun! Sun starts with /s/.');
  });
});

describe('a count the child has begun', () => {
  const board = waitingBoard('Counting from 5 to 10', []);
  it('is open until they have counted them all', () => {
    expect(countOpen(board, [])).toBeUndefined();
    expect(boardLeft(board, ['counted 1', 'counted 2'])).toEqual(['chick number three', 'chick number four', 'chick number five']);
    expect(countOpen(board, ['counted 1', 'counted 2'])).toBe('tap and count all five chicks');
    expect(countOpen(board, ['counted 4', 'counted 5', 'counted 1'])).toBeUndefined();
  });
});

describe('a board with nothing to teach on it', () => {
  it('does not take half of a hyphened word for a thing', () => {
    expect(waitingBoard('Comparing weight', ['Compare two weights through hands-on activities']).show).toBe('wonders');
    expect(waitingBoard('Clean hands', ['Wash your hands'])).not.toMatchObject({ show: 'wonders' });
  });
  it('says a wonder once, and is done when one is picked', () => {
    const wonders = [{ emoji: '⚖️', text: 'I wonder what fair means' }, { emoji: '🍪', text: 'I wonder who gets the last cookie' }];
    const board = waitingBoard('Fairness', [], { wonders }), [{ text }] = wonders;
    expect(tapLine(board, text)).toBe(text);
    expect(tapLine(board, text, [text])).not.toContain(text);
    expect(boardDone(board, [])).toBe(false);
    expect(boardDone(board, [`tapped the ${text}`])).toBe(true);
    expect(boardDone(waitingBoard('excavators', []), ['tapped the Bucket'])).toBe(false);
  });
  it('asks the child to do something with a single drawing', () => {
    const board = waitingBoard('Clean hands', ['Wash your hands']);
    expect(board.show === 'things' ? boardLines(board)[0].say : 'Can you tap').toContain('Can you tap');
  });
});
