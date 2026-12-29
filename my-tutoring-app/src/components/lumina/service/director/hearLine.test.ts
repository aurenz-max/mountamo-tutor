import { describe, expect, it } from 'vitest';
import { asHeard, hearLine } from './praise';
import { canvasHearLetterRequest, canvasHearPartRequest, canvasHearRequest } from '../../primitives/visual-primitives/core/agent-canvas/agentCanvasWorkspace';
import { heardLetter } from '../agent-kit/canvas/canvasLiteracy';
import { hearWordRequest } from '../../primitives/visual-primitives/literacy/phonemeExplorerDomain';
import { swapSoundRequest } from '../../primitives/visual-primitives/literacy/soundSwapDomain';
import { soundRequest } from '../../primitives/visual-primitives/literacy/phonicsBlenderDomain';
import { readRequest } from '../../primitives/visual-primitives/literacy/storySteps';
import { hearPartRequest } from '../../primitives/visual-primitives/literacy/syllableClapperDomain';
import { sayableSounds } from '../../primitives/visual-primitives/literacy/letterSoundLinkDomain';

// A tap to hear something is said as asked. As a note to the tutor it came back as nothing for three taps of four (Chris's PC, 2026-12-28).
describe('the exact words a tap asks to hear', () => {
  it('reads every way an activity asks', () => {
    expect(hearLine(canvasHearRequest('dog'))).toBe('dog');
    expect(hearLine(canvasHearPartRequest('The bucket scoops up dirt.'))).toBe('The bucket scoops up dirt.');
    expect(hearLine(canvasHearLetterRequest(heardLetter({ sound: 's' })!))).toBe('sss');
    expect(hearLine(canvasHearLetterRequest(heardLetter({ sound: 't' })!))).toBe('/t/');
    expect(hearLine(canvasHearLetterRequest(heardLetter({ name: 'a' })!))).toBe('A');
    expect(hearLine(canvasHearLetterRequest(heardLetter({ slow: 'sun' })!))).toBe('sun');
    expect(hearLine(hearWordRequest('fish'))).toBe('fish');
    expect(hearLine(swapSoundRequest('/s/'))).toBe('/s/');
    expect(hearLine(soundRequest('m'))).toBeTruthy();
    expect(hearLine(hearPartRequest('pen'))).toBe('pen');
    expect(hearLine(readRequest('The hen is on a bed.'))).toBe('The hen is on a bed.');
  });
  it('keeps quotes inside the line and leaves the rules after it out', () => {
    expect(hearLine('The learner asked to hear the question again. Say only this, once: "Which one starts like "sun"?" Never say the answer.')).toBe('Which one starts like "sun"?');
    expect(hearLine('[TF_HEAR] The learner tapped to hear the question again. Say ONLY this, warmly, then wait: "How many frogs?" Do not count them.')).toBe('How many frogs?');
  });
  it('leaves every other note to the tutor', () => {
    expect(hearLine('The learner changed their work and has stopped for 5 seconds without submitting it.')).toBeNull();
    expect(hearLine('The learner submitted "dog". The board checked it: not right.')).toBeNull();
  });
  it('writes a sound the way it is said', () => {
    expect(sayableSounds('S says /s/, like sun!')).toBe('S says sss, like sun!');
    expect(sayableSounds('6/2/3 and/or')).toBe('6/2/3 and/or');
  });
});

describe('what the child said, for the tutor', () => {
  it('does not call one held sound a letter name', () => {
    for (const said of ['S.', 'S. S. S.', 'sssss', 'Mmm']) expect(asHeard(said)).toMatch(/cannot tell which/);
    for (const said of ['sun', 'I', 'the letter S', 'S M', 'moo', 'S. (the recording was listened to: it is the right answer)']) expect(asHeard(said)).toBe(said);
  });
});
