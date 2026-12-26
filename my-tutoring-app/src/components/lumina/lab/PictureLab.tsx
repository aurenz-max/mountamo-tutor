'use client';

/**
 * The library-first pictures (PRINCIPLES.md 8) in the activities that show one named thing. Each pair is a thing the
 * library has drawn, then one it has not, which keeps asking for its own picture.
 */
import React from 'react';
import { LuminaAIProvider } from '@/contexts/LuminaAIContext';
import SpeciesProfile from '../primitives/biology-primitives/SpeciesProfile';
import MachineProfile from '../primitives/visual-primitives/engineering/MachineProfile';
import OrganismCard from '../primitives/visual-primitives/biology/OrganismCard';
import ClassificationSorter from '../primitives/visual-primitives/biology/ClassificationSorter';
import FoodWebBuilder from '../primitives/visual-primitives/biology/FoodWebBuilder';
import CompareContrast from '../primitives/visual-primitives/biology/CompareContrast';
import PhaseSummaryPanel from '../components/PhaseSummaryPanel';
import { LuminaBadge, LuminaIcon } from '../ui';
import { PartPicture } from '../primitives/problem-primitives/PartPicture';
import { askableThings, partQuestions } from '../things/partQuestions';

const species = (commonName: string) => ({
  commonName, scientificName: '', imagePrompt: `a ${commonName}`, gradeBand: 'K-2', category: 'mammal',
  diet: { type: 'carnivore', description: 'Hunts seals on the sea ice.' }, habitat: { environment: 'Arctic sea ice' },
  interestingFacts: [{ title: 'Thick fur', description: 'Its fur keeps it warm in the snow.' }],
}) as never;
const machine = (machineName: string) => ({
  machineName, imagePrompt: `a ${machineName}`, gradeBand: 'K-2', category: 'construction',
  howItWorks: 'Its big blade pushes dirt and rocks out of the way.',
  quickStats: { weight: 'As heavy as 10 cars' },
}) as never;
const organism = (commonName: string, kingdom = 'Animalia') => ({
  organism: { commonName, imagePrompt: `a ${commonName}`, kingdom },
  attributes: { habitat: 'Forests', diet: 'Mice and bugs', locomotion: 'Flies', lifespan: '10 years', size: 'As big as a cat' },
  funFact: 'It can turn its head almost all the way round.', gradeBand: 'K-2', visibleFields: ['habitat', 'diet', 'locomotion'],
}) as never;

const sorter = {
  title: 'Mammal or bird?', instructions: 'Put each animal in its group.', gradeBand: 'K-2',
  categories: [{ id: 'm', label: 'Mammals', description: 'Fur, milk', parentId: null }, { id: 'b', label: 'Birds', description: 'Feathers', parentId: null }],
  items: [['Owl', 'b'], ['Bat', 'm'], ['Penguin', 'b'], ['Whale', 'm']].map(([label, c], i) => ({ id: `i${i}`, label, imagePrompt: null, hint: '', correctCategoryId: c, distractorReasoning: '' })),
} as never;
const web = {
  title: 'Who eats whom?', ecosystem: 'Meadow', gradeBand: 'K-2',
  organisms: [['Grass', 'producer', '20%', '80%'], ['Rabbit', 'primary-consumer', '45%', '55%'], ['Fox', 'secondary-consumer', '70%', '30%'], ['Owl', 'secondary-consumer', '30%', '25%']]
    .map(([name, trophicLevel, x, y], i) => ({ id: `o${i}`, name, imagePrompt: '', trophicLevel, position: { x, y } })),
  correctConnections: [{ fromId: 'o0', toId: 'o1' }, { fromId: 'o1', toId: 'o2' }, { fromId: 'o1', toId: 'o3' }],
} as never;
const compare = {
  title: 'Frog and toad', gradeBand: 'K-2', mode: 'side-by-side',
  entityA: { name: 'Lion', imagePrompt: 'a lion', attributes: [{ category: 'Body', value: 'Fur' }] },
  entityB: { name: 'Crocodile', imagePrompt: 'a crocodile', attributes: [{ category: 'Body', value: 'Scales' }] },
  sharedAttributes: [],
} as never;

export default function PictureLab() {
  return (
    <LuminaAIProvider><div className="mx-auto max-w-6xl space-y-10 p-6">
      <SpeciesProfile data={species('Polar Bear')} />
      <MachineProfile data={machine('Bulldozer')} />
      <div className="grid grid-cols-2 gap-6">
        <OrganismCard data={organism('Owl')} />
        <OrganismCard data={organism('Poison Dart Frog')} />
      </div>
      <CompareContrast data={compare} />
      <ClassificationSorter data={sorter} />
      <FoodWebBuilder data={web} />
      {/* Mode badges and the end-of-activity summary draw their pictures (LuminaIcon). */}
      <div className="flex flex-wrap gap-3 text-slate-200" data-lab="badges">
        {['🧲 Magnet test', '🚀 Rocket Builder', '🧱 Build', '🌋 Kitchen volcano', '🐸 Build Hops', '🔭 Telescope', '🧊 Solid', '🌀 Orbits'].map(t => (
          <LuminaBadge key={t} className="text-sm"><LuminaIcon text={t} /></LuminaBadge>
        ))}
      </div>
      <PhaseSummaryPanel animate={false} overallScore={83} phases={[
        { label: 'Magnet test', score: 100, attempts: 1, firstTry: true, icon: '🧲', accentColor: 'amber' },
        { label: 'Plant needs', score: 67, attempts: 3, firstTry: false, icon: '🌱', accentColor: 'emerald' },
        { label: 'Fly the trip', score: 80, attempts: 2, firstTry: false, icon: '🚁', accentColor: 'blue' },
      ]} />
      {/* Knowledge Check picture questions: one per thing, the first of its questions. */}
      <div className="grid grid-cols-3 gap-6">
        {askableThings().map(thing => {
          const q = partQuestions(thing)[0];
          return (
            <div key={thing} className="rounded-xl border border-white/10 p-3 text-slate-200" data-part-question={thing}>
              <p className="mb-2 text-sm">{q.ask}</p>
              <PartPicture thing={thing} view={q.view} options={q.parts.map((text, i) => ({ id: String.fromCharCode(65 + i), text }))} open onPick={() => {}} />
            </div>
          );
        })}
      </div>
    </div></LuminaAIProvider>
  );
}
