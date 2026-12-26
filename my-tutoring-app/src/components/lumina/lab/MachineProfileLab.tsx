'use client';
import MachineProfile, { type MachineProfileData } from '@/components/lumina/primitives/visual-primitives/engineering/MachineProfile';
import { LuminaAIProvider } from '@/contexts/LuminaAIContext';

// No imageUrl and no imagePrompt: the act shows the library drawing, and nothing here can ask for an image to be made.
const g4: MachineProfileData = {
  machineName: 'Excavator',
  category: 'construction',
  era: 'Modern',
  gradeBand: '3-5',
  quickStats: {
    weight: '20 tonnes',
    powerSource: 'Diesel engine and hydraulics',
    size: '9.5 m long and 3 m tall',
    sizeComparison: 'About as long as a school bus',
    weightComparison: 'As heavy as four elephants',
  },
  howItWorks: 'A diesel engine drives a pump that pushes oil into the cylinders. The cylinders push and pull the boom, the arm and the bucket, and the cab turns all the way around on its tracks.',
  keyComponents: [
    { name: 'Boom', description: 'The long arm joined to the cab.', funAnalogy: 'Like your upper arm.' },
    { name: 'Bucket', description: 'The toothed scoop that digs.', funAnalogy: 'Like a giant cupped hand.' },
    { name: 'Tracks', description: 'Steel belts that carry it over mud.', funAnalogy: 'Like a conveyor belt you can stand on.' },
  ],
  fascinatingFacts: [{ title: 'It spins', description: 'The whole top of an excavator can turn in a full circle.' }],
};
const pre: MachineProfileData = {
  ...g4,
  gradeBand: 'K-2',
  quickStats: { size: 'About as long as a school bus', weightComparison: 'As heavy as four elephants' },
  howItWorks: 'Oil pushes the arm. The arm moves the bucket. The bucket digs.',
};

/** Try Size it up without a lesson: /lumina/lab/machine-profile (grade 3-5) and ?pre (K-2, the tutor asks). */
export default function MachineProfileLab() {
  const which = typeof window !== 'undefined' && window.location.search.includes('pre') ? pre : g4;
  return <div className="py-8"><LuminaAIProvider><MachineProfile data={{ ...which, instanceId: 'lab-machine' }} /></LuminaAIProvider></div>;
}
