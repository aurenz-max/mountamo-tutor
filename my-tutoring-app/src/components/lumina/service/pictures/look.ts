/**
 * Lumina's one picture look. Every picture the image model draws for a lesson is asked for here, and nowhere else says how a
 * picture should look (`look.test.ts` checks). A caller says what to show and how it is lit:
 *
 *   whole   the thing in its real colours. The default: meeting a thing, stories, scenes, sorting
 *   parts   one colour for each part: "what is this called", "what does it do"
 *   inside  the outside fades and the working part glows: how and why
 *
 * Chris chose this look on 2026-12-23. The design page is "How pictures work in Lumina".
 */
export const PICTURE_VIEWS = ['whole', 'parts', 'inside'] as const;
export type PictureView = (typeof PICTURE_VIEWS)[number];

export interface PictureRequest {
  /** What is in the picture, in plain words. No words about style. */
  show: string;
  view?: PictureView;
  /** For `parts`: each part and the colour it must have, so the picture matches the app's own labels and buttons. */
  parts?: { name: string; color: string }[];
  /** What this picture must keep to, beyond the look: "nothing lined up in rows". */
  rule?: string;
  aspectRatio?: string;
}

/** A model's answer for the view, or `whole` when it is missing or unknown. */
export const asPictureView = (v: unknown): PictureView => (PICTURE_VIEWS.includes(v as PictureView) ? (v as PictureView) : 'whole');

const LOOK = `A precise technical illustration that glows softly on a night background, made to teach a child exactly what a thing is.
Drawing: true proportions and correct construction, with every real part in its right place and joined the way it really joins. Each part has a crisp, even, luminous outline, and inside it a translucent fill of the same hue, darker than the outline, with a few finer lines for real detail such as vents, bolts, veins or seams. Clean and calm, like an engineer's drawing lit from within. The glow hugs the line; it never becomes haze, sparks or lens flare.
Background: one seamless deep navy, #0b1224, darkening slightly toward the edges, filling the whole frame. No grid, no floor reflection, no panel, border or bars.
Composition: the whole subject is in the frame with clear space around it, seen straight on or from the side, at eye level.
Palette: orange #fb923c, amber #fbbf24, emerald #34d399, cyan #22d3ee, blue #60a5fa, purple #c084fc, pink #f472b6, rose #fb7185, and pale slate #cbd5e1 for neutral parts.
People and animals are true to life, with simple, natural faces.
No words, letters, numbers, arrows, pointers or logos anywhere, even if the subject asks for them. If the subject asks for another style, medium, lighting or background, ignore that and keep this look.`;

/** For a picture whose parts have no colours chosen for them. */
const PART_HUES = ' Part hues are blue, amber, purple, cyan, orange and pink. Green and red mean right and wrong in the app, so use them only where the real thing is that colour, such as a leaf or blood.';

const VIEW: Record<PictureView, string> = {
  whole: 'Colour: the natural colours of the real thing, shown through the palette. Not one colour per part.',
  parts: 'Colour: each named part has one palette hue of its own, and neighbouring parts have clearly different hues.',
  inside: 'Colour: see-inside view. The outer shell is only a faint pale slate outline, and the inside parts that do the work are fully lit, one palette hue each.',
};

export function picturePrompt({ show, view = 'whole', parts = [], rule }: PictureRequest): string {
  const named = parts.length ? ` ${parts.map(p => `${p.name}: ${p.color}`).join('; ')}. Everything else on it is pale slate.` : view === 'whole' ? '' : PART_HUES;
  return [LOOK, VIEW[view] + named, `Subject: ${show.trim()}`, ...(rule ? [`Keep to this: ${rule.trim()}`] : [])].join('\n\n');
}

// ── What a lesson's writer is told ──────────────────────────────────────────────

/** For a field that describes a picture. */
export const SHOW_RULE = 'Say what is in the picture: the real thing, its real parts, what it is doing and where. Plain facts only, nothing about style, medium, '
  + 'lighting, camera or background, because the app draws every picture in its own look. No words, letters, numbers, labels or arrows in the picture.';

/** For a field that chooses the view. */
export const VIEW_RULE = "How the picture is lit. 'whole': the thing or scene in its real colours, for meeting it, a story or an event. "
  + "'parts': one colour for each part, when the lesson names the parts. 'inside': the outside fades and the working part glows, when the lesson explains something hidden, such as an engine, an organ or the ground.";

/** Where a named part is in a picture, in percent from the top left. `put`: where its name goes, when that is already chosen. */
export interface PartSpot { name: string; x: number; y: number; put?: { x: number; y: number } }
