// @vitest-environment jsdom
/**
 * Chris's run of 2026-12-29: the ten frame asked "how did you know there were five eggs?", the app read Pip's own lines as the child's
 * answers and replied to itself 150 times, and nothing he said moved the lesson on. Under the director a spoken question answers only
 * the child, and never holds them.
 */
import React, { useLayoutEffect, useRef } from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useTeachingWorkspace, type TeachingItem, type TeachingWorkspace } from './useTeachingWorkspace';
import { LiveRuntimeContext } from './LiveRuntimeContext';
import { LiveLessonRuntime } from './LiveLessonRuntime';
import { speakSessionLines } from './sessionLines';
import { WorkspacePin } from './workspacePin';
import { PIP_NOT_SURE, DIRECTED_LAST_FALLBACK, DIRECTED_REPLY_FALLBACK, DIRECTED_REPLY_TIMEOUT_MS, SPOKEN_ASK_AGAIN_MS, SPOKEN_SILENCE_MS, SPOKEN_TRIES } from './directedSpokenAnswer';

const seam = vi.hoisted(() => ({ conversation: [] as any[], isAudioPlaying: false, directed: true, sent: [] as any[], sendText: (_t: string, _o?: any) => {} }));
vi.mock('../../../utils/learnerClip', () => ({ latestLearnerClip: () => ({ base64: 'A'.repeat(80), ms: 900 }) }));
vi.mock('@/contexts/LuminaAIContext', () => ({ useLuminaAIContext: () => ({ ...seam }) }));

let slow = false;
let asks: any[] = [], hears: any[] = [], hearing: any = null, board: Partial<TeachingWorkspace> = {}, reply = (body: any): string => (body.last ? 'Not quite. It is four.' : 'Not quite. Look again.');
beforeEach(() => {
  vi.useFakeTimers();
  slow = false; asks = []; hears = []; hearing = null; board = {}; seam.sent = []; seam.conversation = []; seam.isAudioPlaying = false;
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: any) => {
    const body = JSON.parse(init.body);
    if (_url.includes('spoken-hear') && hearing) { hears.push(body); return new Response(JSON.stringify(hearing), { status: 200 }); }
    if (body.kind !== 'spoken') return new Response('{}', { status: 500 });
    asks.push(body);
    if (slow) return new Promise<Response>((_r, no) => init.signal.addEventListener('abort', () => no(new Error('aborted'))));
    return new Response(JSON.stringify({ result: { line: reply(body), ...(/skip/.test(body.heard) ? { moveOn: true } : {}) } }), { status: 200 });
  }));
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

const spoken = (id: string): TeachingItem => ({ id, task: `How many ${id}?`, response: 'speech', expectedAnswer: '4', checkResponse: () => null });
const built: TeachingItem = { id: 'frame', task: 'Make five.', response: 'gesture', checkResponse: r => r === '5',
  explain: { task: 'Tell me — how did you know there were five eggs?', expectedAnswer: 'I counted', ways: [{ id: 'counted', what: 'counted each' } as any] } };

function mount(items: TeachingItem[]) {
  let tapped: (r: string) => void = () => {}, tried: (w: string) => void = () => {};
  function Board() {
    const workspace = useRef<TeachingWorkspace | null>(null);
    const lesson = useTeachingWorkspace({ instanceId: 'b', primitiveId: 'test', items, workspace });
    tapped = lesson.submitGestureResponse; tried = lesson.noteTry;
    useLayoutEffect(() => { workspace.current = { objects: [], facts: {}, ...board }; });
    return null;
  }
  const runtime = new LiveLessonRuntime('s');
  const tree = () => <LiveRuntimeContext.Provider value={runtime}><WorkspacePin pin="m"><Board /></WorkspacePin></LiveRuntimeContext.Provider>;
  const view = render(tree());
  const draw = () => view.rerender(tree());
  // As the real context: what is sent joins the conversation, marked as the app's own.
  seam.sendText = (text, o) => { seam.sent.push({ text, ...o }); seam.conversation = [...seam.conversation, { role: 'user', content: text, timestamp: Date.now(), isAudio: false, ...(o?.say || o?.author === 'host' ? { host: true } : {}) }]; };
  draw();
  const pass = async (ms: number) => { for (let t = 0; t < ms; t += 250) await act(async () => { await vi.advanceTimersByTimeAsync(250); draw(); }); };
  const say = async (text: string) => { await act(async () => {
    seam.conversation = [...seam.conversation, { role: 'user', content: text, timestamp: Date.now(), isAudio: true, streamId: Date.now(), transcriptFinished: true }]; draw(); }); };
  return { runtime, pass, say, tap: (r: string) => act(() => tapped(r)), tryIt: (w: string) => act(() => tried(w)), task: () => runtime.getSnapshot().task! };
}

it('never answers Pip\'s own line, and "how did you know?" is over after one answer', async () => {
  reply = () => 'Yes, you took some away!';
  const h = mount([built, spoken('bees')]);
  h.tap('5');
  await h.pass(500);
  expect(h.task().itemId).toBe('frame~how');
  // Pip asks it: a line the app sent.
  act(() => seam.sendText('(the tutor\'s line)', { say: 'How did you know there were five eggs?' }));
  await h.pass(5000);
  expect(asks).toHaveLength(0);
  await h.say('there were too many, so I took a few away');
  await h.pass(14_000);
  expect(asks).toHaveLength(1);
  expect(asks[0]).toMatchObject({ last: true, how: true, heard: 'there were too many, so I took a few away' });
  expect(h.task().itemId).toBe('bees');
  expect(seam.sent.at(-1)).toMatchObject({ say: 'How many bees?' });
});

it('moves on from "how did you know?" when the child says nothing, or asks to continue', async () => {
  reply = () => 'That\'s okay, you made five!';
  const quiet = mount([built, spoken('bees')]);
  quiet.tap('5');
  await quiet.pass(SPOKEN_SILENCE_MS + 14_000);
  expect(asks).toHaveLength(1);
  expect(quiet.task().itemId).toBe('bees');
});

it('gives the answer after the last try, keeps the item uncredited, and opens the next', async () => {
  reply = body => (body.last ? 'Not quite. It is four.' : 'Not quite. Look again.');
  const h = mount([spoken('bees'), spoken('ants')]);
  for (let n = 1; n <= SPOKEN_TRIES; n++) { expect(h.task().itemId).toBe('bees'); await h.say(`${n + 5}`); await h.pass(13_000); }
  expect(asks.map(a => !!a.last)).toEqual([false, false, true]);
  expect(h.task().itemId).toBe('ants');
  expect(h.task().workspace!.attempts.at(-1)).toMatchObject({ itemId: 'bees', correct: false });
});

it('asks once more after silence, then closes the question; the last one ends the activity', async () => {
  const h = mount([spoken('bees')]);
  await h.pass(SPOKEN_ASK_AGAIN_MS + 1000);
  expect(seam.sent.at(-1)).toMatchObject({ say: 'How many bees?' });
  expect(asks).toHaveLength(0);
  await h.pass(SPOKEN_SILENCE_MS + 14_000);
  expect(asks).toHaveLength(1);
  expect(h.runtime.getSnapshot().status).toBe('completed');
});

const sound: TeachingItem = { id: 's', task: 'What sound does this letter make?', response: 'speech', expectedAnswer: 'sss', checkResponse: () => null,
  hear: { answers: ['sss'], letterSound: 's' }, misses: [{ id: 'letter_name', pattern: 'The learner says the letter name.' }] };
const heard = (reading: string, what: string) => ({ miss: reading === 'correct' ? null : reading, reading, p: 0.9, accepted: true, reason: 'heard', ms: 300, heard: what, top: [] });

// A hissed "sssss" was written down as "S." and Pip said "You named the letter S!"; a hummed "mmmm" was written down as nothing (2026-12-28).
it('has the child\'s clip listened to before Pip replies to a sound', async () => {
  hearing = heard('correct', 'sound_s');
  const h = mount([sound, spoken('bees')]);
  await h.say('S.');
  await h.pass(3000);
  expect(hears).toHaveLength(1);
  expect(asks[0].heard).toBe('S. (the recording was listened to: it is the right answer)');
});
it('answers a sound with no words in it', async () => {
  hearing = heard('other_sound', 'sound_m');
  const h = mount([sound, spoken('bees')]);
  await h.say('(a sound, no words)');
  await h.pass(3000);
  expect(asks[0].heard).toContain('it is not the answer, it was "sound m"');
});
it('does not wait long for a reading that never comes', async () => {
  const h = mount([sound]);
  await h.say('S.');
  await h.pass(3500);
  expect(asks).toHaveLength(1);
});

it('tells the tutor of a wrong pick at once, and what is on the board when the child stops', async () => {
  board = { whenRight: 'The basket holds the sock.', facts: { shownWork: 'inTheBasket: nothing' } };
  const h = mount([{ id: 'basket', task: 'Which starts like sun?', response: 'gesture', checkResponse: () => null }]);
  await h.pass(250);
  expect(h.task().workspace!.whenRight).toBe('The basket holds the sock.');
  h.tryIt('dog');
  expect(seam.sent.at(-1).text).toBe('The learner submitted "dog". The board checked it: not right. The task is still open.');
  expect(h.task().phase).toBe('working');
  board = { ...board, facts: { shownWork: 'inTheBasket: cloud' } };
  await h.pass(7000);
  expect(seam.sent.at(-1).text).toMatch(/stopped for 5 seconds.*inTheBasket: cloud.*It is right when: The basket holds the sock/);
});

// "How many sounds in map?", "three": the director's reply never came, and Pip asked the same question every half minute for ten minutes (2026-12-29).
it('asks to hear it again when a reply is too slow, and can still be answered', async () => {
  const h = mount([spoken('bees'), spoken('ants')]);
  slow = true;
  await h.say('four');
  await h.pass(DIRECTED_REPLY_TIMEOUT_MS + 1000);
  expect(seam.sent.at(-1)).toMatchObject({ say: DIRECTED_REPLY_FALLBACK });
  slow = false;
  await h.pass(6000);
  await h.say('four');
  await h.pass(3000);
  expect(asks).toHaveLength(2);
  expect(seam.sent.at(-1)).toMatchObject({ say: 'Not quite. Look again.' });
});
it('goes on by itself when no reply ever comes, and records nothing as wrong', async () => {
  slow = true;
  const h = mount([spoken('bees'), spoken('ants')]);
  for (let n = 0; n < SPOKEN_TRIES; n++) { await h.say('four'); await h.pass(DIRECTED_REPLY_TIMEOUT_MS + 13_000); }
  expect(h.task().itemId).toBe('ants');
  expect(h.task().workspace!.attempts).toHaveLength(0);
});
it('closes a question left silent after a slow reply', async () => {
  slow = true;
  const h = mount([spoken('bees'), spoken('ants')]);
  await h.say('four');
  await h.pass(DIRECTED_REPLY_TIMEOUT_MS + 7000 + SPOKEN_ASK_AGAIN_MS + SPOKEN_SILENCE_MS + DIRECTED_REPLY_TIMEOUT_MS + 16_000);
  expect(h.task().itemId).toBe('ants');
});

it('a child who asks to go on leaves the activity once, with nothing recorded as wrong', async () => {
  const left: string[] = [], stop = speakSessionLines(async () => true, id => left.push(id));
  const h = mount([spoken('bees'), spoken('ants')]);
  await h.say('Can we skip this one?');
  await h.pass(9000);
  expect(left).toEqual(['b']);
  expect(h.task().workspace!.attempts).toEqual([]);
  stop();
});
it('with no session to leave it, the question ends and the next one comes', async () => {
  const h = mount([spoken('bees'), spoken('ants')]);
  await h.say('skip');
  await h.pass(9000);
  expect(h.task().itemId).toBe('ants');
});

// Chris, 2027-01-02: "go back to the boss mode where the tutor responds, decisions API hears her response, then moves forward".
const pip = (h: ReturnType<typeof mount>, text: string) => act(async () => { seam.conversation = [...seam.conversation, { role: 'assistant', content: text, timestamp: Date.now(), isAudio: true }]; });
const hearing_ = () => { const told: any[] = []; (seam as any).sendSpokenQuestion = (q: any) => told.push(q); return told; };
afterEach(() => { delete (seam as any).sendSpokenQuestion; });

it('tells Pip the question with its sound, and leaves the answer to her', async () => {
  const told = hearing_();
  const h = mount([{ ...sound, sound: 'sss' }, spoken('bees')]);
  expect(told).toEqual([{ id: 'b|0:s', task: sound.task, answer: 'sss', sound: 'sss', wrong: `Hmm, not quite! ${sound.task}`, unheard: PIP_NOT_SURE }]);
  await h.say('(a sound, no words)');
  await pip(h, 'Yes, sss!');
  await h.pass(1000);
  expect(h.task().workspace!.pendingResponse?.text).toBe('(a sound, no words)');
  expect(asks).toHaveLength(0);
  expect(seam.sent).toHaveLength(0);
});
it('ends the question on her last reply, and tells her which try is the last', async () => {
  const told = hearing_();
  const h = mount([spoken('bees'), spoken('ants')]);
  for (let n = 1; n <= SPOKEN_TRIES; n++) { expect(h.task().itemId).toBe('bees'); await h.say(`${n + 5}`); await pip(h, 'Hmm, not quite!'); await h.pass(13_000); }
  expect(told.filter(q => q?.id === 'b|0:bees').map(q => !!q.last)).toEqual([false, true]);
  expect(told.at(-1)).toMatchObject({ id: 'b|1:ants' });
  expect(h.task().itemId).toBe('ants');
  expect(h.task().workspace!.attempts.at(-1)).toMatchObject({ itemId: 'bees', correct: false });
});
it('ignores an answer begun before the question on the board', async () => {
  hearing_();
  const h = mount([spoken('bees')]);
  await act(async () => { seam.conversation = [{ role: 'user', content: 'Mm.', timestamp: Date.now(), isAudio: true, streamId: 1, transcriptFinished: true, question: 'a|3:moon' }]; });
  await h.pass(8000);
  expect(h.task().workspace!.pendingResponse).toBeUndefined();
  expect(asks).toHaveLength(0);
});
it('falls back to the written line when she does not reply, and lets the child go on', async () => {
  hearing_();
  const silent = mount([spoken('bees'), spoken('ants')]);
  await silent.say('seven');
  await silent.pass(8000);
  expect(asks).toHaveLength(1);
  cleanup(); asks = []; seam.conversation = [];
  let left = false;
  const off = speakSessionLines(async () => true, () => { left = true; });
  const h = mount([spoken('bees'), spoken('ants')]);
  await h.say('can we skip this');
  await pip(h, 'Sure, we can do something else.');
  await h.pass(8000);
  expect(left).toBe(true);
  off();
});

// Kindergarten sounds, 2027-01-02: three right "fff"s were "I didn't hear you yet", counted as misses, and the item was made easier.
it('never counts a sound Pip could not make out as wrong, and goes on after two', async () => {
  hearing_();
  const h = mount([{ ...sound, sound: 'sss' }, spoken('bees')]);
  await h.say('(a sound, no words)'); await pip(h, 'Ooh, say that one more time!'); await h.pass(3000);
  expect(h.task().itemId).toBe('s');
  expect(h.task().workspace!.pendingResponse).toBeUndefined();
  await h.say('(a sound, no words)'); await pip(h, '"Ooh, say that one more time!"'); await h.pass(12_000);
  expect(seam.sent.some(x => x.say === DIRECTED_LAST_FALLBACK)).toBe(true);
  expect(h.task().itemId).toBe('bees');
  expect(h.task().workspace!.attempts).toEqual([]);
});
it('gives Pip the child agent\'s hint for a wrong try', () => {
  const told = hearing_();
  board = { facts: { afterAMiss: 'Listen to the very start of the word.' } };
  mount([spoken('bees')]);
  expect(told[0].wrong).toBe('Hmm, not quite! Listen to the very start of the word.');
});
