/**
 * Play-day manifest: a preschool play day as an exhibit, built in code like the pulse check. One block per canvas, no
 * intro card and no final quiz, so the child lands on the first canvas and ends on the last.
 */
import type { ExhibitManifest, IntroBriefingData } from '../../../types';
import { enrichManifestWithLayout } from '../flattenManifest';
import type { CanvasSet } from '../../core/agent-canvas/canvasLesson';
import { PLAY_CANVASES } from './playCanvases';
import { PLAY_PROBLEMS_PER_CANVAS, playableCanvases, type PlayDay } from './playDays';

const gradeOf = (day: PlayDay) => (day.tier === 'kindergarten' ? 'kindergarten' : 'preschool');

const playObjectives = (day: PlayDay, held?: readonly string[]) =>
  playableCanvases(day, held).map((canvasId, i) => ({ id: `obj${i + 1}`, canvasId, ...PLAY_CANVASES[canvasId] }));

export const buildPlayDayManifest = (
  day: PlayDay,
  opts: { studentId?: string | null; held?: readonly string[]; sets?: Readonly<Record<string, CanvasSet>> } = {},
): ExhibitManifest => {
  const objectives = playObjectives(day, opts.held);
  return enrichManifestWithLayout({
    topic: day.title,
    gradeLevel: gradeOf(day),
    themeColor: '#f59e0b',
    objectiveBlocks: objectives.map(o => ({
      objectiveId: o.id,
      objectiveText: o.skill,
      objectiveVerb: 'apply',
      components: [{
        componentId: 'agent-canvas' as const,
        instanceId: `${day.id}-${o.canvasId}`,
        title: o.title,
        intent: o.skill,
        config: {
          canvasId: o.canvasId,
          maxProblems: PLAY_PROBLEMS_PER_CANVAS,
          // The run this child plays today (`playSets.ts`): only a canvas written with runs has more than one.
          ...(opts.sets?.[o.canvasId] ? { set: opts.sets[o.canvasId] } : {}),
          // The canvas's own skill is the evidence; the day is a theme, not an objective (`usePrimitiveEvaluation`).
          ownSkill: { title: o.title, skill: o.skill, subject: o.subject },
          // Whose vote it is when the canvas is still in the pilot (`libraryLesson` reads it only then).
          ...(opts.studentId ? { pilotStudentId: opts.studentId } : {}),
        },
      }],
    })),
  }, objectives.map(o => ({ id: o.id, text: o.skill, verb: 'apply' })));
};

/** Typed brief for exhibit assembly, the objective list and the summary. No intro card is shown. */
export const buildPlayDayBrief = (day: PlayDay, held?: readonly string[]): IntroBriefingData => ({
  primitive: 'intro_briefing',
  topic: day.title,
  subject: 'General',
  gradeLevel: gradeOf(day),
  estimatedTime: '10 minutes',
  hook: { type: 'question', content: `It is ${day.title}! Ready to play?`, visual: '🧸' },
  bigIdea: { statement: 'Three little games that go together.', whyItMatters: 'A bit of play every day adds up.' },
  objectives: playObjectives(day, held).map(o => ({ id: o.id, text: o.skill, label: o.title, verb: 'apply' as const, icon: '🧸' })),
  prerequisites: { shouldKnow: [], quickCheck: { question: '', answer: '', hint: '' } },
  roadmap: [],
  connections: { buildingFrom: [], leadingTo: [], realWorld: [] },
  mindset: { encouragement: 'Have a go. You can always try again.', growthTip: 'Trying again is part of the game.' },
});
