/**
 * The hand skills a play day asks for, and the order a child learns them in (USER 2026-12-14: the mouse ladder is the
 * design for the whole daily practice, not only its first week). Every play canvas names the hardest move it needs,
 * and `playDays.test.ts` holds the days to the ladder below:
 *
 *   - Climb in order. A move comes only after the move it builds on has been played on enough earlier canvases
 *     (`after`, `bar`): the bar under it has filled. The first mouse week climbs a rung a day (PR 33); every later rung
 *     waits for three plays of the one below.
 *   - One new move at a time. A move still filling its bar (played on fewer than `BAR` canvases) is on at most one
 *     canvas of a day, and never beside a second unsettled move.
 *   - Never a new move on the new idea. The day's middle canvas only uses a move the child has already played.
 *   - Mix the hands. After the first week no day asks for one move three times, and no day has three canvases where
 *     the child must hold the mouse down and move it.
 */

import { PARTS_THINGS, partsId } from './partsCanvases';

export type MotorStep =
  | 'tap' | 'hold' | 'pull' | 'drag-to-one' | 'drag-to-choice' | 'fit'
  | 'dab' | 'draw' | 'trace'
  | 'tap-in-time' | 'keys' | 'speak' | 'build';

export interface MotorRung {
  /** What the child does, in Chris's words for the ladder. */
  does: string;
  /** The move this one builds on. */
  after?: MotorStep;
  /** How many earlier canvases must have used `after` before this move comes. */
  bar?: number;
  /** The move asks the child to hold the mouse (or a finger) down and move it. */
  moving?: boolean;
  /** The canvas that brings the move in, the easiest one that asks for it. */
  intro?: string;
}

/** A move is settled once it has been played on this many canvases. */
export const BAR = 3;

export const MOTOR_LADDER: Record<MotorStep, MotorRung> = {
  // Clicking and holding
  tap: { does: 'click or tap a big thing, or tap one picture of a few' },
  hold: { does: 'press and keep holding while a bar fills', after: 'tap', bar: 1, intro: 'power-up-robot' },
  'tap-in-time': { does: 'tap on a signal or to a beat, and wait when told to', after: 'tap', bar: BAR, intro: 'freeze-dance' },
  // Dragging
  pull: { does: 'hold and move, with nothing to aim at (a curtain, a sponge)', after: 'hold', bar: 1, moving: true, intro: 'open-the-curtains' },
  'drag-to-one': { does: 'drag things to one big place and let go', after: 'pull', bar: 1, moving: true, intro: 'cookie-for-bear' },
  // Sorting a few things into two or three baskets is this same move, more times.
  'drag-to-choice': { does: 'drag a thing to the right one of a few places', after: 'drag-to-one', bar: BAR, moving: true, intro: 'puddle-jump' },
  fit: { does: 'drag a piece into a gap, a hole, a slot or a line that only it fits', after: 'drag-to-choice', bar: BAR, moving: true, intro: 'string-the-beads' },
  // An open build (USER 2026-12-17): many pieces, each dragged anywhere, moved again or given back, until the thing works.
  build: { does: 'put blocks anywhere to make something, move them and take them back', after: 'fit', bar: BAR, moving: true, intro: 'puppy-house' },
  // Drawing
  dab: { does: 'press to make a dot where it is wanted', after: 'tap', bar: BAR, intro: 'ladybug-spots' },
  draw: { does: 'draw a line, a ring or a shape freehand', after: 'pull', bar: BAR, moving: true, intro: 'ring-around' },
  trace: { does: 'keep the finger on a road, a maze or a letter, or join dots with lines', after: 'draw', bar: BAR, moving: true, intro: 'trace-the-road' },
  // Keys and voice
  keys: { does: 'press keys on a keyboard: the space bar and arrows first, then letters', after: 'tap', bar: BAR, intro: 'frog-keys' },
  speak: { does: 'say a word or speak up for the tutor to hear', intro: 'tell-puppy' },
};

/** The hardest move each play canvas asks for. Taps to press Check are not counted: every canvas has those. */
export const CANVAS_MOTOR: Record<string, MotorStep> = {
  'who-pulls': 'drag-to-choice',
  // tap
  'pop-the-bubbles': 'tap', 'wake-the-puppy': 'tap', 'first-this-then-that': 'tap', 'find-my-friend': 'tap',
  'sandwich-shop': 'tap', 'who-is-sleeping': 'tap', 'not-that-one': 'tap', 'silly-picture': 'tap', 'open-and-shut': 'tap',
  'balloon-size': 'tap', 'bedtime-bear': 'tap', 'three-pigs-next': 'tap', 'start-the-book': 'tap', 'just-right': 'tap',
  'tell-the-tale': 'tap', 'who-said-that': 'tap', 'clap-the-word': 'tap', 'what-makes-it-jump': 'tap', 'robot-talk': 'tap',
  'word-steps': 'tap', 'same-sign': 'tap', 'letter-hunt': 'tap', 'is-it-writing': 'tap', 'all-gone': 'tap',
  'quick-look': 'tap', 'digger-scoops': 'tap', 'load-the-ship': 'tap', 'carrots-for-rabbit': 'tap', 'ducks-in-the-pond': 'tap',
  'number-doors': 'tap', 'frogs-under-the-log': 'tap', 'bear-board': 'tap', 'fill-five-seats': 'tap',
  'show-fingers': 'tap', 'birthday-candles': 'tap', 'shape-hunt': 'tap', 'block-ruler': 'tap', 'turn-the-tiles': 'tap',
  'crane-pull': 'tap', 'front-or-back': 'tap', 'which-truck': 'tap', 'five-senses': 'tap', 'how-does-bear-feel': 'tap',
  'help-a-friend': 'tap', 'ask-a-grown-up': 'tap', 'how-would-it-feel': 'tap', 'where-did-it-go': 'tap',
  'memory-pairs': 'tap', 'odd-one-out': 'tap', 'what-is-missing': 'tap', 'little-shop': 'tap', 'lost-hat': 'tap',
  'follow-the-arrows': 'tap', 'peekaboo-box': 'tap', 'firefly-lights': 'tap', 'cup-shuffle': 'tap',
  'pop-the-balloon': 'tap', 'loud-and-soft': 'tap', 'paint-pots': 'tap', 'copy-the-tune': 'tap', 'drum-machine': 'tap',
  'big-bell-little-bell': 'tap', 'make-a-monster': 'tap', 'count-the-chicks': 'tap', 'how-many-bugs': 'tap', 'in-the-tent': 'tap',
  // tap in time
  'simon-bear': 'tap-in-time', 'echo-drums': 'tap-in-time', 'march-with-the-band': 'tap-in-time',
  'freeze-dance': 'tap-in-time', 'my-turn-your-turn': 'tap-in-time',
  // hold
  'power-up-robot': 'hold', 'blow-up-balloon': 'hold', 'fill-the-cup': 'hold', 'smell-the-flower': 'hold', 'stop-and-go': 'hold',
  // pull
  'open-the-curtains': 'pull', 'wipe-the-window': 'pull',
  // drag to one place
  'cookie-for-bear': 'drag-to-one', 'ball-in-the-box': 'drag-to-one', 'press-the-button': 'drag-to-one',
  'feed-the-hippo': 'drag-to-one', 'biscuits-for-the-dog': 'drag-to-one', 'fuel-the-rocket': 'drag-to-one', 'give-the-same': 'drag-to-one',
  'leave-some': 'drag-to-one', 'fill-the-dump-truck': 'drag-to-one', 'grow-a-flower': 'drag-to-one', 'pack-for-grandma': 'drag-to-one',
  'load-the-truck': 'drag-to-one', 'silly-soup': 'drag-to-one',
  // drag to the right one of a few places
  'ice-pops': 'drag-to-choice', 'tree-through-the-year': 'drag-to-choice',
  'hungry-chicks': 'drag-to-choice', 'puppy-needs': 'drag-to-choice', 'bear-senses': 'drag-to-one',
  'puddle-jump': 'drag-to-choice', 'octopus-hide': 'drag-to-choice', 'where-is-kitty': 'drag-to-choice',
  'behind-the-tree': 'drag-to-choice', 'lunch-line': 'drag-to-choice', 'up-and-down': 'drag-to-choice',
  'sticker-on-teddy': 'drag-to-choice', 'what-is-it-for': 'drag-to-choice', 'who-needs-it': 'drag-to-choice',
  'what-happened': 'drag-to-choice', 'bunnys-day': 'drag-to-choice', 'what-made-that': 'drag-to-choice',
  'what-could-help': 'drag-to-choice', 'rhyme-pairs': 'drag-to-choice', 'rain-and-bow': 'drag-to-choice',
  'sound-boxes': 'drag-to-choice', 'sound-spy': 'drag-to-choice', 'same-fish': 'drag-to-choice',
  'letter-twins': 'drag-to-choice', 'letter-cookies': 'drag-to-choice', 'more-fish': 'drag-to-choice',
  'who-has-more': 'drag-to-choice', 'domino-match': 'drag-to-choice', 'lion-wants-more': 'drag-to-choice',
  'shadow-match': 'drag-to-choice', 'ladder-up': 'drag-to-choice', 'find-my-mama': 'drag-to-choice',
  'what-to-wear': 'drag-to-choice', 'whose-footprint': 'drag-to-choice', 'what-is-inside': 'drag-to-choice',
  'boo-boo-bandage': 'drag-to-choice', 'faces-for-friends': 'drag-to-choice', 'the-right-present': 'drag-to-choice',
  'who-is-alone': 'drag-to-choice', 'make-it-right': 'drag-to-choice', 'toy-map': 'drag-to-choice',
  'hide-by-color': 'drag-to-choice',
  // drag to a choice of places, several times over (sorting)
  'first-letter': 'drag-to-choice', 'finish-the-word': 'drag-to-choice', 'all-letter-post': 'drag-to-choice', 'case-jars': 'drag-to-choice',
  'first-sound-basket': 'drag-to-choice', 'big-and-little-letters': 'drag-to-choice', 'letter-board': 'drag-to-choice', 'fire-truck-each': 'drag-to-choice',
  'bone-for-each-dog': 'drag-to-choice', 'hard-hats': 'drag-to-choice', 'big-bed-small-bed': 'drag-to-choice', 'three-bears-beds': 'drag-to-choice',
  'boat-or-truck': 'drag-to-choice', 'oops-move-it': 'drag-to-choice', 'dino-bedtime': 'drag-to-choice', 'sock-baskets': 'drag-to-choice',
  'rocks-and-logs': 'drag-to-choice', 'sink-or-float': 'drag-to-choice', 'who-lives-here': 'drag-to-choice', 'day-or-night': 'drag-to-choice',
  'which-is-heavier': 'drag-to-choice', 'alive-or-not': 'drag-to-choice', 'lunch-for-friends': 'drag-to-choice', 'magnet-box': 'drag-to-choice',
  'roll-or-stay': 'drag-to-choice', 'share-the-grapes': 'drag-to-choice', 'switch-the-rule': 'drag-to-choice',
  // fit: a piece into the one gap, hole, slot or line it fits
  'string-the-beads': 'fit', 'toy-shelf': 'fit', 'opposite-pairs': 'fit', 'story-train': 'fit', 'name-tag': 'fit',
  'letter-maker': 'fit', 'mend-the-letter': 'fit', 'alphabet-bug': 'fit', 'number-train': 'fit',
  'picture-puzzle': 'fit', 'build-a-rocket': 'fit', 'dino-dance': 'fit', 'mend-the-track': 'fit', 'shape-box': 'fit',
  'two-halves': 'fit', 'next-train-car': 'fit', 'build-the-house': 'fit', 'longer-snake': 'fit',
  'copy-the-tower': 'fit', 'tower-to-the-nest': 'fit', 'party-flags': 'fit', 'how-it-grows': 'fit',
  'make-a-snowman': 'fit', 'butterfly-wings': 'fit', 'rainbow-gap': 'fit',
  // build: blocks anywhere, many builds right
  'puppy-house': 'build', 'turtle-steps': 'build', 'teddy-raft': 'build', 'snowman-shade': 'build', 'river-bridge': 'build',
  'chick-pen': 'build', 'marble-run': 'build',
  // drawing
  'ladybug-spots': 'dab',
  'ring-around': 'draw', 'chalk-shapes': 'draw', 'fence-the-lambs': 'draw', 'fence-the-sheep': 'draw', 'draw-a-face': 'draw',
  'trace-the-road': 'trace', 'letter-trails': 'trace', 'draw-the-shape': 'trace', 'number-roads': 'trace',
  'star-pictures': 'trace', 'bunny-maze': 'trace',
  // keys and voice
  'frog-keys': 'keys', 'key-letters': 'keys',
  'tell-puppy': 'speak', 'copy-kitty': 'speak', 'soft-voice-big-voice': 'speak', 'count-out-loud': 'speak',
  // the literacy ladder (USER 2026-12-22)
  'abc-a-to-g': 'fit', 'abc-h-to-n': 'fit', 'abc-o-to-u': 'fit', 'abc-v-to-z': 'fit', 'peg-the-sentence': 'fit',
  'book-fox-and-hen': 'drag-to-choice', 'book-pig-and-cat': 'drag-to-choice', 'read-a-few-words': 'drag-to-choice',
  'read-mixed-short-words': 'drag-to-choice', 'read-short-a': 'drag-to-choice', 'read-short-e': 'drag-to-choice',
  'read-short-i': 'drag-to-choice', 'read-short-o': 'drag-to-choice', 'read-short-u': 'drag-to-choice',
  'letter-post': 'drag-to-choice', 'label-it': 'drag-to-choice',
  'count-the-sounds': 'drag-to-one', 'finish-the-rhyme': 'drag-to-one', 'letter-names-bjw': 'drag-to-one',
  'letter-names-ipn': 'drag-to-one', 'letter-names-keh': 'drag-to-one', 'letter-names-mdc': 'drag-to-one',
  'letter-names-rgo': 'drag-to-one', 'letter-names-sat': 'drag-to-one', 'letter-names-ulf': 'drag-to-one',
  'letter-names-vyz': 'drag-to-one', 'letter-names-xqs': 'drag-to-one', 'letter-sounds-bjw': 'drag-to-one',
  'letter-sounds-ipn': 'drag-to-one', 'letter-sounds-keh': 'drag-to-one', 'letter-sounds-mdc': 'drag-to-one',
  'letter-sounds-rgo': 'drag-to-one', 'letter-sounds-sat': 'drag-to-one', 'letter-sounds-ulf': 'drag-to-one',
  'letter-sounds-vyz': 'drag-to-one', 'sight-words-can-we-like': 'drag-to-one',
  'sight-words-i-see-the': 'drag-to-one', 'sight-words-is-it-in': 'drag-to-one',
  'sight-words-my-go-to': 'drag-to-one', 'sight-words-you-and-a': 'drag-to-one', 'rhyme-house': 'drag-to-one',
  'do-they-rhyme': 'tap', 'drive-a-sound-away': 'tap', 'drive-a-word-away': 'tap', 'let-go-the-odd-one': 'tap',
  'partners-look-alikes': 'tap', 'partners-look-alikes-2': 'tap', 'partners-small-aerdg': 'tap',
  'partners-small-mnhl': 'tap', 'partners-small-tfijy': 'tap', 'slide-and-read': 'tap',
  'three-sounds-one-word': 'tap', 'two-sounds-one-word': 'tap', 'word-in-two-pieces': 'tap', 'print-page': 'tap',
  'make-the-opposite': 'tap', 'riddle-cards': 'tap',
  'first-sound-hold': 'speak', 'first-sound-quick': 'speak', 'last-sound': 'speak', 'middle-sound': 'speak',
  'say-the-names-ehrgo': 'speak', 'say-the-names-nmdck': 'speak', 'say-the-names-satip': 'speak',
  'say-the-names-ulfbj': 'speak', 'say-the-names-wvyzx': 'speak', 'say-the-sounds-erogk': 'speak',
  'say-the-sounds-nmdch': 'speak', 'say-the-sounds-satip': 'speak', 'say-the-sounds-ulfbj': 'speak',
  'say-the-sounds-wvyzn': 'speak',
  'trace-curves': 'trace', 'trace-humps': 'trace', 'trace-round': 'trace', 'trace-slants': 'trace',
  'trace-straight': 'trace', 'trace-tails': 'trace',
  'partners-tricky-bdpq': 'tap', 'middle-sound-2': 'speak', 'read-two-letters': 'speak',
  'read-x-at-the-end': 'drag-to-choice', 'read-two-words': 'drag-to-choice', 'read-one-sentence': 'drag-to-choice',
  'more-two-words': 'drag-to-choice', 'more-sentences': 'drag-to-choice', 'read-a-or-i': 'drag-to-choice',
  'read-o-or-u': 'drag-to-choice', 'read-e-or-i': 'drag-to-choice', 'last-letter': 'drag-to-one', 'middle-letter': 'drag-to-one',
  'short-a-words': 'fit', 'short-e-words': 'fit', 'short-i-words': 'fit', 'short-o-words': 'fit', 'short-u-words': 'fit',
  'change-a-letter': 'fit', 'word-family': 'drag-to-one', 'make-a-word': 'fit',
  ...Object.fromEntries(PARTS_THINGS.map(x => [partsId(x), 'tap' as const])),
};
