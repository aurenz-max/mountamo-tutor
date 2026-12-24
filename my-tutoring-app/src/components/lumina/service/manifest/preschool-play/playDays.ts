/**
 * Preschool play days: about two months of short lessons, each three ladder canvases that belong together, so a child
 * who cannot read gets something new every day (USER 2026-12-12). Written by hand, built by code: no curator and no
 * manifest model call.
 *
 * A day runs hands first, then a thing to work out, then a calm one:
 *   1. a warm-up (hands and lines, sounds, colour and making), or an old friend from an earlier day;
 *   2. one new thing to think about;
 *   3. a finisher (listening, words, stories, feelings).
 * The middle canvas is always one the child has not met. Days climb from age 3 to ready for kindergarten, and a canvas
 * that comes back has rested at least `REST_DAYS` days. `playDays.test.ts` holds all of this.
 *
 * A child plays a day as three sessions, one per track (`playSessions.ts`, USER 2026-12-21): these three canvases go
 * to the sessions of their tracks, and each session is filled with old friends from its track.
 */
import { PLAY_CANVASES, type PlayTier } from './playCanvases';
import { getPlaySession, sessionAsDay, type PlayTrack } from './playSessions';

export interface PlayDay {
  id: string;
  emoji: string;
  /** What the child hears the day called. */
  title: string;
  tier: PlayTier;
  canvases: readonly string[];
  /** Set when this is one session of a day (`playSessions.ts`), not the hand-written day. */
  track?: PlayTrack;
}

/** How many days later a canvas may come back. */
export const REST_DAYS = 5;
/** The same cap a curated preschool lesson puts on one canvas (`PRESCHOOL_LESSON.perCanvas`). A letter canvas shows all
 *  its problems, one per letter (`libraryLesson`). */
export const PLAY_PROBLEMS_PER_CANVAS = 4;

const DAYS: Array<[emoji: string, title: string, tier: PlayTier, warmUp: string, think: string, finish: string]> = [
  // The hand skills climb the ladder in playMotor.ts (USER 2026-12-14): the first mouse week goes a rung a day (a
  // click, press and hold, hold and pull, a first aimed drag), and every later move (choosing where to drag, fitting a
  // piece, dabbing, drawing, tracing, timing, keys) comes in on its easiest canvas once the move below it has filled
  // its bar, never on the day's new idea, and comes back within a week until it is settled.
  ['📦', 'Peekaboo Box Day', 'age-3', 'pop-the-bubbles', 'peekaboo-box', 'bedtime-bear'],
  ['🌬️', 'Pump It Up Day', 'age-3', 'power-up-robot', 'blow-up-balloon', 'wake-the-puppy'],
  ['🙈', 'Peekaboo Day', 'age-3', 'open-the-curtains', 'where-did-it-go', 'open-and-shut'],
  ['🎩', 'Lost Hat Day', 'age-3', 'cookie-for-bear', 'lost-hat', 'smell-the-flower'],
  ['👀', 'Look Quick Day', 'age-3', 'ladybug-spots', 'quick-look', 'tell-puppy'],
  // The number ladder (playSteps.ts, USER 2026-12-16): counting things one by one, then "the last number is how
  // many", and only then giving a number of things (Feed the Hippo, which used to come before both).
  ['🐤', 'Count the Chicks Day', 'age-3', 'ball-in-the-box', 'count-the-chicks', 'how-does-bear-feel'],
  ['🐞', 'How Many Bugs Day', 'age-3', 'wipe-the-window', 'how-many-bugs', 'just-right'],
  ['🦛', 'Hungry Hippo Day', 'age-3', 'open-the-curtains', 'feed-the-hippo', 'wake-the-puppy'],
  ['🛑', 'Round and Round Day', 'age-3', 'puddle-jump', 'same-sign', 'where-is-kitty'],
  ['🐶', 'Cats and Dogs Day', 'age-3', 'pop-the-balloon', 'bone-for-each-dog', 'bedtime-bear'],
  ['🎈', 'Balloon Day', 'age-3', 'string-the-beads', 'sock-baskets', 'who-is-sleeping'],
  ['🧸', 'Toy Box Day', 'age-3', 'what-makes-it-jump', 'shape-box', 'who-is-alone'],
  ['🐻', 'Teddy Day', 'age-3', 'ladybug-spots', 'big-bed-small-bed', 'sticker-on-teddy'],
  ['🌦️', 'Rain and Sun Day', 'age-3', 'who-said-that', 'what-to-wear', 'bunnys-day'],
  ['🐣', 'Baby Animals Day', 'age-3', 'big-bell-little-bell', 'find-my-mama', 'up-and-down'],
  ['🧩', 'Put It Together Day', 'age-3', 'soft-voice-big-voice', 'two-halves', 'octopus-hide'],
  ['🚒', 'Fire Truck Day', 'age-3', 'loud-and-soft', 'fire-truck-each', 'boo-boo-bandage'],
  ['🦕', 'Dino Bedtime Day', 'age-3', 'open-the-curtains', 'dino-bedtime', 'wake-the-puppy'],
  ['🛤️', 'Mend the Track Day', 'age-3', 'ring-around', 'mend-the-track', 'bedtime-bear'],
  ['🐠', 'Fishy Friends Day', 'age-3', 'pop-the-balloon', 'same-fish', 'who-needs-it'],
  ['🚀', 'Build a Rocket Day', 'age-3', 'ladybug-spots', 'build-a-rocket', 'tell-puppy'],
  ['🦒', 'Shadow Day', 'age-3', 'hide-by-color', 'shadow-match', 'who-is-sleeping'],
  ['🌻', 'Grow a Flower Day', 'age-3', 'power-up-robot', 'grow-a-flower', 'boo-boo-bandage'],
  ['🙃', 'Oops Day', 'age-3', 'what-makes-it-jump', 'oops-move-it', 'just-right'],
  ['⛵', 'Water, Road or Sky Day', 'age-3', 'ring-around', 'boat-or-truck', 'how-does-bear-feel'],
  ['🍽️', 'Lunch for Friends Day', 'age-3', 'wipe-the-window', 'lunch-for-friends', 'smell-the-flower'],
  ['🐥', 'Baby Birds Day', 'age-3', 'loud-and-soft', 'hungry-chicks', 'bunnys-day'],
  ['🍩', 'Letter Cookies Day', 'age-3', 'big-bell-little-bell', 'letter-cookies', 'who-needs-it'],

  ['🚜', 'Digger Day', 'age-4', 'freeze-dance', 'digger-scoops', 'what-is-it-for'],
  // One picture and its real parts, for a child who does not read: tap a part to hear it (USER 2026-12-24).
  ['🔧', 'Inside the Digger Day', 'age-4', 'string-the-beads', 'digger-parts', 'who-is-sleeping'],
  ['🦊', 'Forest Friends Day', 'age-4', 'frog-keys', 'who-lives-here', 'behind-the-tree'],
  ['👷', 'Hard Hat Day', 'age-4', 'fence-the-sheep', 'hard-hats', 'simon-bear'],
  ['🐷', 'Bears and Pigs Day', 'age-4', 'trace-the-road', 'three-bears-beds', 'three-pigs-next'],
  ['🐰', 'Bunny Picnic Day', 'age-4', 'echo-drums', 'carrots-for-rabbit', 'share-the-grapes'],
  ['🚚', 'Big Noisy Trucks Day', 'age-4', 'star-pictures', 'which-truck', 'stop-and-go'],
  ['💦', 'Splash Day', 'age-4', 'make-a-monster', 'sink-or-float', 'what-happened'],
  ['🚂', 'Train Day', 'age-4', 'clap-the-word', 'next-train-car', 'what-could-help'],
  ['⛄', 'Snow Day', 'age-4', 'make-a-snowman', 'whose-footprint', 'how-would-it-feel'],
  ['🍇', 'Snack Time Day', 'age-4', 'frog-keys', 'who-has-more', 'find-my-friend'],
  ['🐦', 'All Gone Day', 'age-4', 'sound-boxes', 'all-gone', 'copy-kitty'],
  ['🚛', 'Dump Truck Day', 'age-4', 'press-the-button', 'fill-the-dump-truck', 'help-a-friend'],
  ['🌲', 'Walk in the Woods Day', 'age-4', 'march-with-the-band', 'rocks-and-logs', 'the-right-present'],
  ['🧦', 'Find the Pair Day', 'age-4', 'star-pictures', 'memory-pairs', 'pack-for-grandma'],
  ['👯', 'Twins Day', 'age-4', 'paint-pots', 'letter-twins', 'silly-soup'],
  ['🤪', 'Funny One Out Day', 'age-4', 'chalk-shapes', 'odd-one-out', 'sticker-on-teddy'],
  ['🦖', 'Dino Dance Day', 'age-4', 'draw-a-face', 'dino-dance', 'copy-kitty'],
  ['🪜', 'Ladder Day', 'age-4', 'frog-keys', 'ladder-up', 'what-is-it-for'],
  ['🧯', 'Inside the Fire Truck Day', 'age-4', 'wipe-the-window', 'fire-truck-parts', 'who-is-alone'],
  ['🐘', 'Animal Parade Day', 'age-4', 'march-with-the-band', 'front-or-back', 'find-my-friend'],
  ['🐙', 'Under the Sea Day', 'age-4', 'echo-drums', 'more-fish', 'octopus-hide'],
  ['⛽', 'Blast Off Day', 'age-4', 'star-pictures', 'fuel-the-rocket', 'how-does-bear-feel'],
  ['🏗️', 'Crane Day', 'age-4', 'freeze-dance', 'crane-pull', 'help-a-friend'],
  ['🖼️', 'Jigsaw Day', 'age-4', 'paint-pots', 'picture-puzzle', 'who-is-sleeping'],
  ['🥕', 'Bunny Maze Day', 'age-4', 'string-the-beads', 'bunny-maze', 'wake-the-puppy'],
  ['🧁', 'Cupcake Day', 'age-4', 'draw-a-face', 'give-the-same', 'bedtime-bear'],
  ['🧊', 'Ice Pop Day', 'age-4', 'echo-drums', 'ice-pops', 'what-happened'],
  ['🪺', 'Tower to the Nest Day', 'age-4', 'chalk-shapes', 'tower-to-the-nest', 'simon-bear'],
  ['🔠', 'Letter Maker Day', 'age-4', 'sound-boxes', 'letter-maker', 'smell-the-flower'],
  ['✏️', 'Is It Writing Day', 'age-4', 'fence-the-sheep', 'is-it-writing', 'what-could-help'],
  ['🥛', 'Cup Shuffle Day', 'age-4', 'make-a-monster', 'cup-shuffle', 'pack-for-grandma'],
  ['🧃', 'Juice Machine Day', 'age-4', 'frog-keys', 'fill-the-cup', 'stop-and-go'],
  // The child decides the set is finished, gives it to the dog, and mends it when it was too few or too many (USER 2026-12-23).
  ['🦴', 'Dinner for the Dog Day', 'age-4', 'string-the-beads', 'biscuits-for-the-dog', 'just-right'],
  // Building (USER 2026-12-17): the open-build move comes in on a warm-up (Puppy's Rain House), then the build worlds
  // are the day's new idea, each on a day after a build was played.
  ['🐕', 'Puppy Day', 'age-4', 'puppy-house', 'puppy-needs', 'how-would-it-feel'],
  ['🐢', 'Turtle Day', 'age-4', 'paint-pots', 'turtle-steps', 'help-a-friend'],
  ['⛵', 'Raft Day', 'age-4', 'echo-drums', 'teddy-raft', 'what-is-it-for'],
  ['🐥', 'Chick Pen Day', 'age-4', 'draw-a-face', 'chick-pen', 'find-my-friend'],
  ['🚢', 'Ship Day', 'age-4', 'star-pictures', 'load-the-ship', 'stop-and-go'],

  ['🦆', 'Duck Pond Day', 'ready-for-k', 'fence-the-sheep', 'ducks-in-the-pond', 'first-this-then-that'],
  ['🚪', 'Knock Knock Day', 'ready-for-k', 'trace-straight', 'number-doors', 'my-turn-your-turn'],
  ['🏠', 'Build a House Day', 'ready-for-k', 'drum-machine', 'build-the-house', 'not-that-one'],
  ['🦋', 'How It Grows Day', 'ready-for-k', 'rainbow-gap', 'how-it-grows', 'silly-picture'],
  ['🐸', 'Froggy Day', 'ready-for-k', 'word-steps', 'frogs-under-the-log', 'what-made-that'],
  ['🌙', 'Sun and Moon Day', 'ready-for-k', 'copy-the-tune', 'day-or-night', 'load-the-truck'],
  ['🍂', 'Seasons Day', 'ready-for-k', 'trace-straight', 'tree-through-the-year', 'tell-the-tale'],
  ['🐍', 'Long Snake, Long Train Day', 'ready-for-k', 'robot-talk', 'longer-snake', 'story-train'],
  ['🖐️', 'Fingers Day', 'ready-for-k', 'sound-spy', 'show-fingers', 'find-my-friend'],
  ['⌨️', 'Keyboard Day', 'ready-for-k', 'first-sound-basket', 'key-letters', 'how-would-it-feel'],
  ['🏋️', 'Heavy Lifting Day', 'ready-for-k', 'rain-and-bow', 'which-is-heavier', 'sandwich-shop'],
  ['🔍', 'Detective Day', 'ready-for-k', 'fence-the-lambs', 'what-is-missing', 'opposite-pairs'],
  ['🔀', 'Mix It Up Day', 'ready-for-k', 'number-roads', 'switch-the-rule', 'balloon-size'],
  ['🪨', 'Stepping Stones Day', 'ready-for-k', 'draw-the-shape', 'bear-board', 'lunch-line'],
  ['🍪', 'Cookie Day', 'ready-for-k', 'butterfly-wings', 'shape-hunt', 'tell-the-tale'],
  ['🌻', 'Garden Day', 'ready-for-k', 'first-sound-basket', 'alive-or-not', 'start-the-book'],
  ['🚌', 'Bus Day', 'ready-for-k', 'trace-the-road', 'fill-five-seats', 'faces-for-friends'],
  ['🌈', 'My Name Day', 'ready-for-k', 'frog-keys', 'name-tag', 'toy-shelf'],
  ['🛒', 'Shopping Day', 'ready-for-k', 'rhyme-pairs', 'little-shop', 'ask-a-grown-up'],
  ['🔢', 'Number Train Day', 'ready-for-k', 'draw-the-shape', 'number-train', 'just-right'],
  ['🗣️', 'Count Out Loud Day', 'ready-for-k', 'freeze-dance', 'count-out-loud', 'tell-the-tale'],
  ['🗼', 'Copy the Tower Day', 'ready-for-k', 'butterfly-wings', 'copy-the-tower', 'help-a-friend'],
  ['🔤', 'Letter Hunt Day', 'ready-for-k', 'robot-talk', 'letter-hunt', 'what-made-that'],
  ['🍎', 'Leave Some for Bear Day', 'ready-for-k', 'copy-the-tune', 'leave-some', 'faces-for-friends'],
  ['➡️', 'Follow the Arrows Day', 'ready-for-k', 'letter-trails', 'follow-the-arrows', 'opposite-pairs'],
  ['🐔', 'Mother Hen Day', 'ready-for-k', 'rain-and-bow', 'big-and-little-letters', 'first-this-then-that'],
  ['👃', 'Five Senses Day', 'ready-for-k', 'draw-the-shape', 'five-senses', 'load-the-truck'],
  ['🙉', 'Bear\'s Senses Day', 'ready-for-k', 'drum-machine', 'bear-senses', 'make-it-right'],
  ['🔡', 'Letter Board Day', 'ready-for-k', 'butterfly-wings', 'letter-board', 'copy-kitty'],
  ['🔧', 'Mend the Letter Day', 'ready-for-k', 'sound-spy', 'mend-the-letter', 'sandwich-shop'],
  ['🎂', 'Birthday Day', 'ready-for-k', 'fence-the-lambs', 'birthday-candles', 'story-train'],
  ['🎉', 'Party Flags Day', 'ready-for-k', 'copy-the-tune', 'party-flags', 'not-that-one'],
  ['🧲', 'Magnet Box Day', 'ready-for-k', 'robot-talk', 'magnet-box', 'ask-a-grown-up'],
  ['🗺️', 'Toy Map Day', 'ready-for-k', 'letter-trails', 'toy-map', 'tell-the-tale'],
  ['🎲', 'Domino Day', 'ready-for-k', 'number-roads', 'domino-match', 'balloon-size'],
  ['📏', 'Block Ruler Day', 'ready-for-k', 'drum-machine', 'block-ruler', 'opposite-pairs'],
  ['🛞', 'Roll or Stay Day', 'ready-for-k', 'sound-spy', 'roll-or-stay', 'simon-bear'],
  ['🐛', 'ABC Bug Day', 'ready-for-k', 'word-steps', 'abc-h-to-n', 'toy-shelf'],
  ['🦁', 'Lion Wants More Day', 'ready-for-k', 'rainbow-gap', 'lion-wants-more', 'sandwich-shop'],
  ['🧩', 'Turn the Tiles Day', 'ready-for-k', 'number-roads', 'turn-the-tiles', 'what-made-that'],
  ['🎁', 'What Is Inside Day', 'ready-for-k', 'drum-machine', 'what-is-inside', 'story-train'],
  ['✨', 'Firefly Lights Day', 'ready-for-k', 'sound-spy', 'firefly-lights', 'not-that-one'],
  ['⛄', 'Sunny Snowman Day', 'ready-for-k', 'copy-the-tune', 'snowman-shade', 'first-this-then-that'],
  ['🌉', 'Bridge Day', 'ready-for-k', 'robot-talk', 'river-bridge', 'faces-for-friends'],
  ['🔵', 'Marble Run Day', 'ready-for-k', 'letter-trails', 'marble-run', 'tell-the-tale'],

  // Kindergarten reading (USER 2026-12-22): the rest of the letter sounds and names, then sounds joined into words, short
  // words one vowel at a time, a few words seen often, sentences and two little books. The new idea is always a
  // letter or reading one; the sessions bring in the sound games and the letter strokes (`literacySteps.ts`).
  ['🏡', 'Letter Friends Day', 'kindergarten', 'march-with-the-band', 'letter-sounds-keh', 'silly-picture'],
  ['📣', 'Shout the Letters Day', 'kindergarten', 'make-a-monster', 'say-the-names-nmdck', 'lunch-line'],
  ['⚡', 'Quick Sounds Day', 'kindergarten', 'paint-pots', 'say-the-sounds-nmdch', 'start-the-book'],
  ['📖', 'Reading a Page Day', 'kindergarten', 'print-page', 'letter-sounds-rgo', 'load-the-truck'],
  ['🔎', 'Which Way Day', 'kindergarten', 'frog-keys', 'partners-tricky-bdpq', 'make-it-right'],
  ['🎤', 'Name That Letter Day', 'kindergarten', 'freeze-dance', 'say-the-names-ehrgo', 'ask-a-grown-up'],
  ['🤖', 'Robot Sounds Day', 'kindergarten', 'draw-the-shape', 'say-the-sounds-erogk', 'balloon-size'],
  ['🔗', 'Two Letters Day', 'kindergarten', 'butterfly-wings', 'read-two-letters', 'opposite-pairs'],
  ['👀', 'I See Day', 'kindergarten', 'print-page', 'sight-words-i-see-the', 'toy-shelf'],
  ['🦁', 'Loud Letters Day', 'kindergarten', 'fence-the-lambs', 'letter-sounds-ulf', 'make-the-opposite'],
  ['🚂', 'Reading Train Day', 'kindergarten', 'rainbow-gap', 'slide-and-read', 'sandwich-shop'],
  ['🐱', 'I Can Read Day', 'kindergarten', 'number-roads', 'read-short-a', 'not-that-one'],
  ['🐝', 'Busy Bee Day', 'kindergarten', 'drum-machine', 'letter-sounds-bjw', 'riddle-cards'],
  ['🔚', 'Last Letter Day', 'kindergarten', 'copy-the-tune', 'last-letter', 'first-this-then-that'],
  ['🐷', 'Big Pig Day', 'kindergarten', 'letter-trails', 'read-short-i', 'tell-the-tale'],
  ['🏃', 'Go, Go, Go Day', 'kindergarten', 'march-with-the-band', 'sight-words-my-go-to', 'what-made-that'],
  ['🗺️', 'Pan or Pin Day', 'kindergarten', 'make-a-monster', 'read-a-or-i', 'story-train'],
  ['🥁', 'Sound Parade Day', 'kindergarten', 'paint-pots', 'say-the-sounds-ulfbj', 'faces-for-friends'],
  ['🐶', 'Dog on a Log Day', 'kindergarten', 'frog-keys', 'read-short-o', 'silly-picture'],
  ['📢', 'More Letter Names Day', 'kindergarten', 'freeze-dance', 'say-the-names-ulfbj', 'lunch-line'],
  ['🎯', 'In the Middle Day', 'kindergarten', 'draw-the-shape', 'middle-letter', 'start-the-book'],
  ['🚐', 'Vroom Van Day', 'kindergarten', 'butterfly-wings', 'letter-sounds-vyz', 'ask-a-grown-up'],
  ['✏️', 'Hat and Map Day', 'kindergarten', 'print-page', 'short-a-words', 'load-the-truck'],
  ['🤝', 'We Can Day', 'kindergarten', 'fence-the-lambs', 'sight-words-can-we-like', 'balloon-size'],
  ['☀️', 'Fun in the Sun Day', 'kindergarten', 'rainbow-gap', 'read-short-u', 'sandwich-shop'],
  ['🔊', 'Every Sound Day', 'kindergarten', 'number-roads', 'say-the-sounds-wvyzn', 'make-the-opposite'],
  ['🦊', 'Fox and Box Day', 'kindergarten', 'drum-machine', 'read-x-at-the-end', 'make-it-right'],
  ['🧒', 'Kid and Pig Day', 'kindergarten', 'copy-the-tune', 'short-i-words', 'opposite-pairs'],
  ['💌', 'You and Me Day', 'kindergarten', 'letter-trails', 'sight-words-you-and-a', 'not-that-one'],
  ['🤗', 'Hot Hug Day', 'kindergarten', 'march-with-the-band', 'read-o-or-u', 'riddle-cards'],
  ['🐔', 'Red Hen Day', 'kindergarten', 'make-a-monster', 'read-short-e', 'toy-shelf'],
  ['🪵', 'Fox and Log Day', 'kindergarten', 'paint-pots', 'short-o-words', 'first-this-then-that'],
  ['✌️', 'Two Words Day', 'kindergarten', 'frog-keys', 'read-two-words', 'tell-the-tale'],
  ['🖊️', 'Pen or Pin Day', 'kindergarten', 'freeze-dance', 'read-e-or-i', 'what-made-that'],
  ['🏅', 'Every Letter Name Day', 'kindergarten', 'draw-the-shape', 'say-the-names-wvyzx', 'story-train'],
  ['🐞', 'Bug and Cup Day', 'kindergarten', 'butterfly-wings', 'short-u-words', 'silly-picture'],
  ['📦', 'In the Box Day', 'kindergarten', 'print-page', 'sight-words-is-it-in', 'faces-for-friends'],
  ['👯', 'More Two Words Day', 'kindergarten', 'fence-the-lambs', 'more-two-words', 'start-the-book'],
  ['🕵️', 'Word Detective Day', 'kindergarten', 'rainbow-gap', 'read-mixed-short-words', 'riddle-cards'],
  ['🛏️', 'My First Sentence Day', 'kindergarten', 'number-roads', 'read-one-sentence', 'ask-a-grown-up'],
  ['🕸️', 'Web and Leg Day', 'kindergarten', 'drum-machine', 'short-e-words', 'lunch-line'],
  ['💤', 'More Sentences Day', 'kindergarten', 'copy-the-tune', 'more-sentences', 'load-the-truck'],
  ['🎩', 'Hat on a Dog Day', 'kindergarten', 'letter-trails', 'read-a-few-words', 'balloon-size'],
  ['🔁', 'Change a Letter Day', 'kindergarten', 'march-with-the-band', 'change-a-letter', 'sandwich-shop'],
  ['👕', 'Sentence Line Day', 'kindergarten', 'make-a-monster', 'peg-the-sentence', 'make-the-opposite'],
  ['🏷️', 'Book Day', 'kindergarten', 'paint-pots', 'label-it', 'book-pig-and-cat'],
  ['🏘️', 'Word Family Day', 'kindergarten', 'frog-keys', 'word-family', 'make-it-right'],
  ['🐛', 'Alphabet Bug Day', 'kindergarten', 'freeze-dance', 'alphabet-bug', 'book-fox-and-hen'],
  ['🧩', 'Make a Word Day', 'kindergarten', 'draw-the-shape', 'make-a-word', 'not-that-one'],
];

/** A day is named for its new canvas, so adding a day in the middle renames no day a child has already played. */
export const PLAY_DAYS: readonly PlayDay[] = DAYS.map(([emoji, title, tier, ...canvases]) => ({
  id: `play-${canvases[1]}`, emoji, title, tier, canvases,
}));

const ONE_CANVAS = 'canvas-';
export const oneCanvasPlayId = (canvasId: string): string => `${ONE_CANVAS}${canvasId}`;

/** A play day, one session of a day, or one canvas picked by hand and played on its own (`oneCanvasPlayId`). */
export const getPlayDay = (id: string | undefined): PlayDay | undefined => {
  const session = getPlaySession(id);
  if (session) return sessionAsDay(session);
  const canvasId = id?.startsWith(ONE_CANVAS) ? id.slice(ONE_CANVAS.length) : undefined;
  const canvas = canvasId ? PLAY_CANVASES[canvasId] : undefined;
  return canvas ? { id: id!, emoji: '🧸', title: canvas.title, tier: canvas.tier, canvases: [canvasId!] } : PLAY_DAYS.find(d => d.id === id);
};

export const playDayNumber = (day: PlayDay): number => PLAY_DAYS.indexOf(day) + 1;

/** The day's canvases, without any a grown-up has voted to hold. A day with nothing left runs whole. */
export const playableCanvases = (day: PlayDay, held: readonly string[] = []): string[] => {
  const open = day.canvases.filter(id => PLAY_CANVASES[id] && !held.includes(id));
  return open.length ? open : [...day.canvases];
};
