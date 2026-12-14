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
 */
import { PLAY_CANVASES, type PlayTier } from './playCanvases';

export interface PlayDay {
  id: string;
  emoji: string;
  /** What the child hears the day called. */
  title: string;
  tier: PlayTier;
  canvases: readonly string[];
}

/** How many days later a canvas may come back. */
export const REST_DAYS = 5;
/** The same cap a curated preschool lesson puts on one canvas (`PRESCHOOL_LESSON.perCanvas`). */
export const PLAY_PROBLEMS_PER_CANVAS = 4;

const DAYS: Array<[emoji: string, title: string, tier: PlayTier, warmUp: string, think: string, finish: string]> = [
  // The mouse ladder first (USER 2026-12-14): a click, then press and hold (a bar that fills), then hold and pull with
  // nothing to aim at, then a short aimed drag, and only then the toy box. Each day's other two canvases use no more
  // than that day's hand skill: taps until day 2, holds from day 2, the first drag on day 3.
  ['📦', 'Peekaboo Box Day', 'age-3', 'pop-the-bubbles', 'peekaboo-box', 'bedtime-bear'],
  ['🌬️', 'Pump It Up Day', 'age-3', 'power-up-robot', 'blow-up-balloon', 'wake-the-puppy'],
  ['🙈', 'Peekaboo Day', 'age-3', 'open-the-curtains', 'where-did-it-go', 'open-and-shut'],
  ['🎩', 'Lost Hat Day', 'age-3', 'cookie-for-bear', 'lost-hat', 'smell-the-flower'],
  ['🧸', 'Toy Box Day', 'age-3', 'ball-in-the-box', 'shape-box', 'who-is-sleeping'],
  ['👀', 'Look Quick Day', 'age-3', 'pop-the-bubbles', 'quick-look', 'tell-puppy'],
  ['🐶', 'Cats and Dogs Day', 'age-3', 'who-said-that', 'bone-for-each-dog', 'where-is-kitty'],
  ['🎈', 'Balloon Day', 'age-3', 'power-up-robot', 'sock-baskets', 'how-does-bear-feel'],
  ['🐻', 'Teddy Day', 'age-3', 'open-the-curtains', 'big-bed-small-bed', 'sticker-on-teddy'],
  ['🌦️', 'Rain and Sun Day', 'age-3', 'cookie-for-bear', 'what-to-wear', 'bunnys-day'],
  ['🦛', 'Hungry Hippo Day', 'age-3', 'ball-in-the-box', 'feed-the-hippo', 'who-is-alone'],
  ['🐣', 'Baby Animals Day', 'age-3', 'puddle-jump', 'find-my-mama', 'up-and-down'],
  ['🧩', 'Put It Together Day', 'age-3', 'ladybug-spots', 'two-halves', 'who-is-sleeping'],
  ['🦕', 'Dino Bedtime Day', 'age-3', 'soft-voice-big-voice', 'dino-bedtime', 'wake-the-puppy'],
  ['🛑', 'Round and Round Day', 'age-3', 'ring-around', 'same-sign', 'where-is-kitty'],
  ['🚒', 'Fire Truck Day', 'age-3', 'loud-and-soft', 'fire-truck-each', 'boo-boo-bandage'],
  ['🛤️', 'Mend the Track Day', 'age-3', 'string-the-beads', 'mend-the-track', 'sticker-on-teddy'],
  ['🐠', 'Fishy Friends Day', 'age-3', 'hide-by-color', 'same-fish', 'octopus-hide'],
  ['🚀', 'Build a Rocket Day', 'age-3', 'ball-in-the-box', 'build-a-rocket', 'tell-puppy'],
  ['🦒', 'Shadow Day', 'age-3', 'pop-the-balloon', 'shadow-match', 'where-is-kitty'],
  ['🙃', 'Oops Day', 'age-3', 'what-makes-it-jump', 'oops-move-it', 'just-right'],
  ['⛵', 'Water, Road or Sky Day', 'age-3', 'string-the-beads', 'boat-or-truck', 'how-does-bear-feel'],
  ['🍽️', 'Lunch for Friends Day', 'age-3', 'wipe-the-window', 'lunch-for-friends', 'who-is-sleeping'],
  ['🍩', 'Letter Cookies Day', 'age-3', 'big-bell-little-bell', 'letter-cookies', 'who-needs-it'],

  ['🚜', 'Digger Day', 'age-4', 'press-the-button', 'digger-scoops', 'what-is-it-for'],
  ['🦊', 'Forest Friends Day', 'age-4', 'who-said-that', 'who-lives-here', 'behind-the-tree'],
  ['👷', 'Hard Hat Day', 'age-4', 'trace-the-road', 'hard-hats', 'simon-bear'],
  ['🐷', 'Bears and Pigs Day', 'age-4', 'loud-and-soft', 'three-bears-beds', 'three-pigs-next'],
  ['🐰', 'Bunny Picnic Day', 'age-4', 'paint-pots', 'carrots-for-rabbit', 'share-the-grapes'],
  ['🚚', 'Big Noisy Trucks Day', 'age-4', 'echo-drums', 'which-truck', 'stop-and-go'],
  ['💦', 'Splash Day', 'age-4', 'wipe-the-window', 'sink-or-float', 'what-happened'],
  ['🚂', 'Train Day', 'age-4', 'string-the-beads', 'next-train-car', 'simon-bear'],
  ['⛄', 'Snow Day', 'age-4', 'make-a-snowman', 'whose-footprint', 'how-would-it-feel'],
  ['🍇', 'Snack Time Day', 'age-4', 'feed-the-hippo', 'who-has-more', 'share-the-grapes'],
  ['🐦', 'All Gone Day', 'age-4', 'carrots-for-rabbit', 'all-gone', 'wake-the-puppy'],
  ['🚛', 'Dump Truck Day', 'age-4', 'press-the-button', 'fill-the-dump-truck', 'three-pigs-next'],
  ['🌲', 'Walk in the Woods Day', 'age-4', 'clap-the-word', 'rocks-and-logs', 'behind-the-tree'],
  ['🧦', 'Find the Pair Day', 'age-4', 'sock-baskets', 'memory-pairs', 'help-a-friend'],
  ['👯', 'Twins Day', 'age-4', 'echo-drums', 'letter-twins', 'silly-soup'],
  ['🤪', 'Funny One Out Day', 'age-4', 'paint-pots', 'odd-one-out', 'sticker-on-teddy'],
  ['🦖', 'Dino Dance Day', 'age-4', 'freeze-dance', 'dino-dance', 'copy-kitty'],
  ['🪜', 'Ladder Day', 'age-4', 'frog-keys', 'ladder-up', 'what-is-it-for'],
  ['🐘', 'Animal Parade Day', 'age-4', 'march-with-the-band', 'front-or-back', 'find-my-friend'],
  ['🐙', 'Under the Sea Day', 'age-4', 'echo-drums', 'more-fish', 'octopus-hide'],
  ['⛽', 'Blast Off Day', 'age-4', 'star-pictures', 'fuel-the-rocket', 'share-the-grapes'],
  ['🏗️', 'Crane Day', 'age-4', 'mend-the-track', 'crane-pull', 'help-a-friend'],
  ['🖼️', 'Jigsaw Day', 'age-4', 'paint-pots', 'picture-puzzle', 'who-is-sleeping'],
  ['🥕', 'Bunny Maze Day', 'age-4', 'string-the-beads', 'bunny-maze', 'wake-the-puppy'],
  ['🧁', 'Cupcake Day', 'age-4', 'draw-a-face', 'give-the-same', 'how-does-bear-feel'],
  ['🪺', 'Tower to the Nest Day', 'age-4', 'chalk-shapes', 'tower-to-the-nest', 'simon-bear'],
  ['🔠', 'Letter Maker Day', 'age-4', 'sound-boxes', 'letter-maker', 'the-right-present'],
  ['✏️', 'Is It Writing Day', 'age-4', 'fence-the-sheep', 'is-it-writing', 'what-could-help'],
  ['🥛', 'Cup Shuffle Day', 'age-4', 'make-a-monster', 'cup-shuffle', 'pack-for-grandma'],
  ['🧃', 'Juice Machine Day', 'age-4', 'frog-keys', 'fill-the-cup', 'stop-and-go'],

  ['🦆', 'Duck Pond Day', 'ready-for-k', 'ring-around', 'ducks-in-the-pond', 'first-this-then-that'],
  ['🚪', 'Knock Knock Day', 'ready-for-k', 'digger-scoops', 'number-doors', 'my-turn-your-turn'],
  ['🏠', 'Build a House Day', 'ready-for-k', 'trace-the-road', 'build-the-house', 'three-pigs-next'],
  ['🔤', 'Letter Hunt Day', 'ready-for-k', 'letter-trails', 'letter-hunt', 'silly-picture'],
  ['🐸', 'Froggy Day', 'ready-for-k', 'rhyme-pairs', 'frogs-under-the-log', 'not-that-one'],
  ['🌙', 'Sun and Moon Day', 'ready-for-k', 'copy-the-tune', 'day-or-night', 'bedtime-bear'],
  ['🐍', 'Long Snake, Long Train Day', 'ready-for-k', 'next-train-car', 'longer-snake', 'story-train'],
  ['🐔', 'Mother Hen Day', 'ready-for-k', 'first-sound-basket', 'big-and-little-letters', 'first-this-then-that'],
  ['⌨️', 'Keyboard Day', 'ready-for-k', 'frog-keys', 'key-letters', 'tell-puppy'],
  ['🏋️', 'Heavy Lifting Day', 'ready-for-k', 'fill-the-dump-truck', 'which-is-heavier', 'my-turn-your-turn'],
  ['🔍', 'Detective Day', 'ready-for-k', 'memory-pairs', 'what-is-missing', 'silly-picture'],
  ['🔀', 'Mix It Up Day', 'ready-for-k', 'draw-a-face', 'switch-the-rule', 'not-that-one'],
  ['🪨', 'Stepping Stones Day', 'ready-for-k', 'copy-the-tune', 'bear-board', 'lunch-line'],
  ['🍪', 'Cookie Day', 'ready-for-k', 'draw-the-shape', 'shape-hunt', 'story-train'],
  ['🌻', 'Garden Day', 'ready-for-k', 'first-sound-basket', 'alive-or-not', 'start-the-book'],
  ['🚌', 'Bus Day', 'ready-for-k', 'trace-the-road', 'fill-five-seats', 'my-turn-your-turn'],
  ['🌈', 'My Name Day', 'ready-for-k', 'rain-and-bow', 'name-tag', 'silly-picture'],
  ['🛒', 'Shopping Day', 'ready-for-k', 'rhyme-pairs', 'little-shop', 'ask-a-grown-up'],
  ['🔢', 'Number Train Day', 'ready-for-k', 'draw-the-shape', 'number-train', 'lunch-line'],
  ['🗣️', 'Count Out Loud Day', 'ready-for-k', 'freeze-dance', 'count-out-loud', 'tell-the-tale'],
  ['🗼', 'Copy the Tower Day', 'ready-for-k', 'butterfly-wings', 'copy-the-tower', 'load-the-truck'],
  ['🦋', 'How It Grows Day', 'ready-for-k', 'robot-talk', 'how-it-grows', 'what-made-that'],
  ['🍎', 'Leave Some for Bear Day', 'ready-for-k', 'copy-the-tune', 'leave-some', 'faces-for-friends'],
  ['➡️', 'Follow the Arrows Day', 'ready-for-k', 'letter-trails', 'follow-the-arrows', 'opposite-pairs'],
  ['🖐️', 'Fingers Day', 'ready-for-k', 'rain-and-bow', 'show-fingers', 'first-this-then-that'],
  ['👃', 'Five Senses Day', 'ready-for-k', 'draw-the-shape', 'five-senses', 'load-the-truck'],
  ['🔡', 'Letter Board Day', 'ready-for-k', 'butterfly-wings', 'letter-board', 'what-made-that'],
  ['🔧', 'Mend the Letter Day', 'ready-for-k', 'sound-spy', 'mend-the-letter', 'sandwich-shop'],
  ['🎂', 'Birthday Day', 'ready-for-k', 'fence-the-lambs', 'birthday-candles', 'story-train'],
  ['🎉', 'Party Flags Day', 'ready-for-k', 'copy-the-tune', 'party-flags', 'not-that-one'],
  ['🧲', 'Magnet Box Day', 'ready-for-k', 'robot-talk', 'magnet-box', 'ask-a-grown-up'],
  ['🗺️', 'Toy Map Day', 'ready-for-k', 'letter-trails', 'toy-map', 'faces-for-friends'],
  ['🎲', 'Domino Day', 'ready-for-k', 'number-roads', 'domino-match', 'balloon-size'],
  ['📏', 'Block Ruler Day', 'ready-for-k', 'drum-machine', 'block-ruler', 'tell-the-tale'],
  ['🛞', 'Roll or Stay Day', 'ready-for-k', 'sound-spy', 'roll-or-stay', 'make-it-right'],
  ['🐛', 'Alphabet Bug Day', 'ready-for-k', 'word-steps', 'alphabet-bug', 'toy-shelf'],
  ['🦁', 'Lion Wants More Day', 'ready-for-k', 'rainbow-gap', 'lion-wants-more', 'sandwich-shop'],
  ['🧩', 'Turn the Tiles Day', 'ready-for-k', 'number-roads', 'turn-the-tiles', 'what-made-that'],
  ['🎁', 'What Is Inside Day', 'ready-for-k', 'drum-machine', 'what-is-inside', 'story-train'],
  ['✨', 'Firefly Lights Day', 'ready-for-k', 'sound-spy', 'firefly-lights', 'not-that-one'],
];

/** A day is named for its new canvas, so adding a day in the middle renames no day a child has already played. */
export const PLAY_DAYS: readonly PlayDay[] = DAYS.map(([emoji, title, tier, ...canvases]) => ({
  id: `play-${canvases[1]}`, emoji, title, tier, canvases,
}));

const ONE_CANVAS = 'canvas-';
export const oneCanvasPlayId = (canvasId: string): string => `${ONE_CANVAS}${canvasId}`;

/** A play day, or one canvas picked by hand and played on its own (`oneCanvasPlayId`). */
export const getPlayDay = (id: string | undefined): PlayDay | undefined => {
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
