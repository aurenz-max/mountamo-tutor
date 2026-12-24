/**
 * Above kindergarten a problem shows its words, its inset and, at Grade 1, a `visual`. A question that sends the
 * learner to "the excavator picture" with none of those on screen cannot be answered. Kindergarten has its own
 * check (preReaderEvidence.ts), where the option pictures count.
 */
import type { ProblemData } from '../../types';

const PICTURE = '(?:pictures?|photos?|diagrams?|illustrations?|images?|scenes?)';
const REFERS_TO_PICTURE = new RegExp([
  `\\b(?:look(?:ing)? (?:closely )?at|study|examine|use|see|compare)\\b[^.?!]{0,40}\\b${PICTURE}\\b`,
  `\\b(?:in|on|from) (?:the|this|each|these) (?:\\w+ )?${PICTURE}\\b`,
  `\\bwhich (?:\\w+ )?${PICTURE}\\b`,
  `\\b${PICTURE} (?:shows?|below|above)\\b`,
  '\\b(?:picture|scene|image|photo|diagram) (?:[a-d]|[1-4])\\b',
  '```text',
].join('|'), 'i');
// The project targets ES5, where a `u`-flag literal does not compile; the constructor form does at runtime.
const PICTOGRAPH = new RegExp('\\p{Extended_Pictographic}', 'u');

function asked(p: ProblemData): string {
  const f = p as unknown as Record<string, unknown>;
  return ['question', 'statement', 'textWithBlanks', 'instruction', 'prompt']
    .map((k) => f[k]).filter((v): v is string => typeof v === 'string').join(' ');
}

/** Why the learner cannot see what the problem points at. Empty = nothing is missing. */
export function missingPictureReasons(p: ProblemData): string[] {
  const f = p as unknown as Record<string, unknown>;
  if (f.inset || f.visual) return [];
  // The cards of an ordering, sorting or matching problem are on screen, with words on them.
  const text = asked(p).replace(/\bpicture cards?\b/gi, 'cards');
  if (!REFERS_TO_PICTURE.test(text)) return [];
  return ['The question points at a picture, but no picture is on screen. Ask the same thing in words, with no picture, '
    + 'scene, diagram, or emoji drawing.'];
}

/** The question carries its own small emoji picture, so it can still be answered. */
export const drawsWithEmoji = (p: ProblemData): boolean => PICTOGRAPH.test(asked(p));
