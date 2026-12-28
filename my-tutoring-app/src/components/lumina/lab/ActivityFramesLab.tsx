'use client';
/**
 * Activities as a directed tutor session shows them (the tutor-ready contract), with Pip's lines as captions:
 * /lumina/lab/activity-frames?which=compare (the excavator lesson's comparison) or ?which=cards (farm animal cards).
 */
import excavator from '../../../../qa/director/excavator-package.json';
import { ComparisonPanel } from '../primitives/ComparisonPanel';
import ConceptCardGrid from '../primitives/ConceptCardGrid';
import type { ComparisonData, ConceptCardData } from '../types';
import { LuminaAIProvider } from '@/contexts/LuminaAIContext';
import { EvaluationProvider } from '../evaluation/contexts/EvaluationContext';
import { StandInVoice } from './TutorSessionLab';

const animal = (title: string, definition: string, curiosityNote: string, cardEmoji: string): ConceptCardData => ({
  title, subheading: '', definition, originStory: '', curiosityNote, cardEmoji, themeColor: '#22d3ee', gradeLevel: 'K',
  conceptElements: [], timelineContext: 'Farm animals', visualPrompt: `a ${title.toLowerCase()} on a farm`,
});
const cards = [
  animal('Cow', 'A cow says moo and gives us milk.', 'A cow has four tummies!', '🐄'),
  animal('Pig', 'A pig rolls in the mud to stay cool.', 'A pig can learn its name.', '🐖'),
  animal('Hen', 'A hen lays eggs in a nest.', 'A hen talks to her chicks before they hatch.', '🐔'),
];

export default function ActivityFramesLab() {
  const which = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('which') : null;
  const compare = (excavator.components as Array<{ instanceId: string; data: unknown }>).find(c => c.instanceId === 'obj2-compare-digging')!.data as ComparisonData;
  return (
    <LuminaAIProvider>
      <EvaluationProvider sessionId="lab" exhibitId="frames" topic="Excavators and Backhoes" gradeLevel="kindergarten" localOnly>
        <StandInVoice>
          <div className="mx-auto max-w-5xl p-6" data-lab-frames>
            {which === 'cards'
              ? <ConceptCardGrid data={{ cards }} instanceId="lab-cards" />
              : <ComparisonPanel data={{ ...compare, gradeLevel: 'kindergarten' } as ComparisonData} />}
          </div>
        </StandInVoice>
      </EvaluationProvider>
    </LuminaAIProvider>
  );
}
