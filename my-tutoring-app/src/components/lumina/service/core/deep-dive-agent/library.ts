/**
 * The deep dive's pictures come from our drawing library only (Chris, 2026-12-28: "image library only please", of an author's
 * drawing that mixed a backhoe and an excavator into one machine). The author picks a drawing the lesson names from this menu;
 * code puts the picture in and places a diagram's labels from the drawing's own parts. Nothing is painted or drawn at lesson time.
 * A lesson whose things the library lacks shows code-drawn displays only (`displays.ts`, the kit's figures).
 */
import { thingsNamed, thingsWithParts } from '../../../things/lessonThings';
import { drawnThing, drawnThingNamed } from '../../../things/things';
import { viewedThing, type ThingView } from '../../../things/views';

export interface LibraryThing {
  id: string;
  /** The library's line about it. */
  says: string;
  /** The parts that can be labelled, by view (a diagram). Empty when the drawing has no parts view. */
  parts: Partial<Record<'parts' | 'inside', string[]>>;
}

/** Most drawings offered to the author: the lesson's own things, not a catalogue. */
const MOST = 6;

/** The drawings the lesson's words name, the ones with parts first. */
export function libraryMenu(texts: readonly string[]): LibraryThing[] {
  const said = texts.filter(t => t?.trim());
  if (!said.length) return [];
  const ids = [...thingsWithParts(said[0], said.slice(1)).map(t => t.thing), ...thingsNamed(said, MOST).map(t => t.drawn.id)];
  return Array.from(new Set(ids)).filter(id => drawnThing(`:${id}`) || viewedThing(id)?.views.whole).slice(0, MOST).map(id => {
    const v = viewedThing(id)?.views;
    const names = (view?: ThingView) => (view?.labels ?? []).map(l => l.name);
    return { id, says: v?.whole?.says ?? '', parts: { ...(names(v?.parts).length >= 3 ? { parts: names(v?.parts) } : {}), ...(names(v?.inside).length >= 3 ? { inside: names(v?.inside) } : {}) } };
  });
}

/** The picture of a whole thing, as an image source: its three-views drawing when it has one, else its library drawing. */
export function libraryPicture(id: string): string | null {
  const whole = viewedThing(id)?.views.whole;
  return whole ? `/views/${whole.file}` : drawnThing(`:${id}`)?.src ?? null;
}

/**
 * A thing we have not drawn, by its plain name ("sea otter"): shown as its stored picture, made and kept when there is none
 * (`useStoredPicture`). Our drawing comes first, so a name we have drawn gives the drawing. An error when the name is not
 * one plain thing a picture can show.
 */
export function storedPictureOf(name: string): { src: string } | { word: string } | { error: string } {
  const word = name.trim().toLowerCase().replace(/^(?:a|an|the)\s+/, '');
  if (!/^[a-z][a-z'-]*(?: [a-z'-]+){0,2}$/.test(word)) return { error: `pictureWord "${name}" must be the plain name of one real thing, 1-3 lowercase words ("sea otter")` };
  const drawn = drawnThingNamed(word);
  return drawn ? { src: libraryPicture(drawn.id) ?? drawn.src } : { word };
}

/** A diagram on a drawing's parts or inside view: the picture, and each named part's place on it (percent of the picture). */
export function libraryDiagram(id: string, view: 'parts' | 'inside', names: readonly string[]): { src: string; places: Array<{ x: number; y: number }> } | { error: string } {
  const it = viewedThing(id), shown = it?.views[view];
  if (!it || !shown) return { error: `the library has no ${view} view of "${id}"; use one of the drawings listed under Pictures` };
  const labels = shown.labels;
  const missing = names.filter(n => !labels.some(l => l.name.toLowerCase() === n.toLowerCase()));
  if (missing.length) return { error: `the ${view} view of ${id} has no part named ${missing.map(m => `"${m}"`).join(', ')}; its parts are ${labels.map(l => l.name).join(', ')}` };
  // The parts view's colours are only a map; the child sees the whole drawing, and the inside view as it is.
  const src = `/views/${(view === 'parts' ? it.views.whole ?? shown : shown).file}`;
  return { src, places: names.map(n => { const l = labels.find(x => x.name.toLowerCase() === n.toLowerCase())!; return { x: l.x, y: l.y }; }) };
}

/** The menu as the author reads it. */
export const libraryMenuLines = (menu: readonly LibraryThing[]) => menu.map(t =>
  `- ${t.id}${t.says ? `: ${t.says}` : ''}${t.parts.parts ? ` Parts: ${t.parts.parts.join(', ')}.` : ''}${t.parts.inside ? ` Inside: ${t.parts.inside.join(', ')}.` : ''}`).join('\n');
