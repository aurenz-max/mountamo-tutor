import { describe, expect, it } from 'vitest';
import type { ConceptCardData } from '../../types';
import { preReaderFaces } from './cardFaces';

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
