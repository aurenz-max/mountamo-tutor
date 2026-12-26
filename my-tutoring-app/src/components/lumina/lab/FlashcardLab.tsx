'use client';
import FlashcardDeck from '@/components/lumina/primitives/FlashcardDeck';
import type { FlashcardDeckData } from '@/components/lumina/types';
import { LuminaAIProvider } from '@/contexts/LuminaAIContext';

const pre: FlashcardDeckData = { title: 'Farm', gradeLevel: 'K', cards: [
  { id: '1', term: 'Cow', definition: 'A cow says moo and gives us milk.', category: 'Animals', cardEmoji: '🐄' },
  { id: '2', term: 'Pig', definition: 'A pig rolls in the mud.', category: 'Animals', cardEmoji: '🐖' },
  { id: '3', term: 'Hen', definition: 'A hen lays eggs.', category: 'Animals', cardEmoji: '🐔' },
] };
const g3: FlashcardDeckData = { title: 'Simple machines', gradeLevel: '3', cards: [
  { id: 'a', term: 'Lever', definition: 'A bar that turns on a point and helps lift a load.', category: 'Machines' },
  { id: 'b', term: 'Pulley', definition: 'A wheel with a rope that changes the direction of a pull.', category: 'Machines' },
  { id: 'c', term: 'Ramp', definition: 'A slope that lets you raise a load with a smaller push over a longer way.', category: 'Machines' },
  { id: 'd', term: 'Wedge', definition: 'A thick-to-thin shape that splits things apart.', category: 'Machines' },
] };

/** Try the flashcard deck without a lesson: /lumina/lab/flashcards (grade 3) and ?pre (kindergarten). */
export default function FlashcardLab() {
  const which = typeof window !== 'undefined' && window.location.search.includes('pre') ? pre : g3;
  return <div className="py-8"><LuminaAIProvider><FlashcardDeck data={which} instanceId="lab" /></LuminaAIProvider></div>;
}
