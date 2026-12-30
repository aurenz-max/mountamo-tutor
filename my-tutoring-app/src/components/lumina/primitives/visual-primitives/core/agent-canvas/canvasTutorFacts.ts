/**
 * What a canvas's scene may tell the tutor before its problem is solved, for the canvases a person has read.
 *
 * `withoutAnswers` guesses which fact is the answer by comparing values, and it is wrong both ways: it misses an answer
 * written another way (`leftTank: "4 orange fish"`), and it hides a plain fact that happens to equal the answer
 * (`truckHoldsBags: 6`). A canvas listed here is not guessed at: exactly these facts lose their value, and an empty list
 * means nothing on the first screen gives the answer. A canvas that is not listed keeps the guess.
 * `canvasTutorFacts.test.ts` fails on a canvas or a fact that no longer exists.
 */
export const TUTOR_HIDES: Readonly<Record<string, readonly string[]>> = {
  // Preschool and kindergarten: the count, the numeral or the match the child is asked to work out.
  'all-gone': ['birdsFromTheLeft', 'ducksFromTheLeft'],
  // Grade 3: which input the leaf is missing is what the child finds (problem 3 asks it).
  'leaf-kitchen': ['airHoles'],
  'bead-rack': ['numberCard', 'cardTopRow', 'cardBottomRow'],
  'bear-board': ['diceDots'],
  'birthday-candles': ['numberOnTheCard'],
  'biscuits-for-the-dog': ['card'],
  'count-out-loud': ['frogsOnTheLog'],
  'count-the-chicks': ['chicks', 'ducks', 'bugs'],
  'digger-scoops': ['card'],
  'load-the-ship': ['card'],
  'give-the-same': ['bearHas'],
  'how-many-bugs': ['bugs', 'chicks', 'ducks'],
  'key-letters': ['card'],
  'more-fish': ['leftTank', 'rightTank'],
  'my-day-strip': ['belongsUnder'],
  'sticker-chart': ['fruitStillInPile', 'fruitInCrate'],
  'ten-and-some': ['numberCard'],
  'vote-graph-questions': ['columns'],
  'who-has-more': ['leftTeddyHas', 'rightTeddyHas'],
  // Preschool and kindergarten: nothing to hide, and the guess hid a fact the tutor needs.
  'chick-pen': [],
  'feed-the-hippo': [],
  'pop-the-bubbles': [],
  'star-pictures': [],
  // Grade 1 and up.
  'buzzing-band': ['leftBand', 'rightBand'],
  'start-at-zero': ['ribbonRightEndAt'],
  'add-like-parts': [],
  'bin-day-route': [],
  'count-on': [],
  'cube-crate': [],
  'digit-value': [],
  'equal-groups': [],
  'fill-the-truck': [],
  'full-box-first': [],
  'full-bucket': [],
  'hidden-cubes': [],
  'mitochondria-turbine': [],
  'mountain-pass': [],
  'nearer-ten': [],
  'part-of-a-part': [],
  'past-one': [],
  'recut-to-add': [],
  'robot-track': [],
  'same-on-both-sides': [],
  'times-a-whole': [],
  'tower-crane': [],
  'turn-the-array': [],
  'whole-matters': [],
  'wholes-as-fractions': [],
  'wind-tower': [],
  'zero-machine': [],
};
