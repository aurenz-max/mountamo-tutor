/** One question may leave the lesson's idea: the two panels children were asked about on 2026-12-29, through the real wiring but the model. */
import { describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
import { activityAsks, onIdea } from '../../../components/live-activity/lessonWorkspacePlan';
import { fitKind } from './fits';
import { validFitRequest } from '../requests';

const WEIGHT = { title: 'Which Weighs More?', item1: { name: 'Apple', points: ['Red skin', 'Round shape'] }, item2: { name: 'Toy Block', points: ['Blue sides', 'Square shape'] },
  gates: [{ question: "The apple's pan is higher than the block's pan.", correctAnswer: false }, { question: 'The lower pan holds the heavier object.', correctAnswer: true }] };
const RHYME = { title: 'Rhyming Words', item1: { name: 'Cat', points: ['Pointy ears', 'Soft fur'] }, item2: { name: 'Hat', points: ['Curved brim', 'Soft top'] },
  gates: [{ question: 'Does the cat have ears and the hat have a brim?', correctAnswer: true }, { question: 'Do "cat" and "hat" end with the same sound?', correctAnswer: true }] };
const PANEL = 'comparison-panel';
/** What the check sends on when the model finds these questions off the idea. */
const read = (data: unknown, stray: RegExp, p = 0.97) => {
  const asks = activityAsks(PANEL, data);
  const r = { topic: 't', objective: 'o', activity: 'a', tasks: 'x', asks };
  expect(validFitRequest(r)).toBe(true);
  const questions = (fitKind.questions as (r: unknown) => Record<string, unknown>)(r);
  expect(Object.keys(questions).filter(k => k.startsWith('stray_'))).toHaveLength(asks.length);
  return fitKind.decide(r, { target: { probabilities: { on: 1, off: 0 } }, ...Object.fromEntries(asks.map((a, i) => [`stray_${i}`, { noul: stray.test(a.ask) ? p : 0.05 }])) }, 1).strays;
};
const asked = (data: unknown) => activityAsks(PANEL, data).map(a => a.ask).join(' | ');

describe('questions that leave the lesson\'s idea', () => {
  it('takes the looks out of the weight panel and keeps both questions about weight', () => {
    expect(asked(WEIGHT)).toContain('Red skin');
    const kept = onIdea(PANEL, WEIGHT, read(WEIGHT, /skin|shape|sides/i));
    if (kept === 'refuse') throw new Error('refused');
    expect(activityAsks(PANEL, kept.data)).toHaveLength(2);
    expect(asked(kept.data)).not.toMatch(/skin|shape|sides/i);
    expect(asked(kept.data)).toContain('pan');
  });
  it('refuses the rhyme panel, which has one question about rhyme', () => {
    expect(onIdea(PANEL, RHYME, read(RHYME, /ears|fur|brim|top/i))).toBe('refuse');
  });
  it('leaves an activity alone when the reading is unsure or absent', () => {
    expect(read(WEIGHT, /skin/i, 0.7)).toEqual([]);
    expect(onIdea(PANEL, WEIGHT, [])).toEqual({ data: WEIGHT });
    expect(onIdea(PANEL, WEIGHT, ['not-asked'])).toEqual({ data: WEIGHT });
    expect(onIdea('deep-dive', {}, ['which-1'])).toEqual({ data: {} });
    expect(fitKind.abstain('timeout').strays).toEqual([]);
  });
  it('never lets a point nobody was asked about become a question', () => {
    const three = { ...WEIGHT, item1: { name: 'Apple', points: ['Red skin', 'Goes down', 'Has a stem'] } };
    const before = activityAsks(PANEL, three).map(a => a.ask), kept = onIdea(PANEL, three, read(three, /skin/i));
    if (kept === 'refuse') throw new Error('refused');
    expect(activityAsks(PANEL, kept.data).every(a => before.includes(a.ask))).toBe(true);
    expect(asked(kept.data)).toContain('Goes down');
  });
});
