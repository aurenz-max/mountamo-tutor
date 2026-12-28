import { describe, expect, it } from 'vitest';
import type { ConceptCardData } from '../../types';
import { preReaderFaces, readerFaces } from './cardFaces';

const cards = (...rows: [string, string][]) => rows.map(([title, cardEmoji]) => ({ title, cardEmoji }) as ConceptCardData);
const faces = (list: ConceptCardData[]) => list.map(c => [c.title, c.cardEmoji]);

describe('preReaderFaces', () => {
  it('shows the library drawing of the card\'s own name, not the model\'s near miss', () => {
    expect(faces(preReaderFaces(cards(['Excavator', '🏗️'], ['Dump Truck', '🚚']), true))).toEqual([['Excavator', ':excavator'], ['Dump Truck', ':dump-truck']]);
  });
  it('drops a card with no picture of its own while two others remain', () => {
    expect(faces(preReaderFaces(cards(['Excavator', '🏗️'], ['Trencher', 'none'], ['Dump Truck', '🚚']), true)).map(f => f[0])).toEqual(['Excavator', 'Dump Truck']);
    expect(faces(preReaderFaces(cards(['Excavator', '🏗️'], ['Trencher', 'none']), true))[1]).toEqual(['Trencher', '⭐']);
  });
  it('leaves a reader\'s cards alone', () => {
    const given = cards(['Excavator', '🏗️']);
    expect(preReaderFaces(given, false)).toEqual(given);
  });
});

describe('a card about a part of the lesson\'s thing (Chris, 12-28)', () => {
  it('shows that thing\'s own part, not the library\'s arm or wheel', () => {
    expect(faces(preReaderFaces(cards(['Arm', '💪'], ['Tracks', '🛞'], ['Bucket', '🪣']), true, ['excavator']))).toEqual([['Arm', ':excavator/arm'], ['Tracks', ':excavator/tracks'], ['Bucket', ':excavator/bucket']]);
  });
  it('keeps the whole drawing for the thing itself and for another thing', () => {
    expect(faces(preReaderFaces(cards(['Excavator', '🏗️'], ['Dump Truck', '🚚'], ['Cab', '🚕']), true, ['excavator']))).toEqual([['Excavator', ':excavator'], ['Dump Truck', ':dump-truck'], ['Cab', ':excavator/cab']]);
  });
  it('never shows one part on two cards', () => {
    expect(faces(preReaderFaces(cards(['Bucket', '🪣'], ['Bucket teeth', '🦷'], ['Boom', '💥']), true, ['excavator'])).map(f => f[1])).toEqual([':excavator/bucket', '🦷', ':excavator/boom']);
  });
  it('reaches a reader\'s card too, and leaves the others their own picture', () => {
    expect(readerFaces(cards(['Hydraulic arm', ''], ['Diesel power', '']), ['excavator']).map(c => c.cardEmoji)).toEqual([':excavator/arm', '']);
  });
});
