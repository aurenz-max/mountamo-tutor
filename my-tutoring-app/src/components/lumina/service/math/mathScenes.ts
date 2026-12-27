/**
 * Scenes for the older number tools (USER 2026-12-27: "those are relatively ancient primitives compared to AI now, can
 * we elevate what they are doing?"). A scene gives a bare count a reason: seven eggs go in the egg box, four cars park,
 * the tray takes ten cupcakes. The tool stays the same, its counters become the thing, and the ask says where they go.
 *
 * Code picks the scene, never the numbers' author: a scene only changes the words and the pictures, so the key, the
 * judge and the misses are untouched. Every scene's thing has a Lumina drawing (`things/things.ts`), so the frame keeps
 * the one Lumina look (principle 7) and needs no picture lookup while a child waits.
 *
 * Pure: the generator, the domain, the boss and the component read it.
 */

export interface MathScene {
  id: string;
  /** One of the thing, as said: "egg". */
  one: string;
  /** More than one: "eggs". */
  many: string;
  /** The emoji whose Lumina drawing is the counter (`drawnThing`). */
  emoji: string;
  /** Where they go, as said after "put seven eggs": "in the egg box". */
  into: string;
  /** The place on its own, as the subject of a sentence: "the egg box". */
  place: string;
  /** Words in a lesson's topic that call for this scene first. */
  topics: readonly string[];
}

/** Places with ten spots, so the frame is the place itself. */
export const TEN_FRAME_SCENES: readonly MathScene[] = [
  { id: 'eggs', one: 'egg', many: 'eggs', emoji: '🥚', into: 'in the egg box', place: 'the egg box', topics: ['egg', 'farm', 'hen', 'chicken', 'breakfast', 'kitchen'] },
  { id: 'cupcakes', one: 'cupcake', many: 'cupcakes', emoji: '🧁', into: 'on the baking tray', place: 'the baking tray', topics: ['cake', 'bake', 'party', 'birthday', 'bakery'] },
  { id: 'cars', one: 'car', many: 'cars', emoji: '🚗', into: 'in the car park', place: 'the car park', topics: ['car', 'park', 'road', 'vehicle', 'town', 'city', 'drive'] },
  { id: 'apples', one: 'apple', many: 'apples', emoji: '🍎', into: 'in the apple box', place: 'the apple box', topics: ['apple', 'fruit', 'orchard', 'tree', 'harvest', 'autumn', 'fall'] },
  { id: 'chicks', one: 'chick', many: 'chicks', emoji: '🐣', into: 'in the nest boxes', place: 'the nest boxes', topics: ['chick', 'bird', 'nest', 'spring', 'hatch'] },
  { id: 'strawberries', one: 'strawberry', many: 'strawberries', emoji: '🍓', into: 'in the berry box', place: 'the berry box', topics: ['berry', 'strawberr', 'garden', 'picnic', 'summer'] },
];

const hash = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

/** The scene a lesson's topic calls for, else one chosen by the topic's words so a lesson keeps the same scene. */
export function sceneForTopic(scenes: readonly MathScene[], topic: string, salt = ''): MathScene {
  const said = topic.toLowerCase();
  const named = scenes.find(s => s.topics.some(t => said.includes(t)));
  return named ?? scenes[hash(`${said}|${salt}`) % scenes.length];
}

export const sceneById = (scenes: readonly MathScene[], id: unknown): MathScene | undefined =>
  typeof id === 'string' ? scenes.find(s => s.id === id) : undefined;

/** "one egg", "seven eggs": the thing after a number word. */
export const thingsWord = (scene: MathScene, n: number) => (n === 1 ? scene.one : scene.many);
