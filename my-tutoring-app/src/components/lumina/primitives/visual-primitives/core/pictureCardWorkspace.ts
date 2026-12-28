/**
 * The picture card on the shared tutor workspace: the ask, the code check, the key and what the tutor reads. Pure: the
 * component, the boss, the generator and the tests read the same ones. The part a question is about never reaches the
 * tutor on a tap item (`facts` name the thing and what is found so far).
 */
import type { WorkspaceScene } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import type { KnownMiss } from '../../../components/live-activity/runtime/spokenMissContract';
import type { SpokenKey } from '../../../components/live-activity/spokenKey';
import type { PictureCardChallenge, PictureCardData, PictureCardThing } from './PictureCard';
import type { PictureCardMiss } from './pictureCard.card';
import { viewedThing } from '../../../things/views';

export const pictureCardMatches = (c: PictureCardChallenge, picked: string) => c.answer === picked;

export const pictureCardMiss = (c: PictureCardChallenge, picked: string): PictureCardMiss | undefined =>
  pictureCardMatches(c, picked) ? undefined : c.type === 'find_thing' ? 'other_thing' : 'other_part';

export const thingOf = (data: PictureCardData, c: PictureCardChallenge): PictureCardThing =>
  data.things.find(t => t.id === c.thing) ?? data.things[0];

/** "Water tank" is said "water tank". */
const said = (name: string) => name.toLowerCase();

/** The name of the lit part is said; a tap item has no key. */
export function pictureCardKey(c: PictureCardChallenge): SpokenKey | null {
  if (c.type !== 'name_part') return null;
  const one = said(c.answer).replace(/s$/, '');
  return { answer: said(c.answer), alsoAccept: one !== said(c.answer) ? [one] : [`${said(c.answer)}s`],
    acceptRule: 'The name inside a longer answer ("it is the ...") is that answer.',
    signatureError: 'Saying what the part does, without its name, is not the answer.' };
}

export const pictureCardSpokenMisses = (c: PictureCardChallenge): KnownMiss[] => {
  const others = (c.others ?? []).map(said);
  return c.type === 'name_part' && others.length
    ? [{ id: 'other_part_name', pattern: `The learner says the name of a different part: ${others.map(o => `"${o}"`).join(', ')}.`, examples: others.slice(0, 3) }] : [];
};

export const describePictureCardPick = (picked: string | null) => (picked ? `Tapped the ${said(picked).replace(/-/g, ' ')}` : 'Nothing tapped yet');

export function pictureCardScene(data: PictureCardData, c: PictureCardChallenge, view: { picked: string | null; found: readonly string[] }): WorkspaceScene {
  const thing = thingOf(data, c);
  return { objects: [], facts: {
    kind: c.type,
    drawing: c.type === 'find_thing' ? `Drawings of: ${data.things.map(t => t.name).join(', ')}` : `A drawing of the ${thing.name}`,
    ...(c.type !== 'name_part' && c.type !== 'find_thing' ? { canTap: (viewedThing(thing.id)?.views.parts?.labels ?? []).map(l => l.name).join(', ') } : {}),
    ...(view.found.length ? { namedSoFar: view.found.join(', ') } : {}),
    ...(c.type === 'name_part' ? { lit: 'One part of the drawing is lit; its name is not on screen.' } : { learnerWork: describePictureCardPick(view.picked) }),
    constraints: c.type === 'name_part' ? 'The learner says the name. Never say the lit part\'s name before they answer.'
      : 'The learner taps the drawing. Never say where the part is before they answer.',
    reader: 'the learner may not read',
  } };
}

export const partObject = (name: string) => `part-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`;
