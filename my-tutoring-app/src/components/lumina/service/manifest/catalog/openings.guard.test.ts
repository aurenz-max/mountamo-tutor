import { describe, expect, it } from 'vitest';
import { UNIVERSAL_CATALOG } from './index';

/**
 * Principle 10 (PRINCIPLES.md): Pip sounds like Cookie for Bear. An activity starts at once with what the child does
 * ("Bear is hungry! Give Bear the cookie."), with no greeting, nothing about Pip, and no open "tell me about" opener.
 * The backend's opening turn says so for every primitive (`OPEN_ACTIVITY`, backend/app/services/tutor_instructions.py);
 * this guard keeps a catalog entry or a tutor card from asking for the opposite. Seven entries told Pip that reading
 * their orient line "IS your greeting" and "OVERRIDES any instruction to keep it to one sentence or to be brief", and
 * two asked her to welcome the student (fixed 2026-12-26).
 */
const OPENING_AGAINST_PRINCIPLE_10: Array<[RegExp, string]> = [
  [/IS your greeting/i, 'a line that is the greeting'],
  [/welcome (the student|them)/i, 'a welcome'],
  [/greet the (student|child) warmly/i, 'a warm greeting'],
  [/(let them know|tell them) (you'?re|you are) here to help/i, 'Pip talking about herself'],
  [/(open|start|begin)[^.]{0,40}(tell me about|what do you notice|what do you see)/i, 'an open "tell me about" opener'],
];

describe('catalog openings follow Cookie for Bear (principle 10)', () => {
  it('no tutoring text or tutor card asks for a greeting, a welcome or a "tell me about" opener', () => {
    const found: string[] = [];
    for (const entry of UNIVERSAL_CATALOG) {
      const text = JSON.stringify([entry.tutoring ?? null, entry.teachingWorkspace?.card?.words ?? null]);
      for (const [pattern, what] of OPENING_AGAINST_PRINCIPLE_10) if (pattern.test(text)) found.push(`${entry.id}: ${what}`);
    }
    expect(found).toEqual([]);
  });
});
