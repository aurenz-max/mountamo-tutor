/**
 * Things Lumina can show in all three of its views (service/pictures/look.ts): the whole thing, one colour for each part, and
 * its inside. They are drawn from one 3D model with one camera, so they lie exactly over each other.
 * `scripts/drawing-views.mjs` makes the files and the list from the drawing library.
 */
import list from './views.json';
import type { PictureView } from '../service/pictures/look';

export interface ThingView { file: string; says: string; labels: { name: string; color: string; /** What the tutor says about the part to a child who cannot read. */ tells?: string; x: number; y: number; put?: { x: number; y: number } }[] }
export interface ViewedThing { id: string; width: number; height: number; views: Partial<Record<PictureView, ThingView>> }

const rows = list as unknown as Record<string, Omit<ViewedThing, 'id'> & { words: string[] }>;

export const viewedThing = (id: string | undefined): ViewedThing | null => (id && Object.hasOwn(rows, id) ? { id, ...rows[id] } : null);

/** What the tutor says when a child taps a part: its name, and one short sentence about it. Null for a thing or a part we do not have. */
export function partLine(id: string, part: string, view?: string): string | null {
  // One name can mean two things: an apple's stem outside, and where the water came in inside.
  const views = viewedThing(id)?.views ?? {}, shown = views[view as PictureView]?.labels ?? [];
  const label = [...shown, ...Object.values(views).flatMap(v => v.labels)].find(l => l.name === part);
  return label ? [`${label.name}.`, label.tells].filter(Boolean).join(' ') : null;
}

/** Names that hold a thing's word and mean something else, or a kind of it that is built differently. */
const OTHER = new RegExp(`\\b(${[
  '(to )?train (a|an|the|your|my) (dog|puppy|horse|pony)', 'digger (wasp|bee)', 'brussels? sprout', '(cable|electric|toy|solar|police) car', 'car wash', '(sandhill|whooping|paper|origami|tower) crane',
  '(inclined|coordinate|number|flat|geometric|paper) plane', 'jet (stream|ski|lag)', '(ceiling|hand|paper|sports|football) fan', 'computer (science|scientist|program|programmer|game|code|coding|virus|mouse|network)',
  '(pirate|cruise|sailing|battle|war|viking) ship', '(city|electric|double decker) bus', 'van gogh', '(dirt|motor|exercise) bike', '(to|you|we|they|your|brain) train', 'train (a|an|the|your|my|for|to)', '(bullet|maglev|subway|toy|electric) train', 'submarine sandwich', 'radio (wave|telescope|station)', 'telescope array',
  // Animals and bodies.
  '(polar|panda|teddy|gummy|koala|water|three|the 3) bear', '(baseball|cricket|softball|wooden|tee ball) bat', 'bat and (a )?ball', '(hot|corn|prairie) dog', 'guinea pig', 'piggy bank', '(three|3) little pig', 'red panda', '(sea|mountain) lion', 'cat (scan|tail|fish)', 'monkey (bar|wrench)', '(rocking|sea|toy) horse', 'horse power', 'horse and (a )?buggy', '(rubber|toy|decoy) duck', 'duck tape', 'arctic fox', 'flying (squirrel|fish|fox)', '(killer|sperm) whale', 'whale shark', 'tiger (shark|lily)', 'zebra (crossing|mussel|fish)', '(leopard|elephant|wax|rubber) seal', 'seal (a|an|the|up|in|it|your|ing)', '(computer|wireless|optical) (mouse|mice)', '(mouse|rat) (trap|pad|race)',
  'chicken (nugget|soup|pox|coop|wing)', '(jelly|star|cuttle|clown|puffer|angler|cray|shell|lion) fish', 'fish (tank|bowl|stick|hook)', 'fishing', 'spider (monkey|plant|man)', 'spelling bee', 'butterfly (stroke|net|kite)', '(software|computer|program|code) bug', 'bug (in|report|fix)', '(silk|glow|ring|tape|inch|gummy|book) worm', 'worm (hole|gear)', '(hermit|horseshoe) crab', 'sea turtle', 'bird (house|bath|feeder)', '(boiled|fried|scrambled|easter|chocolate|frog|fish|insect|turtle|spider) egg', 'egg (carton|drop|hunt|salad)',
  '(clock|watch|minute|hour|second) hand', 'hand of (a|the) clock', 'hands? on', 'by hand', 'hand (made|writing|bag|shake|rail)', 'finger (paint|painting|puppet)', '(table|chair|triangle) leg', 'legs? of (a|an|the)( right)? (table|chair|triangle|race|trip|journey)', '(square|cubic|board) (foot|feet)', '(foot|feet) (and|to|in|long|tall|high|deep|wide|per)', 'foot (ball|print|note|ruler|race)', '(inches|yards|meters|miles) (and|to|in) (foot|feet)', '(gear|saw|comb|zipper|cog) (tooth|teeth)', '(tooth|teeth) (of|on) (a|the) (gear|saw|comb|zipper|cog)', 'tooth (fairy|paste|brush|pick)', 'nose cone',
  '(the )?heart of (a|an|the|it|every|any)', 'by heart', 'heart (shape|shaped|land|burn|symbol|rate)s?', 'eyes? of (a|an|the) (storm|hurricane|tornado|cyclone|typhoon|needle|potato)', 'hooks? and eyes?', 'eye (contact|level|glasses|witness|lash|brow)', '(bull s|bulls|private|bird s|birds) eye', 'black eyed', 'brain (train|training|teaser|storm|storming|break|coral)', 'skeleton (key|crew|code|program|outline)', 'iron lung', 'lung fish',
  // Plants.
  '(family|factor|christmas|decision|probability|palm|pine|fir) tree', 'tree (diagram|house|map)', 'log (cabin|in|on|out|book)', 'leaf (blower|spring)', '(gold|loose) leaf', '(sun|moon|star|temperature|water|sea|level|tide|price|smoke|air|balloon|it|they|he|she|that) rose', 'rose (gold|to|up|from)', 'apple (pie|computer|watch|phone|sauce)', 'pine apple', 'crab apple', 'sweet potato', 'potato (chip|battery|clock|head)', 'peanut butter', 'pop corn', 'corn (maze|starch|syrup)', 'lemonade stand', '(pumpkin|cherry|peach) pie', 'mushroom cloud', 'black eyed pea', 'back ?bone', 'bone (dry|china)',
].join('|')})(e?s)?\\b`, 'g');

/** Every word that names a thing, longest first, so that "dump truck" is read before "truck". */
const WORDS = Object.entries(rows).flatMap(([id, t]) => t.words.map(word => ({ id, word }))).sort((a, b) => b.word.length - a.word.length);

/** Parts of a body: "an owl's eyes" is about the owl. */
const INSIDES = new Set(['heart-organ', 'eyeball', 'skeleton', 'brain', 'lungs']);

/** The thing a topic is about, when it names exactly one that has views. */
export function viewedThingIn(topic: string): string | undefined {
  let said = ` ${topic.toLowerCase().replace(/[^a-z]+/g, ' ').replace(OTHER, ' ')} `;
  const found = new Set<string>();
  for (const { id, word } of WORDS) {
    const left = said.replace(new RegExp(` ${word}(e?s)? `, 'g'), ' | ');
    if (left !== said) { found.add(id); said = left; }
  }
  const all = Array.from(found), about = all.length > 1 ? all.filter(id => !INSIDES.has(id)) : all;
  return about.length === 1 ? about[0] : undefined;
}
