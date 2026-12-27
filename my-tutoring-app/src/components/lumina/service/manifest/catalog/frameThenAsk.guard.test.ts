import { describe, expect, it } from 'vitest';
import { UNIVERSAL_CATALOG } from './index';
import { TEACHING_DOCTRINE, WORKSPACE_DOCTRINE } from '../../../components/live-activity/adapters/adapterContract';

/**
 * Frame, then ask (PRINCIPLES.md, principle 11). In a live session on 2026-12-27 Pip talked for about 178 of 337 seconds,
 * about 96 of them reading the screen out: every caption of the opening, a 107-word section word for word, and recaps of
 * each card. The child spoke once. Chris: the tutor should frame the screen briefly, open the door with a question the
 * child answers by looking or tapping ("which side is the factory?"), and make sure of mastery. The standing text that
 * asked for the reading is gone; this guard keeps it from coming back.
 *
 * A read-aloud the CHILD asks for (a "Read to me" button) is still read: it is not narration.
 */
const NARRATION: Array<[RegExp, string]> = [
  [/every label aloud/i, 'reading every label aloud'],
  [/say everything the section says/i, 'reading a whole section out'],
  [/walk (the student|them|the child) through (the material|it|this)/i, 'a walk-through of the screen'],
  [/read through them/i, 'sending the child to read'],
  [/read all of it/i, 'reading long text out'],
  [/(briefly )?recap (what they learned|how these)/i, 'a recap'],
  [/keep questions for when/i, 'holding questions back'],
];

/**
 * Entries still reading card text out on a tap, to move to frame-then-ask in the sweep after Chris hears the pilot.
 * This list only shrinks.
 */
const NOT_YET_SWEPT = new Set(['concept-card-grid', 'media-player']);

describe('the tutor frames, then asks (no narration)', () => {
  it('the shared doctrine asks for a question, not a reading', () => {
    for (const [pattern] of NARRATION) {
      expect(WORKSPACE_DOCTRINE).not.toMatch(pattern);
      expect(TEACHING_DOCTRINE).not.toMatch(pattern);
    }
    expect(TEACHING_DOCTRINE).toMatch(/ask one question they answer by pointing or with a word or two/);
  });

  it('no catalog tutoring text or tutor card asks Pip to read the screen out', () => {
    const found: string[] = [];
    for (const entry of UNIVERSAL_CATALOG) {
      if (NOT_YET_SWEPT.has(entry.id)) continue;
      const text = JSON.stringify([entry.tutoring ?? null, entry.teachingWorkspace?.card?.words ?? null]);
      for (const [pattern, what] of NARRATION) if (pattern.test(text)) found.push(`${entry.id}: ${what}`);
    }
    expect(found).toEqual([]);
  });

  it('the not-yet-swept list holds only entries that still need the sweep', () => {
    const stale = Array.from(NOT_YET_SWEPT).filter(id => {
      const entry = UNIVERSAL_CATALOG.find(e => e.id === id);
      const text = JSON.stringify([entry?.tutoring ?? null, entry?.teachingWorkspace?.card?.words ?? null]);
      return !NARRATION.some(([pattern]) => pattern.test(text));
    });
    expect(stale).toEqual([]);
  });
});
