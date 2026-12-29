/** The library's drawings a lesson is about, read from its topic and objectives in code. Client-safe. */
import { drawnThingNamed, type DrawnThing } from './things';
import { viewedThing, viewedThingIn } from './views';

/** Words that name a drawing but are not what a sentence is about ("a key idea", "at the top"). */
const NOT_THINGS = new Set(['key', 'top', 'can', 'fly', 'ring', 'pin', 'tie', 'saw', 'net', 'log', 'light', 'hand', 'fan', 'box', 'block', 'web', 'seal', 'park', 'watch', 'play', 'face', 'eye', 'eyes', 'ear', 'foot', 'leg', 'picture', 'pictures', 'book', 'letter', 'letters', 'card', 'cards', 'star', 'heart', 'check', 'person', 'child', 'boy', 'girl', 'people']);
/** "exavators" is "excavator" (Chris typed it, 12-28): one letter out in a long word, or two in a very long one. */
function nearly(a: string, b: string): boolean {
  const most = b.length >= 9 ? 2 : b.length >= 6 ? 1 : 0;
  if (!most || Math.abs(a.length - b.length) > most) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length] <= most;
}

/** The topic with a misspelled word put right from the lesson's own words, which the lesson writer spells. */
function spelled(topic: string, objectives: readonly string[]): string {
  const known = Array.from(new Set(objectives.join(' ').toLowerCase().match(/[a-z]{6,}/g) ?? [])).filter(w => viewedThingIn(w));
  return topic.replace(/[a-z]{6,}/gi, w => (viewedThingIn(w) ? w : known.find(k => nearly(w.toLowerCase(), k)) ?? w));
}

type Parted = { thing: string; parts: string[] };
/** The lesson's thing with a parts view: the first of `thingsWithParts`. */
export const thingWithParts = (topic: string, objectives: readonly string[]): Parted | null => thingsWithParts(topic, objectives)[0] ?? null;

/** Every thing with a parts view the lesson is about ("excavators and dump trucks" is about two). The topic decides; else the objectives, where a thing that is itself a part of
 *  another one found (an excavator's bucket) gives way to it. */
export function thingsWithParts(topic: string, objectives: readonly string[]): Parted[] {
  const found = (texts: readonly string[]) => Array.from(new Set(texts
    // "Excavators and backhoes" names one we have in parts and one we do not: read each side of an "and" or a comma too.
    .flatMap(text => [text, ...text.split(/,|\band\b|&|\bor\b|\bvs\.?\b/i)]).map(viewedThingIn)))
    .flatMap(thing => {
      const parts = viewedThing(thing)?.views.parts?.labels.map(l => l.name) ?? [];
      return thing && parts.length >= 3 ? [{ thing, parts }] : [];
    });
  const inTopic = found([spelled(topic, objectives)]);
  if (inTopic.length) return inTopic.filter((t, i) => inTopic.findIndex(o => o.thing === t.thing) === i);
  const things = found(objectives);
  const one = things.find(t => !things.some(o => o !== t && o.parts.some(p => p.toLowerCase() === t.thing.replace(/-/g, ' ')))) ?? things[0];
  return one ? [one] : [];
}

/** Drawings of the things a text names, in its order: longest name first, so "fire truck" is not read as "truck". */
export function thingsNamed(texts: readonly string[], most: number): { name: string; drawn: DrawnThing }[] {
  const found: { name: string; drawn: DrawnThing }[] = [];
  for (const text of texts) {
    const plain = text.toLowerCase();
    const words = plain.replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
    // "Hands-on activities" shows no hands: half of a hyphened word is not a thing the text names (2026-12-29).
    const halves = new Set((plain.match(/[a-z]+(?:-[a-z]+)+/g) ?? []).flatMap(w => w.split('-')).filter(w => !new RegExp(`(?<![a-z-])${w}(?![a-z-])`).test(plain)));
    for (let i = 0; i < words.length; i++) {
      for (let n = 3; n >= 1; n--) {
        if (i + n > words.length) continue;
        const name = words.slice(i, i + n).join(' ');
        const drawn = n === 1 && (NOT_THINGS.has(name) || halves.has(name) || name.length < 3) ? null : drawnThingNamed(name);
        // In a sentence, "the elephant heads home" is not the elephant's head.
        if (!drawn || drawn.id.includes('/')) continue;
        if (!found.some(f => f.drawn.id === drawn.id)) found.push({ name, drawn });
        i += n - 1;
        break;
      }
      if (found.length === most) return found;
    }
  }
  return found;
}
