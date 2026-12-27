import { expect, it } from 'vitest';
import { checkCard, keepSafeLines, lineFault, validCardRequest, type PlayCardRequest } from './playCard';

const REQUEST: PlayCardRequest = {
  games: [{ id: 'more-fish', title: 'More Fish', skill: 'More and fewer', before: true, record: ['Finds which has more (number:more): 1 of 2 right first time'],
    tries: [{ ref: 't1', on: '2026-12-22', game: 'More Fish', about: ['number:more', 'game:more-fish'], right: 'no', gave: 'the purple tank' }],
    problems: [{ id: 'canvas-1', ask: 'Feed the tank that has more fish.', shown: '{"fed":"none"}', about: ['number:more', 'game:more-fish'] },
      { id: 'canvas-2', ask: 'Big fish, little fish. Which tank has more fish?', shown: '{}', about: ['number:more', 'game:more-fish'] }] }],
  lately: ['2026-12-22 Fish Day: 5 minutes, finished.'],
  next: ['Numbers and shapes: Who Has More?'],
};

it('lets a short step through, and stops one that praises, judges, points or gives a number, letter or answer word away', () => {
  const ask = 'Feed the tank that has more fish.', secret = [{ fed: 'orange' }, { n: 4, colour: 'orange' }];
  expect(lineFault('Touch each fish and count out loud.', ask, secret)).toBeNull();
  expect(lineFault("Let's look at every tank before you pick.", ask, secret)).toBeNull();
  expect(lineFault('Say the first sound slowly.', 'What sound does sun start with?', [])).toBeNull();
  expect(lineFault('Move one ball at a time, counting each as it goes in.', ask, [])).toBeNull();
  expect(lineFault('Look at every signpost and find the one that looks just like this.', ask, [])).toBeNull();
  expect(lineFault("Look at what's inside first, then count each ball you add.", ask, [])).toBeNull();
  expect(lineFault('Put one ball in.', ask, [])).toBe('says "one"');
  expect(lineFault('Look at the first tank.', ask, [])).toBe('says "first"');
  // A word of the answer side that is also on the screen before it is solved, or in the game's name, is the tutor's to say.
  expect(lineFault('Touch each ball as you count.', 'Fill the rocket.', [{ goal: 'exactly 3 balls' }])).toBe('says "ball", which the ask does not');
  expect(lineFault('Touch each ball as you count.', 'Fill the rocket.', [{ goal: 'exactly 3 balls' }], [{ ballsIn: 0 }])).toBeNull();
  expect(lineFault('Think of a hat.', 'Which picture rhymes with cat?', ['hat'], ['Rhyme Pairs', { cards: 'hidden' }])).toMatch(/hat/);
  expect(lineFault('Good try! Count again.', ask, secret)).toBe('praises');
  expect(lineFault('That answer is wrong.', ask, secret)).toMatch(/answer/);
  expect(lineFault('Look at the left tank.', ask, secret)).toBe('says "left"');
  expect(lineFault('Count to four.', ask, secret)).toBe('says "four"');
  expect(lineFault('Count to 4.', ask, secret)).toBe('says "4"');
  expect(lineFault('Find the orange fish.', ask, secret)).toBe('says "orange"');
  expect(lineFault('Look for the S.', 'Which letter does sun start with?', [])).toBe('says the letter s');
  expect(lineFault('Think of a hat.', 'Which picture rhymes with cat?', [{ rhyme: 'hat' }])).toBe('says "hat", which the ask does not');
  expect(lineFault('Touch each fish in every tank and count them all out loud, slowly, then look again.', ask, [])).toBe('too long');
});

it('keeps lines for problems that exist, cites only real tries, and marks a game with no tries as from the plan', () => {
  const { card, dropped } = checkCard({ games: [
    { game: 'more-fish', watch: 'She picked the tank with bigger fish once (t1).', refs: ['t1', 't9'], lines: [
      { problem: 'canvas-1', say: 'Touch each fish and count out loud.' }, { problem: 'canvas-1', say: 'Count each tank.' },
      { problem: 'canvas-2', say: 'Great! The big ones.' }, { problem: 'canvas-9', say: 'Count.' }] },
    { game: 'made-up', watch: 'x', refs: [], lines: [] }], ahead: 'Who Has More is next.' }, REQUEST);
  expect(card).toEqual({ games: [{ game: 'more-fish', watch: 'She picked the tank with bigger fish once (t1).', from: 'results',
    lines: [{ problem: 'canvas-1', say: 'Touch each fish and count out loud.' }] }], ahead: 'Who Has More is next.' });
  expect(dropped).toHaveLength(4);
  expect(checkCard({ games: [{ game: 'more-fish', watch: 'New to this.', refs: ['t9'], lines: [] }] }, REQUEST).card.games[0].from).toBe('plan');
  expect(checkCard({} as never, REQUEST).card).toEqual({ games: [] });
});

it('the browser drops a line that holds a word of its own problem\'s answer', () => {
  const card = { games: [{ game: 'g', watch: '', from: 'plan' as const, lines: [{ problem: 'p1', say: 'Think about the hat.' }, { problem: 'p2', say: 'Say each word out loud.' }] }] };
  const kept = keepSafeLines(card, (_g, id) => ({ ask: 'Which picture rhymes with cat?', secret: [id === 'p1' ? 'hat' : 'log'] }));
  expect(kept.games[0].lines.map(l => l.problem)).toEqual(['p2']);
});

it('takes only a session of the right shape', () => {
  expect(validCardRequest(REQUEST)).toBe(true);
  expect(validCardRequest({ ...REQUEST, games: [] })).toBe(false);
  expect(validCardRequest({ ...REQUEST, lately: ['x'.repeat(401)] })).toBe(false);
  expect(validCardRequest({ ...REQUEST, games: [{ ...REQUEST.games[0], problems: [] }] })).toBe(false);
});
