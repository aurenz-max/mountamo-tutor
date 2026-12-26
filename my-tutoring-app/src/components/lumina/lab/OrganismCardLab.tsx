'use client';
import OrganismCard, { type OrganismCardData } from '@/components/lumina/primitives/visual-primitives/biology/OrganismCard';
import { LuminaAIProvider } from '@/contexts/LuminaAIContext';

// An empty imagePrompt: the card offers no "Generate Visual", so nothing here can ask for an image to be made.
const g4: OrganismCardData = {
  organism: { commonName: 'Frog', scientificName: 'Rana temporaria', imagePrompt: '', kingdom: 'Animalia' },
  attributes: {
    habitat: 'Ponds, lakes and damp meadows',
    diet: 'Insects, worms and slugs',
    locomotion: 'Hopping and swimming',
    lifespan: 'About 8 years',
    size: '6 to 9 cm long',
    bodyTemperature: 'cold-blooded',
    reproduction: 'Lays eggs in water',
  },
  funFact: 'A frog can drink water through its skin.',
  gradeBand: '3-5',
  visibleFields: ['habitat', 'diet', 'size', 'locomotion', 'lifespan', 'bodyTemperature', 'reproduction', 'funFact'],
};
const pre: OrganismCardData = {
  ...g4,
  attributes: { habitat: 'Ponds and wet grass', diet: 'Bugs and worms', locomotion: 'Hopping', lifespan: 'A few years', size: 'As big as your hand' },
  gradeBand: 'K-2',
  visibleFields: ['habitat', 'diet', 'size', 'locomotion', 'funFact'],
};

/** Try Put it home without a lesson: /lumina/lab/organism-card (grade 3-5) and ?pre (K-2, the tutor asks). */
export default function OrganismCardLab() {
  const which = typeof window !== 'undefined' && window.location.search.includes('pre') ? pre : g4;
  return <div className="py-8 max-w-3xl mx-auto"><LuminaAIProvider><OrganismCard data={{ ...which, instanceId: 'lab-organism' }} /></LuminaAIProvider></div>;
}
