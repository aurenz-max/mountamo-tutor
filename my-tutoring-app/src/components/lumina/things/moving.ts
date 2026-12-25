/**
 * The drawings that move by themselves, like a GIF: a dog trots, an excavator digs, a heart beats.
 * `scripts/drawing-moving.mjs` makes the list, and the backend serves the files from the drawing library.
 *
 * When one moves (USER 2026-12-25):
 *  - by itself, when it is the one main picture of a lesson that shows or explains the thing, or belongs to a story;
 *  - once the child has the answer, as the reward (`moves` on a picture);
 *  - never while the child is choosing, counting, sorting or dragging: a moving picture among still ones is a hint.
 * One picture moves at a time, a tap stops it, and all of them hold still when the device asks for less motion.
 */
import list from './moving.json';

/** The moving file's box as [left, top, width, height], in shares of the still picture's own box. */
export type Over = readonly [number, number, number, number];
export interface MovingFile { src: string; over: Over }
interface MovingRow { file?: string; over?: Partial<Record<'drawing' | 'thing' | 'view', Over>>; /** Only pretty, so it never moves by itself. */ calm?: boolean; inside?: { file: string; over: Over; travels?: boolean } }

/**
 * Asks a picture to move. `true`: the child has the answer, so any drawing that can move does. `'by-itself'`: it is the main
 * picture, and one whose movement says nothing about the thing (a turning star) holds still.
 */
export type Moves = boolean | 'by-itself';

const rows = list as unknown as Record<string, MovingRow>;
const API = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
const fileOf = (name: string) => `${API}/api/pictures/file/${name}`;

/** The moving form of a drawing, to lie over a still of it: the library's own (`drawing`), its light copy (`thing`) or a view of it (`view`). */
export function movingFile(id: string | undefined, still: 'drawing' | 'thing' | 'view', moves: Moves): MovingFile | null {
  const row = id && moves && Object.hasOwn(rows, id) ? rows[id] : undefined, over = row?.over?.[still];
  return row?.file && over && !(row.calm && moves === 'by-itself') ? { src: fileOf(row.file), over } : null;
}

/** The inside of a thing at work. `travels`: named parts leave the place their name points to. */
export function movingInside(id: string): (MovingFile & { travels: boolean }) | null {
  const it = Object.hasOwn(rows, id) ? rows[id].inside : undefined;
  return it ? { src: fileOf(it.file), over: it.over, travels: !!it.travels } : null;
}
