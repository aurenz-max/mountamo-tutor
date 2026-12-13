import { describe, expect, it } from 'vitest';
import { heardText, learnerUtterances, mergeVoice, voiceFeed, voiceLoudness } from './canvasVoice';

describe('voiceLoudness', () => {
  it('is 0 at the noise floor and 1 for a shout, rising in between', () => {
    expect(voiceLoudness(0)).toBe(0);
    expect(voiceLoudness(0.005)).toBe(0);
    expect(voiceLoudness(Number.NaN)).toBe(0);
    expect(voiceLoudness(1)).toBe(1);
    const soft = voiceLoudness(0.025), loud = voiceLoudness(0.15);
    // The kit's bands: soft from 0.12, loud from 0.6.
    expect(soft).toBeGreaterThanOrEqual(0.12);
    expect(soft).toBeLessThan(0.6);
    expect(loud).toBeGreaterThanOrEqual(0.6);
  });
});

describe('heardText', () => {
  it('keeps letters, lower case, and drops anything that could carry markup', () => {
    expect(heardText('Jump!  <b>Jump</b> 3 times')).toBe('jump b jump b 3 times');
    // Counting words often reach the transcript as digits (12-13: count-out-loud), so digits stay.
    expect(heardText('1, 2, 3!')).toBe('1 2 3');
    expect(heardText("It's RED.")).toBe("it's red");
    expect(heardText('x'.repeat(300))).toHaveLength(120);
  });
});

describe('learnerUtterances', () => {
  const m = (content: string, streamId: number, transcriptFinished = false, role = 'user') => ({ role, content, isAudio: true, streamId, transcriptFinished });
  it('joins the deltas of each learner stream touched from the index on, with whether it finished', () => {
    const conv = [m('Old ', 1, true), m('I want ', 2), m('Hi', 3, false, 'assistant'), m('the red', 2), m(' one', 2, true)];
    expect(learnerUtterances(conv, 1)).toEqual([{ stream: 2, text: 'i want the red one', done: true }]);
    expect(learnerUtterances(conv, 3)).toEqual([{ stream: 2, text: 'i want the red one', done: true }]);
    expect(learnerUtterances(conv, 5)).toEqual([]);
  });
  it('reports a stream still being spoken as not done', () => {
    expect(learnerUtterances([m('jum', 4)], 0)).toEqual([{ stream: 4, text: 'jum', done: false }]);
  });
});

describe('voiceFeed and mergeVoice', () => {
  it('delivers levels and heard words from every source until unsubscribed', () => {
    const a = voiceFeed(), b = voiceFeed();
    const both = mergeVoice(a.source, null, b.source);
    const levels: number[] = [], heard: string[] = [];
    const offL = both.subscribeLevel(v => levels.push(v));
    const offH = both.subscribeHeard(h => heard.push(h.text));
    a.level(0.3); b.level(0.8); a.heard({ text: 'jump', done: true }); b.heard({ text: '', done: true });
    offL(); offH();
    a.level(0.5); b.heard({ text: 'spin', done: true });
    expect(levels).toEqual([0.3, 0.8]);
    expect(heard).toEqual(['jump']);
  });
});
