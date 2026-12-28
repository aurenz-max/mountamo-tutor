/**
 * The picture card's card: how each mode is wired to the live tutor, in the shape every card shares
 * (`components/live-activity/boss.ts`). The catalog reads it; the behavior is `pictureCard.boss.ts`.
 * Three modes are one tap on a drawing the activity checks; naming a part is said and the tutor judges it.
 */
import { defineCard, SPOKEN, SPOKEN_AUDIO, TAP_ONE } from '../../../components/live-activity/boss';

/** What a wrong answer shows: another part or thing tapped, or another part's name said. */
export type PictureCardMiss = 'other_part' | 'other_thing' | 'other_part_name';

export const pictureCardCard = defineCard<PictureCardMiss>({
  id: 'picture-card',
  grades: ['Preschool', 'Kindergarten', 'Grade 1', 'Grade 2'],
  modes: {
    find_thing: { ...TAP_ONE, misses: ['other_thing'], unanswered: ['other_thing'] },
    find_part: { ...TAP_ONE, misses: ['other_part'], unanswered: ['other_part'] },
    part_job: { ...TAP_ONE, misses: ['other_part'], unanswered: ['other_part'] },
    // Born without levers: Try again is the only help until /add-support-tiers builds them.
    name_part: { ...SPOKEN, misses: ['other_part_name'], unanswered: ['other_part_name'] },
  },
  words: {
    job: 'look at a drawing of a real thing and tap the part the question asks for, or say the name of the part that is lit',
    answer: 'which part or thing it is',
    question: 'the question and the name of the thing in the drawing',
    special: 'A tap anywhere on a part counts as that part. A part\'s name stays on the drawing once it is found.',
  },
  audio: SPOKEN_AUDIO,
});
