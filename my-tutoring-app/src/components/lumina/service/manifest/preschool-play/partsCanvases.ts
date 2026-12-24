/**
 * The "tap the parts" canvases, for a child who cannot read: a thing in Lumina's own drawing, whose parts light up when
 * tapped while the tutor says each name and one short sentence (USER 2026-12-24). This one file holds which things there
 * are, where each comes in, and every word around them, so the wording of all of them changes here at once:
 *   node scripts/canvas-parts.mjs     writes every spec again (then canvas-check, see the script)
 * What the tutor says about a part is `tells` in the drawing's own model.mjs, and how it is said is `partLine` (things/views.ts).
 */
import type { PlayCanvas, PlayTier } from './playCanvases';

export interface PartsThing {
  /** The thing in things/views.json. */
  thing: string;
  /** What a child calls it. It names the canvas too: `<call>-parts`. */
  call: string;
  tier: PlayTier;
  /** The parts to find must be easy to see and to touch on a phone (about 15 px across or more): not a heart behind the ribs.
   *  On the outside: one when there is an inside to look into. Two when there is not: the first in the
   *  colours, the second on the thing as it really looks. */
  find: readonly string[];
  /** The part to find inside. Absent: only the outside, for a three-year-old or a thing with nothing in it. */
  inside?: string;
  /** The play day that brings it in, by the canvas in its middle. Absent: it has a day of its own (playDays.ts). */
  day?: string;
}

const t = (tier: PlayTier) => (thing: string, call: string, find: string | string[], inside: string | null, day?: string): PartsThing =>
  ({ thing, call, tier, find: Array.isArray(find) ? find : [find], ...(inside ? { inside } : {}), ...(day ? { day } : {}) });
const three = t('age-3'), four = t('age-4'), ready = t('ready-for-k');

export const PARTS_THINGS: readonly PartsThing[] = [
  // Age 3: the outside only.
  three('ladybug', 'ladybug', ['Shell', 'Legs'], null, 'how-many-bugs'),
  three('hippo', 'hippo', ['Legs', 'Head'], null, 'feed-the-hippo'),
  three('dog', 'dog', ['Tail', 'Ear'], null, 'bone-for-each-dog'),
  three('teddy-bear', 'teddy', ['Tummy', 'Ears'], null, 'big-bed-small-bed'),
  three('duck', 'duck', ['Bill', 'Wing'], null, 'find-my-mama'),
  three('fish', 'fish', ['Tail', 'Body'], null, 'same-fish'),
  three('giraffe', 'giraffe', ['Neck', 'Legs'], null, 'shadow-match'),
  three('sunflower', 'flower', ['Petals', 'Stem'], null, 'grow-a-flower'),
  three('sailboat', 'boat', ['Water', 'Big sail'], null, 'boat-or-truck'),
  three('sandwich', 'sandwich', ['Cheese', 'Tomato'], null, 'lunch-for-friends'),
  three('chick', 'chick', ['Beak', 'Legs'], null, 'hungry-chicks'),
  // Age 4: outside, then inside.
  four('excavator', 'digger', 'Bucket', 'Engine'),
  four('fire-truck', 'fire truck', 'Ladder', 'Water tank'),
  four('squirrel', 'squirrel', 'Tail', 'Tummy', 'who-lives-here'),
  four('bulldozer', 'bulldozer', 'Blade', 'Engine', 'hard-hats'),
  four('rabbit', 'rabbit', 'Ear', 'Tummy', 'carrots-for-rabbit'),
  four('trash-truck', 'trash truck', 'Arms', 'Trash', 'which-truck'),
  four('tub', 'bathtub', 'Bubbles', 'Drain pipe', 'sink-or-float'),
  four('locomotive', 'train', 'Wheels', 'Engine', 'next-train-car'),
  four('dump-truck', 'dump truck', 'Box', 'Engine', 'fill-the-dump-truck'),
  four('tree', 'tree', 'Trunk', 'Roots', 'rocks-and-logs'),
  four('dinosaur', 'dinosaur', 'Tiny arms', 'Tail bones', 'dino-dance'),
  four('elephant', 'elephant', 'Trunk', 'Heart', 'front-or-back'),
  four('octopus', 'octopus', 'Arms', 'Ink bag', 'more-fish'),
  four('rocket', 'rocket', 'Flame', 'Seat', 'fuel-the-rocket'),
  four('crane-truck', 'crane', 'Hook', 'Cable', 'crane-pull'),
  four('helicopter', 'helicopter', 'Rotor', 'Seats', 'picture-puzzle'),
  four('igloo', 'igloo', 'Door', 'Snow bench', 'ice-pops'),
  four('bird', 'bird', 'Beak', 'Wing bones', 'tower-to-the-nest'),
  four('turtle', 'turtle', 'Shell', 'Ribs', 'turtle-steps'),
  four('ship', 'ship', 'Containers', 'Engine', 'load-the-ship'),
  four('washing-machine', 'washing machine', 'Door', 'Clothes', 'memory-pairs'),
  four('toaster', 'toaster', 'Toast', 'Hot wires', 'fill-the-cup'),
  // Ready for kindergarten, and the reading days.
  ready('house', 'house', 'Chimney', 'Fireplace', 'build-the-house'),
  ready('butterfly', 'butterfly', 'Front wing', 'Wing tubes', 'how-it-grows'),
  ready('frog', 'frog', 'Back leg', 'Tongue', 'frogs-under-the-log'),
  ready('owl', 'owl', 'Claws', 'Eyes', 'day-or-night'),
  ready('snake', 'snake', 'Tongue', 'Backbone', 'longer-snake'),
  ready('hand', 'hand', 'Thumb', 'Finger bones', 'show-fingers'),
  ready('computer', 'computer', 'Screen', 'Battery', 'key-letters'),
  ready('tractor', 'tractor', 'Big wheels', 'Engine', 'which-is-heavier'),
  ready('seedling', 'baby plant', 'New leaf', 'Roots', 'alive-or-not'),
  ready('school-bus', 'school bus', 'Stop sign', 'Seats', 'fill-five-seats'),
  ready('clock', 'clock', 'Long hand', 'Gears', 'count-out-loud'),
  ready('apple', 'apple', 'Stem', 'Seeds', 'leave-some'),
  ready('hen', 'hen', 'Comb', 'Egg', 'big-and-little-letters'),
  ready('ear', 'ear', 'Lobe', 'Ear drum', 'five-senses'),
  ready('cake', 'cake', 'Candles', 'Jam', 'birthday-candles'),
  ready('bike', 'bike', 'Pedals', 'Chain', 'roll-or-stay'),
  ready('caterpillar', 'caterpillar', 'Back feet', 'Tummy', 'abc-h-to-n'),
  ready('lion', 'lion', 'Mane', 'Voice box', 'lion-wants-more'),
  ready('gift', 'present', 'Bow', 'Ball', 'what-is-inside'),
  ready('flashlight', 'flashlight', 'Switch', 'Batteries', 'firefly-lights'),
  ready('snowman', 'snowman', ['Carrot nose', 'Scarf'], null, 'snowman-shade'),
  ready('bridge', 'bridge', ['Towers', 'Road'], null, 'river-bridge'),
  ready('robot', 'robot', 'Antenna', 'Battery', 'say-the-sounds-erogk'),
  ready('cat', 'cat', 'Whiskers', 'Tail bones', 'read-short-a'),
  ready('bee', 'bee', 'Wings', 'Honey tummy', 'letter-sounds-bjw'),
  ready('pig', 'pig', 'Ear', 'Heart', 'read-short-i'),
  ready('van', 'delivery van', 'Parcels', 'Battery', 'letter-sounds-vyz'),
  ready('fox', 'fox', 'Tail', 'Skull', 'read-x-at-the-end'),
  ready('spider', 'spider', 'Legs', 'Silk makers', 'short-e-words'),
  ready('elevator', 'elevator', 'Doors', 'Rope', 'number-doors'),
  ready('eyeball', 'eye', 'Pupil', 'Lens', 'what-is-missing'),
  ready('skeleton', 'skeleton', ['Skull', 'Ribs'], null, 'bear-senses'),
  ready('refrigerator', 'fridge', 'Big door', 'Food', 'little-shop'),
  ready('semi-truck', 'big truck', 'Trailer', 'Boxes', 'toy-map'),
  ready('race-car', 'race car', 'Back wing', 'Engine', 'sight-words-my-go-to'),
  ready('steam-train', 'steam train', 'Chimney', 'Fire', 'slide-and-read'),
  ready('submarine', 'submarine', 'Periscope', 'Batteries', 'read-short-u'),
];

export const partsId = (x: PartsThing): string => `${x.call.replace(/ /g, '-')}-parts`;

// ---- Every word around the pictures. ----
const COUNT = ['no', 'one', 'two', 'three'];
const low = (s: string) => s.toLowerCase();
/** "They dig" and "Ears" are many; "It digs" is one. */
const many = (name: string, tells: string) => /^(They|There are) /.test(tells) || /[^s]s$/.test(name);
const list = (names: readonly string[]) => names.map(n => `the ${low(n)}`).join(', ').replace(/, ([^,]*)$/, ' and $1');

export const PARTS_WORDS = {
  title: (x: PartsThing) => `${x.inside ? 'Inside the' : 'Parts of the'} ${x.call.replace(/\b[a-z]/g, c => c.toUpperCase())}`,
  meet: (x: PartsThing, want: number) => `Look at this ${x.call}! Tap ${COUNT[want]} parts to hear their names.`,
  meetInside: (want: number) => `Now we can see inside! Tap ${COUNT[want]} things in there.`,
  find: (name: string, tells: string) => (many(name, tells) ? `Where are the ${low(name)}? Tap them!` : `Where is the ${low(name)}? Tap it!`),
  /** What the child practises, for the grown-up and the record. */
  skill: (x: PartsThing) => `Tap the parts of a real ${x.call}${x.inside ? ', outside and then inside,' : ''} to hear each name and what it does, then find ${list([...x.find, ...(x.inside ? [x.inside] : [])])}. For a child who does not read yet.`,
};

const play = (x: PartsThing): PlayCanvas => ({ title: PARTS_WORDS.title(x), subject: 'SCIENCE', strand: 'Sorting and the world', tier: x.tier, skill: PARTS_WORDS.skill(x), once: true });

/** Their rows for playCanvases.ts, and the day each comes in on for playSessions.ts. */
export const PARTS_CANVASES: Record<string, PlayCanvas> = Object.fromEntries(PARTS_THINGS.map(x => [partsId(x), play(x)]));
export const PARTS_DAYS: Record<string, string> = Object.fromEntries(PARTS_THINGS.filter(x => x.day).map(x => [partsId(x), `play-${x.day}`]));
