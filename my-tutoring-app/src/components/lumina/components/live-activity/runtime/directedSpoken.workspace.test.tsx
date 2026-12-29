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
import { WorkspacePin } from './workspacePin';
import { SPOKEN_SILENCE_MS, SPOKEN_TRIES } from './directedSpokenAnswer';

const seam = vi.hoisted(() => ({ conversation: [] as any[], isAudioPlaying: false, directed: true, sent: [] as any[], sendText: (_t: string, _o?: any) => {} }));
vi.mock('@/contexts/LuminaAIContext', () => ({ useLuminaAIContext: () => ({ ...seam }) }));

let asks: any[] = [], reply = (body: any): string => (body.last ? 'Not quite. It is four.' : 'Not quite. Look again.');
beforeEach(() => {
  vi.useFakeTimers();
  asks = []; seam.sent = []; seam.conversation = []; seam.isAudioPlaying = false;
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: any) => {
    const body = JSON.parse(init.body);
    if (body.kind !== 'spoken') return new Response('{}', { status: 500 });
    asks.push(body);
    return new Response(JSON.stringify({ result: { line: reply(body) } }), { status: 200 });
  }));
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

const spoken = (id: string): TeachingItem => ({ id, task: `How many ${id}?`, response: 'speech', expectedAnswer: '4', checkResponse: () => null });
const built: TeachingItem = { id: 'frame', task: 'Make five.', response: 'gesture', checkResponse: r => r === '5',
  explain: { task: 'Tell me — how did you know there were five eggs?', expectedAnswer: 'I counted', ways: [{ id: 'counted', what: 'counted each' } as any] } };

function mount(items: TeachingItem[]) {
  let tapped: (r: string) => void = () => {};
  function Board() {
    const workspace = useRef<TeachingWorkspace | null>(null);
    const lesson = useTeachingWorkspace({ instanceId: 'b', primitiveId: 'test', items, workspace });
    tapped = lesson.submitGestureResponse;
    useLayoutEffect(() => { workspace.current = { objects: [], facts: {} }; });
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
  return { runtime, pass, say, tap: (r: string) => act(() => tapped(r)), task: () => runtime.getSnapshot().task! };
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
  await h.pass(SPOKEN_SILENCE_MS + 1000);
  expect(seam.sent.at(-1)).toMatchObject({ say: 'How many bees?' });
  expect(asks).toHaveLength(0);
  await h.pass(SPOKEN_SILENCE_MS + 14_000);
  expect(asks).toHaveLength(1);
  expect(h.runtime.getSnapshot().status).toBe('completed');
});
