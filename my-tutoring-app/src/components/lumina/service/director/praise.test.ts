import { describe, expect, it } from 'vitest';
import { exactWords, noteVerdict, praiseLine, tryAgainLine } from './praise';
import { lineProblems, PRAISE } from './plan';

describe('what an activity\'s note says about the answer', () => {
  it('reads right, not right, and no answer from the notes activities really send', () => {
    expect(noteVerdict('[GATE_CORRECT] The student answered "True" — correct! Question was: "..."')).toBe(true);
    expect(noteVerdict('[GATE_INCORRECT] The student answered "True" but that\'s incorrect.')).toBe(false);
    expect(noteVerdict('The learner submitted "bucket". The board checked it: right.')).toBe(true);
    expect(noteVerdict('The learner submitted "bucket". The board checked it: not right.')).toBe(false);
    expect(noteVerdict('[GATE_RETRY] The child tapped a wrong picture.')).toBe(false);
    expect(noteVerdict('[COMPARE_ANSWERED] Not right: they picked the frog.')).toBe(false);
    expect(noteVerdict('[GATE_OPENED] A true/false comprehension check has appeared.')).toBeNull();
    expect(noteVerdict('[ITEM_EXPLORED] The student just explored "Backhoe".')).toBeNull();
  });
  it('takes a scripted cue\'s own words, and only those', () => {
    expect(exactWords('[ST_ITEM] Say exactly: "Listen. Milo hid it." The quoted line is the ONLY thing you say.')).toBe('Listen. Milo hid it.');
    expect(exactWords('[GATE_OPENED] Question: "Is it?". If right, say exactly: "Yes!"')).toBeNull();
  });
  it('praises and invites another try in lines Pip may say, never the same twice running', () => {
    const praise = Array.from({ length: 12 }, praiseLine), again = Array.from({ length: 6 }, tryAgainLine);
    praise.forEach((l, i) => { expect(l).toMatch(PRAISE); expect(lineProblems(l, 'praise', { question: 'none' })).toEqual([]); expect(l).not.toBe(praise[i + 1]); });
    again.forEach((l, i) => { expect(lineProblems(l, 'again', { question: 'none', praise: false })).toEqual([]); expect(l).not.toBe(again[i + 1]); });
  });
});
