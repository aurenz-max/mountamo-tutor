/**
 * The published kindergarten subskill each play game belongs to, for every game whose match is one of the whole game and
 * not of one letter, number or word in it (those are read from its labels, `curriculumLinks.ts`). Written by hand from
 * the live curriculum of 2026-12-26 (`qa/curriculum-coverage/k-subskills.json`), all subjects.
 *
 * A game is linked only when it asks for what the subskill says. The rest are in `UNLINKED` with the reason, so a game
 * nobody has looked at fails `curriculumLinks.test.ts`.
 */
import { LA } from './subskillIds';

const each = (ids: string, subskill: string): Record<string, string> => Object.fromEntries(ids.trim().split(/\s+/).map(id => [id, subskill]));

export const GAME_LINKS: Readonly<Record<string, string>> = {
  // Language Arts: hearing words and sounds.
  ...each('do-they-rhyme', LA.rhymeYesNo),
  ...each('finish-the-rhyme let-go-the-odd-one rhyme-house', LA.rhymeOfThree),
  ...each('rhyme-pairs', 'LA005-03-C'),
  ...each('rain-and-bow robot-talk', LA.joinSyllables),
  ...each('clap-the-word', LA.countSyllables),
  ...each('word-in-two-pieces', LA.joinOnsetRime),
  ...each('three-sounds-one-word', LA.joinSounds),
  ...each('count-the-sounds', LA.splitSounds),
  ...each('drive-a-sound-away', LA.takeSoundAway),
  // Reading.
  ...each('sight-words-can-we-like sight-words-i-see-the sight-words-is-it-in sight-words-my-go-to sight-words-you-and-a', 'LA001-03-E'),
  ...each('read-two-words read-one-sentence more-two-words more-sentences read-a-few-words book-fox-and-hen book-pig-and-cat', LA.readSentence),
  ...each('peg-the-sentence', 'LA004-02-C'),
  ...each('word-family', 'LA005-03-E'),
  ...each('print-page start-the-book', 'LA001-01-C'),
  // Listening, words and stories.
  ...each('first-this-then-that sandwich-shop', 'LA003-01-A'),
  ...each('behind-the-tree octopus-hide toy-shelf where-is-kitty', 'LA004-05-B'),
  ...each('up-and-down', 'SS003-02-A'),
  ...each('who-pulls', 'LA004-02-A'),
  ...each('who-is-sleeping', 'LA004-06-A'),
  ...each('copy-kitty', 'LA005-04-C'),
  ...each('load-the-truck not-that-one', 'LA005-01-F'),
  ...each('make-the-opposite open-and-shut opposite-pairs', 'LA005-01-E'),
  ...each('silly-soup', 'LA005-01-D'),
  ...each('tell-puppy pop-the-balloon paint-pots', 'LA005-01-A'),
  ...each('faces-for-friends how-does-bear-feel how-would-it-feel', 'LA005-01-G'),
  ...each('riddle-cards', 'LA005-02-I'),
  ...each('boat-or-truck oops-move-it', 'LA005-03-D'),
  ...each('story-train three-pigs-next', 'LA006-01-C'),
  ...each('what-could-help', 'LA006-01-D'),
  ...each('bunnys-day', 'LA006-02-C'),
  ...each('what-happened what-made-that', 'LA006-02-F'),
  ...each('tell-the-tale', 'LA006-04-A'),
  // Mathematics.
  ...each('more-fish who-has-more', 'COUNT001-03-A'),
  ...each('lion-wants-more', 'COUNT001-03-C'),
  ...each('lunch-line', 'COUNT001-04-A'),
  ...each('build-a-rocket shape-box shape-hunt', 'GEOM001-01-A'),
  ...each('draw-the-shape', 'GEOM001-01-E'),
  ...each('build-the-house turn-the-tiles', 'GEOM001-01-F'),
  ...each('tower-to-the-nest', 'GEOM001-02-E'),
  ...each('balloon-size crane-pull ladder-up', 'MEAS001-01-B'),
  ...each('big-bed-small-bed dino-bedtime three-bears-beds', 'MEAS001-01-C'),
  ...each('longer-snake', 'MEAS001-01-E'),
  ...each('which-is-heavier', 'MEAS001-04-D'),
  ...each('block-ruler', 'MEAS001-05-C'),
  ...each('fill-the-cup fill-the-dump-truck', 'MEAS001-08-A'),
  ...each('dino-dance next-train-car', 'PTRN001-01-C'),
  ...each('party-flags', 'PTRN001-01-F'),
  ...each('rocks-and-logs sock-baskets', 'PTRN001-02-A'),
  ...each('switch-the-rule', 'PTRN001-02-C'),
  ...each('odd-one-out', 'PTRN001-02-G'),
  ...each('front-or-back', 'PTRN001-03-A'),
  ...each('bedtime-bear', 'TIME001-01-B'),
  ...each('clock-parts', 'TIME001-03-A'),
  // Science.
  ...each('roll-or-stay', 'SCI001-01-B'),
  ...each('hide-by-color', 'SCI001-02-A'),
  ...each('magnet-box sink-or-float', 'SCI001-02-C'),
  ...each('ice-pops', 'SCI001-02-G'),
  ...each('snowman-shade', 'SCI001-03-E'),
  ...each('big-bell-little-bell loud-and-soft', 'SCI001-03-F'),
  ...each('apple-parts baby-plant-parts flower-parts tree-parts', 'SCI002-01-A'),
  ...each('grow-a-flower hungry-chicks', 'SCI002-01-B'),
  ...each(`bee-parts bird-parts butterfly-parts cat-parts caterpillar-parts chick-parts dinosaur-parts dog-parts duck-parts elephant-parts fish-parts
    fox-parts frog-parts giraffe-parts hen-parts hippo-parts ladybug-parts lion-parts octopus-parts owl-parts pig-parts rabbit-parts snake-parts
    spider-parts squirrel-parts turtle-parts`, 'SCI002-01-D'),
  ...each('find-my-mama how-it-grows', 'SCI002-01-E'),
  ...each('lunch-for-friends', 'SCI002-01-G'),
  ...each('alive-or-not', 'SCI002-02-A'),
  ...each('puppy-needs', 'SCI002-02-B'),
  ...each('who-lives-here', 'SCI002-02-C'),
  ...each('ear-parts eye-parts hand-parts sticker-on-teddy', 'SCI002-03-A'),
  ...each('bear-senses five-senses', 'SCI002-03-B'),
  ...each('what-to-wear', 'SCI003-01-C'),
  ...each('tree-through-the-year', 'SCI003-01-D'),
  ...each('day-or-night', 'SCI003-03-B'),
  ...each('marble-run puppy-house teddy-raft', 'SCI004-01-F'),
  // Learning the mouse and the keyboard.
  ...each('ball-in-the-box cookie-for-bear frog-keys open-the-curtains pop-the-bubbles power-up-robot press-the-button', 'SCI004-02-E'),
  ...each('what-is-it-for', 'SCI004-02-H'),
  // Social Studies.
  ...each('ask-a-grown-up', 'SS001-01-C'),
  ...each('toy-map', 'SS001-02-H'),
  ...each('stop-and-go', 'SS001-02-I'),
  ...each('river-bridge', 'SS003-03-H'),
};

/** Games with no kindergarten subskill of their own, by the reason. Play still records them under their own name. */
export const UNLINKED: Readonly<Record<string, string>> = {
  ...each(`bathtub-parts big-truck-parts bike-parts boat-parts bridge-parts bulldozer-parts cake-parts computer-parts crane-parts delivery-van-parts
    digger-parts dump-truck-parts elevator-parts fire-truck-parts flashlight-parts fridge-parts helicopter-parts house-parts igloo-parts present-parts
    race-car-parts robot-parts rocket-parts sandwich-parts school-bus-parts ship-parts skeleton-parts snowman-parts steam-train-parts submarine-parts
    teddy-parts toaster-parts tractor-parts train-parts trash-truck-parts washing-machine-parts which-truck`, 'Naming the parts or job of this thing is not in the kindergarten curriculum'),
  ...each(`chalk-shapes chick-pen draw-a-face fence-the-lambs fence-the-sheep ladybug-spots puddle-jump ring-around star-pictures string-the-beads
    trace-the-road wipe-the-window`, 'Hand control that comes before writing'),
  ...each(`bunny-maze copy-the-tower cup-shuffle firefly-lights follow-the-arrows little-shop lost-hat memory-pairs pack-for-grandma peekaboo-box simon-bear
    wake-the-puppy what-is-missing where-did-it-go`, 'Memory, attention and planning, which the curriculum does not name'),
  ...each(`butterfly-wings copy-the-tune drum-machine echo-drums freeze-dance make-a-monster make-a-snowman march-with-the-band rainbow-gap soft-voice-big-voice
    sound-boxes what-makes-it-jump who-said-that`, 'Music, colour and making, which kindergarten here has no subject for'),
  ...each('blow-up-balloon find-my-friend just-right mend-the-track picture-puzzle same-fish same-sign shadow-match silly-picture two-halves what-is-inside whose-footprint',
    'Looking closely, which comes before any kindergarten subskill'),
  ...each('boo-boo-bandage help-a-friend make-it-right my-turn-your-turn smell-the-flower the-right-present who-is-alone who-needs-it',
    'Caring for others, which the curriculum teaches only through class rules and role play'),
  ...each('share-the-grapes turtle-steps', 'Fair shares and building steps are not kindergarten subskills'),
  ...each('bear-board bone-for-each-dog fire-truck-each give-the-same hard-hats quick-look show-fingers', 'A step before counting that kindergarten takes as known'),
  ...each('abc-a-to-g abc-h-to-n abc-o-to-u abc-v-to-z alphabet-bug', 'The order of the alphabet is not in the curriculum'),
  ...each('is-it-writing letter-cookies letter-maker letter-twins mend-the-letter name-tag partners-look-alikes partners-look-alikes-2 partners-small-aerdg partners-small-mnhl partners-small-tfijy partners-tricky-bdpq',
    'Finds a letter by its shape, without its name or sound'),
  ...each('make-a-word', 'The child makes any word they like, so no one vowel was asked for'),
  ...each('drive-a-word-away read-two-letters two-sounds-one-word word-steps', 'An easier step than the subskill asks for'),
};
