// @vitest-environment jsdom
/**
 * The lesson director on a page: a fake Pip (her audio turns on and off), a fake director and picture finder, and real
 * taps on a real picture element. Checks the lines Pip is sent, in order, and that a tap is judged in code.
 */
import React from 'react';
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LessonPlan } from '../../service/director/plan';

const ai = {
  isConnected: true,
  isAudioPlaying: false,
  activePrimitiveId: 'deep' as string | null,
  sendText: vi.fn(),
  sendActivityMessage: vi.fn(),
  subscribeLearnerWords: (l: (t: string) => void) => { listeners.add(l); return () => { listeners.delete(l); }; },
};
const listeners = new Set<(t: string) => void>();
vi.mock('@/contexts/LuminaAIContext', () => ({ useLuminaAIContext: () => ai }));
vi.mock('../../evaluation', () => ({ useEvaluationContext: () => ({ finishedResults: [] }) }));
vi.mock('../../config/primitiveRegistry', () => ({ getPrimitive: () => ({ component: () => null, supportsEvaluation: true }) }));

import { LessonDirector } from './LessonDirector';

const plan: LessonPlan = {
  hello: 'Hello diggers!',
  activities: [
    { activityId: 'deep', open: 'Look at this digger.', handOver: 'Now you try.', points: [
      { part: 'bucket', teach: 'The bucket scoops dirt.', ask: 'Can you tap the bucket?', right: 'Yes, the bucket!', miss: 'Not quite.' },
    ] },
  ],
  bye: 'Bye!',
};
const calls: Array<{ url: string; body: Record<string, unknown> }> = [];

beforeEach(() => {
  ai.sendText.mockReset();
  ai.sendActivityMessage.mockReset();
  calls.length = 0;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    calls.push({ url, body });
    const json = url.includes('picture-parts')
      ? { parts: [{ name: 'bucket', x: 0.1, y: 0.1, w: 0.2, h: 0.2 }] }
      : body.kind === 'prepare' ? { result: plan } : { result: { move: 'next', say: 'Okay!' } };
    return { ok: true, json: async () => json };
  }));
  // The activity's picture: 400 x 400 at the page's top left.
  document.body.innerHTML = '<div data-primitive-instance-id="deep"><img id="pic" /></div>';
  const img = document.getElementById('pic') as HTMLImageElement;
  Object.defineProperty(img, 'complete', { value: true });
  Object.defineProperty(img, 'naturalWidth', { value: 400 });
  Object.defineProperty(img, 'naturalHeight', { value: 400 });
  img.getBoundingClientRect = () => new DOMRect(0, 0, 400, 400);
  HTMLCanvasElement.prototype.getContext = (() => ({ drawImage: () => {} })) as never;
  HTMLCanvasElement.prototype.toDataURL = () => 'data:image/jpeg;base64,AAAA';
});
afterEach(() => vi.unstubAllGlobals());

const said = () => ai.sendText.mock.calls.map(c => (c[1] as { say: string }).say);
const flush = async () => { for (let i = 0; i < 5; i++) await act(async () => { await Promise.resolve(); }); };
/** Pip says the last line: her audio plays, then stops. */
async function pipSpeaks(rerender: () => void) {
  ai.isAudioPlaying = true; rerender(); await flush();
  ai.isAudioPlaying = false; rerender();
  await act(async () => { vi.advanceTimersByTime(800); });
  await flush();
}

describe('LessonDirector', () => {
  it('says hello at once, runs the plan, judges a tap in code and sends speech to the director', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    const ui = () => <LessonDirector sections={[{ componentId: 'deep-dive' as never, instanceId: 'deep', title: 'Two Machines', data: { title: 'Two Machines' } }]} topic="Excavators" gradeLevel="K" />;
    const { rerender } = render(ui());
    const again = () => rerender(ui());
    await flush();
    expect(said()[0]).toBe("Hi, I'm Pip! Today we're learning about Excavators.");
    await pipSpeaks(again); // hello done, plan starts without its own hello
    expect(said()[1]).toBe('Look at this digger.');
    await pipSpeaks(again);
    await act(async () => { vi.advanceTimersByTime(400); }); await flush();
    expect(calls.some(c => c.url.includes('picture-parts'))).toBe(true);
    expect(said()[2]).toBe('The bucket scoops dirt. Can you tap the bucket?');
    await pipSpeaks(again);
    // A tap far from the bucket, then on it.
    await act(async () => { document.dispatchEvent(new MouseEvent('pointerdown', { clientX: 380, clientY: 380, bubbles: true }) as PointerEvent); });
    expect(said()[3]).toBe('Not quite. Can you tap the bucket?');
    await pipSpeaks(again);
    await act(async () => { document.dispatchEvent(new MouseEvent('pointerdown', { clientX: 80, clientY: 80, bubbles: true }) as PointerEvent); });
    expect(said()[4]).toBe('Yes, the bucket!');
    await pipSpeaks(again);
    expect(said()[5]).toBe('Now you try.');
    // The child speaks: the director is asked, with what was said.
    await act(async () => { listeners.forEach(l => l('what is next')); }); await flush();
    expect(calls.find(c => c.body.kind === 'move')?.body).toMatchObject({ said: 'what is next', activityId: 'deep' });
    // Every step is in the session log: the plan, each line, the ring, each tap and its judgment, the move and why.
    const logged = ai.sendActivityMessage.mock.calls.map(c => c[0] as Record<string, unknown>);
    expect(logged.every(e => e.type === 'director_event')).toBe(true);
    expect(logged.find(e => e.event === 'plan')).toMatchObject({ made: 'director' });
    expect(logged.filter(e => e.event === 'tap').map(e => e.judged)).toEqual(['miss', 'right']);
    expect(logged.find(e => e.event === 'ring' && e.part === 'bucket')).toBeTruthy();
    expect(logged.find(e => e.event === 'parts')).toMatchObject({ asked: ['bucket'], found: ['bucket'] });
    expect(logged.find(e => e.event === 'say' && e.line === 'Yes, the bucket!')).toBeTruthy();
    expect(logged.find(e => e.event === 'move')).toMatchObject({ said: 'what is next', move: 'next' });
    vi.useRealTimers();
  });
});
