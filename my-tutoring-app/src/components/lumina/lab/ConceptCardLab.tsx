'use client';
import ConceptCardGrid from '@/components/lumina/primitives/ConceptCardGrid';
import type { ConceptCardData } from '@/components/lumina/types';
import { LuminaAIProvider } from '@/contexts/LuminaAIContext';

const card = (grade: string, title: string, definition: string, curiosityNote: string, cardEmoji: string,
  elements: Array<[string, string]>, themeColor: string): ConceptCardData => ({
  title, subheading: '', definition, originStory: '', curiosityNote, cardEmoji, themeColor, gradeLevel: grade,
  conceptElements: elements.map(([label, detail], i) => ({ label, detail, type: i === 0 ? 'primary' : 'secondary' })),
  timelineContext: 'Simple machines', visualPrompt: `a ${title.toLowerCase()} at work`,
});

const pre: ConceptCardData[] = [
  card('K', 'Cow', 'A cow says moo and gives us milk.', 'A cow has four tummies!', '🐄', [['Spots', 'Many cows have black and white spots.']], '#22d3ee'),
  card('K', 'Pig', 'A pig rolls in the mud to stay cool.', 'A pig can learn its name.', '🐖', [['Snout', 'A pig digs with its nose.']], '#f472b6'),
  card('K', 'Hen', 'A hen lays eggs in a nest.', 'A hen talks to her chicks before they hatch.', '🐔', [['Feathers', 'Soft feathers keep the eggs warm.']], '#facc15'),
];
const g3: ConceptCardData[] = [
  card('3', 'Lever', 'A lever is a bar that turns on a point and helps lift a heavy load.', 'A seesaw is a lever you can ride.', '', [['Fulcrum', 'The point the bar turns on.'], ['Load', 'The thing being lifted.']], '#22d3ee'),
  card('3', 'Pulley', 'A pulley is a wheel with a rope that changes the direction of a pull.', 'Flagpoles use a pulley to raise the flag.', '', [['Wheel', 'Turns as the rope moves.'], ['Rope', 'You pull down on it.']], '#a78bfa'),
  card('3', 'Ramp', 'A ramp is a slope that lets you raise a load with a smaller push over a longer way.', 'The pyramids may have been built with ramps.', '', [['Slope', 'A gentle slope needs less push.']], '#34d399'),
];

/** Try the concept card grid without a lesson: /lumina/lab/concept-cards (grade 3) and ?pre (kindergarten). */
export default function ConceptCardLab() {
  const cards = typeof window !== 'undefined' && window.location.search.includes('pre') ? pre : g3;
  return <div className="py-8 px-4"><LuminaAIProvider><ConceptCardGrid data={{ cards }} instanceId="lab" /></LuminaAIProvider></div>;
}
