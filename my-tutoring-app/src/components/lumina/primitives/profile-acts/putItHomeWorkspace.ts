/**
 * Put it home on the live tutor's runtime (organism-card): one item per question code could key from the card's own
 * habitat and diet, the child drags the organism to one of three pictures (or taps one), judged in code. Pure.
 */
import type { WorkspaceScene } from '../../components/live-activity/runtime/useTeachingWorkspace';
import type { HomeChoice, HomeQuestion } from './putItHomeModel';

export interface HomeItem extends HomeQuestion { id: 'home' | 'food'; name: string }
export const homeItems = (questions: readonly HomeQuestion[], name: string): HomeItem[] =>
  questions.map(q => ({ ...q, id: q.kind, name }));

export type HomeMiss = 'other_home' | 'other_food';
export const HOME_MISSES: readonly HomeMiss[] = ['other_home', 'other_food'];
export const homeMiss = (item: HomeItem, chosen: HomeChoice): HomeMiss | undefined =>
  chosen.id === item.answer.id ? undefined : item.kind === 'home' ? 'other_home' : 'other_food';

/** The tap target of the picture at `index` (`data-pip-object`). */
export const homeTarget = (index: number) => `place-${index + 1}`;

export const homeAsk = (item: HomeItem) => item.kind === 'home'
  ? `Where does the ${item.name} live? Drag it to its home.`
  : `What does the ${item.name} eat? Drag it to its food.`;

/** The learner's pick in words, never the key. */
export function describeHome(item: HomeItem, chosen: HomeChoice | null): string {
  if (!chosen) return 'nothing chosen yet';
  return `Put the ${item.name} on picture ${item.choices.findIndex(c => c.id === chosen.id) + 1}`;
}

export function homeHarnessTargets(item: HomeItem): { correct: string; wrong: string | null } {
  const right = item.choices.findIndex(c => c.id === item.answer.id), wrong = item.choices.findIndex(c => c.id !== item.answer.id);
  return { correct: homeTarget(right), wrong: wrong < 0 ? null : homeTarget(wrong) };
}

/** What is drawn and asked. The pictures are not named until the right one is chosen; then the card's words show. */
export function homeScene(item: HomeItem, chosen: HomeChoice | null, preReader: boolean): WorkspaceScene {
  const solved = chosen?.id === item.answer.id;
  return {
    objects: [],
    facts: {
      kind: item.kind === 'home' ? 'put it home' : 'feed it',
      onScreen: `the ${item.name} and three pictures of ${item.kind === 'home' ? 'places' : 'foods'}`,
      constraints: 'answered by dragging the animal onto a picture, or tapping one',
      learnerWork: describeHome(item, chosen),
      ...(solved ? { cardSays: `The ${item.name} ${item.kind === 'home' ? 'lives in' : 'eats'} ${item.fieldText}` } : {}),
      ...(preReader ? { reader: 'the learner may not read' } : {}),
    },
  };
}
