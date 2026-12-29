import { describe, expect, it } from 'vitest';
import { stillnessFor } from './useWorkspaceRunner';

describe('how long a placement stays still before it is checked', () => {
  it('answers a right one within a second, and gives a wrong one its whole window', () => {
    expect(stillnessFor(3000, true, 400)).toBe(900);
    expect(stillnessFor(3000, false, 400)).toBe(3000);
  });
  it('does not credit a slow child who is still going past the number', () => {
    expect(stillnessFor(3000, true, 1500)).toBe(2250);
    expect(stillnessFor(3000, true, 9000)).toBe(3000);
  });
});
