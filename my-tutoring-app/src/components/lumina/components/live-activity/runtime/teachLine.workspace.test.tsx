// @vitest-environment jsdom
/**
 * A teaching part's line is the boss runtime's: it says the part's `teachLine` and moves the part on once Pip has said it, so no
 * activity speaks or moves itself on (Chris, 2026-12-29: "boss modes are designed to entirely control the wiring").
 */
import React, { useLayoutEffect, useRef, useState } from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useTeachingWorkspace, type TeachingWorkspace } from './useTeachingWorkspace';
import { LiveRuntimeContext } from './LiveRuntimeContext';
import { LiveLessonRuntime } from './LiveLessonRuntime';
import { WorkspacePin } from './workspacePin';
import { speakSessionLines } from './sessionLines';

const ai = vi.hoisted(() => ({ conversation: [] as any[], sendText: vi.fn(), directed: true, isAudioPlaying: false }));
vi.mock('@/contexts/LuminaAIContext', () => ({ useLuminaAIContext: () => ai }));
beforeEach(() => { vi.useFakeTimers(); ai.sendText.mockClear(); ai.directed = true; ai.isAudioPlaying = false; });
afterEach(() => { cleanup(); vi.useRealTimers(); });

const LINES = ['A bucket scoops the dirt.', 'The arm lifts it high.'];
let shown = -1;
function Sections() {
  const workspace = useRef<TeachingWorkspace | null>(null);
  const [part, setPart] = useState(0);
  shown = part;
  const lesson = useTeachingWorkspace({ instanceId: 'dive', primitiveId: 'deep-dive',
    items: [{ id: 'check', task: 'Which part scoops?', response: 'gesture', checkResponse: t => t === 'bucket' }], workspace });
  useLayoutEffect(() => {
    workspace.current = part < LINES.length
      ? { objects: [], facts: {}, teaching: true, teachLine: LINES[part], nextSection: () => setPart(p => p + 1) }
      : { objects: [], facts: {}, readyForResponse: true };
  });
  return <span>{lesson.canAttempt ? 'check' : 'teaching'}</span>;
}
const mount = () => {
  const runtime = new LiveLessonRuntime('dive');
  render(<LiveRuntimeContext.Provider value={runtime}><WorkspacePin pin="recall"><Sections /></WorkspacePin></LiveRuntimeContext.Provider>);
};

it('under a session, the session says each part\'s line and the runtime moves the part on once it is said', async () => {
  const done: Array<(said: boolean) => void> = [];
  const queue = vi.fn((_id: string, _line: string) => new Promise<boolean>(r => { done.push(r); }));
  const stop = speakSessionLines(queue);
  mount();
  expect(queue).toHaveBeenCalledWith('dive', LINES[0]);
  // Her voice coming and going (her opening, her answer to the child) never ends a part: only its own line said in full does.
  await act(async () => { ai.isAudioPlaying = true; await vi.advanceTimersByTimeAsync(500); ai.isAudioPlaying = false; await vi.advanceTimersByTimeAsync(5000); });
  expect(shown).toBe(0);
  await act(async () => { done[0](true); await vi.advanceTimersByTimeAsync(2000); });
  expect(shown).toBe(1);
  expect(queue).toHaveBeenLastCalledWith('dive', LINES[1]);
  expect(ai.sendText).not.toHaveBeenCalled();
  stop();
});

it('a line the session could not say leaves the part on screen', async () => {
  const stop = speakSessionLines(async () => false);
  mount();
  await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
  expect(shown).toBe(0);
  stop();
});

it('with no session it sends Pip the line once she and the child are quiet, and moves on when she has said it', async () => {
  mount();
  await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  expect(ai.sendText).toHaveBeenCalledWith("(the part's line)", { say: LINES[0], author: 'host' });
  await act(async () => { ai.isAudioPlaying = true; await vi.advanceTimersByTimeAsync(1000); ai.isAudioPlaying = false; await vi.advanceTimersByTimeAsync(2500); });
  expect(shown).toBe(1);
});

it('the free tutor teaches in her own words: nothing is said for her and nothing moves on', async () => {
  ai.directed = false;
  mount();
  await act(async () => { await vi.advanceTimersByTimeAsync(10000); });
  expect(ai.sendText).not.toHaveBeenCalled();
  expect(shown).toBe(0);
});
