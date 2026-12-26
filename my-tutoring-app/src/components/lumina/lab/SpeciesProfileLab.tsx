'use client';
import SpeciesProfile, { type SpeciesProfileData } from '@/components/lumina/primitives/biology-primitives/SpeciesProfile';
import { LuminaAIProvider } from '@/contexts/LuminaAIContext';

// No imageUrl and no imagePrompt: the act shows the library drawing, and nothing here can ask for an image to be made.
const g4: SpeciesProfileData = {
  commonName: 'African Elephant',
  scientificName: 'Loxodonta africana',
  nameMeaning: 'Elephant of Africa',
  gradeBand: '3-5',
  category: 'mammal',
  physicalStats: {
    height: '3 to 4 meters tall at the shoulder',
    heightComparison: 'Taller than a basketball hoop',
    weight: '4,000 to 7,000 kilograms',
    weightComparison: 'As heavy as five cars',
  },
  diet: { type: 'herbivore', description: 'Eats grass, leaves, bark and fruit for up to 16 hours a day.', primaryFood: ['Grass', 'Leaves', 'Bark', 'Fruit'] },
  habitat: { location: 'Africa', environment: 'Savannas, grasslands and forests' },
  taxonomy: { kingdom: 'Animalia', phylum: 'Chordata', class: 'Mammalia', order: 'Proboscidea', family: 'Elephantidae' },
  interestingFacts: [
    { title: 'A nose that grabs', description: 'Its trunk has about 40,000 muscles and can pick up a single peanut.' },
    { title: 'Big ears, cool body', description: 'Flapping its huge ears helps an elephant cool down on hot days.' },
  ],
  biologicalNiche: 'Opens paths and water holes that many other animals use.',
};
const pre: SpeciesProfileData = {
  commonName: 'Elephant',
  scientificName: 'Loxodonta africana',
  gradeBand: 'K-2',
  category: 'mammal',
  physicalStats: {
    height: 'about as tall as two grown-ups',
    heightComparison: 'Taller than a basketball hoop',
    weight: 'heavier than five cars',
  },
  diet: { type: 'herbivore', description: 'It eats grass, leaves and fruit all day long.' },
  habitat: { environment: 'Hot grassy places with trees' },
  interestingFacts: [
    { title: 'A nose that grabs', description: 'It can pick up one peanut with its long nose.' },
  ],
};

/** Try Size it up without a lesson: /lumina/lab/species-profile (grade 3-5) and ?pre (K-2, the tutor asks). */
export default function SpeciesProfileLab() {
  const which = typeof window !== 'undefined' && window.location.search.includes('pre') ? pre : g4;
  return <div className="py-8"><LuminaAIProvider><SpeciesProfile data={{ ...which, instanceId: 'lab-species' }} /></LuminaAIProvider></div>;
}
