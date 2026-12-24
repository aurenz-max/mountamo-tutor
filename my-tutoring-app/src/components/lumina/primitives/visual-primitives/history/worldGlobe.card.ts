/**
 * world-globe's card: how each mode is wired to the live tutor (`components/live-activity/boss.ts`). The catalog reads
 * it; the behavior is `worldGlobe.boss.ts`. "What is this place?" is said out loud and the tutor judges the name;
 * every other mode is done on the globe and the activity checks it against the map.
 */
import { defineCard, SPOKEN, SPOKEN_AUDIO, TAP_ONE } from '../../../components/live-activity/boss';

/** What a wrong answer shows, by mode (`globeMiss`, and on name_place the spoken misses). */
export const GLOBE_MISSES = {
  find_place: ['next_door', 'other_place', 'open_water'],
  true_size: ['wall_map_size'],
  place_piece: ['near_spot', 'far_spot'],
  name_place: ['names_next_door', 'names_the_bigger_place'],
  mystery_place: ['next_door', 'other_place', 'open_water'],
  fly_in: ['wrong_continent', 'wrong_country', 'next_door', 'other_place', 'open_water'],
  neighbors: ['missed_one', 'not_touching'],
} as const;
export type GlobeMiss = (typeof GLOBE_MISSES)[keyof typeof GLOBE_MISSES][number];

export const worldGlobeCard = defineCard<GlobeMiss>({
  id: 'world-globe',
  grades: ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'],
  modes: {
    find_place: { ...TAP_ONE, moves: 'spins the globe and taps the place', misses: GLOBE_MISSES.find_place },
    true_size: { ...TAP_ONE, moves: 'taps the bigger one', misses: GLOBE_MISSES.true_size },
    place_piece: { ...TAP_ONE, moves: 'drags the piece onto the globe and lets go where it belongs', misses: GLOBE_MISSES.place_piece },
    name_place: { ...SPOKEN, moves: 'may spin the globe to look around', misses: GLOBE_MISSES.name_place },
    mystery_place: { ...TAP_ONE, moves: 'spins the globe and taps the place', misses: GLOBE_MISSES.mystery_place },
    fly_in: { answer: 'tap', judge: 'activity', flow: 'board',
      moves: 'taps the continent, then the country, then the state', misses: GLOBE_MISSES.fly_in },
    neighbors: { answer: 'tap', judge: 'activity', flow: 'board',
      moves: 'taps every place that touches the glowing one, then presses Check', misses: GLOBE_MISSES.neighbors },
  },
  words: {
    job: 'explore a real globe: meet places, find, place, compare and name them',
    answer: 'the place or places that answer the ask',
    question: 'the ask, the clues and what is drawn on the globe',
    special: 'A tour may come first: say each name on screen, share its fact in your own words, and let the learner look. Add no numbers or records of your own.',
  },
  audio: SPOKEN_AUDIO,
  levers: true,
});
