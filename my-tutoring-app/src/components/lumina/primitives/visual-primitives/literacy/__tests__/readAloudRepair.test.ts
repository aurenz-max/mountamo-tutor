import { describe, expect, it } from 'vitest';
import { studioItems } from '../readAloudPhrasing';
import { readAloudAssignment, readAloudScene, repairOutcomes } from '../readAloudStudioWorkspace';
import { readAloudStudioCard } from '../readAloudStudio.card';

/**
 * Read and Check (`repair`), moved from reading-repair-studio (2026-12-26, principle 6 in PRINCIPLES.md): that
 * primitive compared model transcripts with the print on the page. Here the read is a spoken item the tutor judges
 * through the boss, a wrong read is retried with no word named, and the outcomes come from the tutor's verdicts.
 */
const lines = [{ text: 'The small duck swam to the pond.' }, { text: 'Sam rode his bike home.' }];

describe('read-aloud-studio repair mode', () => {
  const items = studioItems(lines, 'repair');

  it('is a spoken item the tutor judges against the print, word for word', () => {
    expect(readAloudStudioCard.modes.repair).toMatchObject({ answer: 'spoken', judge: 'tutor' });
    const a = readAloudAssignment(items[0]);
    expect(a.response).toBe('speech');
    expect(a.expectedAnswer).toContain('The small duck swam to the pond.');
    expect(a.task).not.toContain('duck');
  });

  it('is a cold read, and a wrong read names no word', () => {
    const c = String(readAloudScene(items[0], []).facts.constraints);
    expect(c).toMatch(/never say the line or any word of it/);
    expect(c).toMatch(/never say which word was wrong/);
    expect(c).toMatch(/check every word against the print and read it again/);
  });

  it('reads outcomes from the tutor verdicts: first read, own repair, repair after a lever, unresolved', () => {
    const outcomes = [{ id: 'a', solved: true, corrections: 0 }, { id: 'b', solved: true, corrections: 1 },
      { id: 'c', solved: true, corrections: 1 }, { id: 'd', solved: false, corrections: 2 }];
    const attempts = [{ itemId: 'a', correct: true }, { itemId: 'b', correct: false }, { itemId: 'b', correct: true },
      { itemId: 'c', correct: false }, { itemId: 'c', correct: true, levers: ['tracking_underline'] },
      { itemId: 'c', correct: true, practice: true as const }, { itemId: 'd', correct: false }, { itemId: 'd', correct: false }];
    expect(repairOutcomes(outcomes, attempts).map(o => o.outcome))
      .toEqual(['accurate_first_read', 'independent_repair', 'supported_repair', 'unresolved']);
  });
});
