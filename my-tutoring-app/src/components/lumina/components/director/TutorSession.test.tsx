// @vitest-environment jsdom
/**
 * The tutor session on a page: a stand-in Pip (her audio turns on and off), a stand-in director and picture finder, real
 * card taps through the opening's own event, and real taps on a picture. Checks the lines Pip is sent, in order, and
 * what the board shows as she says each.
 */
import React from 'react';
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LessonPlan } from '../../service/director/plan';
import { BRIEF_WONDER_EVENT } from '../../primitives/curatorBriefWorkspace';

const listeners = new Set<(t: string) => void>();
const ai = {
  isConnected: true,
  isAudioPlaying: false,
  activePrimitiveId: null as string | null,
  sessionMode: 'lesson',
  switchPrimitive: vi.fn(),
  sendText: vi.fn(),
  sendActivityMessage: vi.fn(),
  subscribeLearnerWords: (l: (t: string) => void) => { listeners.add(l); return () => { listeners.delete(l); }; },
};
vi.mock('@/contexts/LuminaAIContext', () => ({ useLuminaAIContext: () => ai }));
vi.mock('../../evaluation', () => ({ useEvaluationContext: () => ({ finishedResults: [] }) }));
vi.mock('../../config/primitiveRegistry', () => ({ getPrimitive: () => ({ component: () => null, supportsEvaluation: true }) }));
vi.mock('../live-activity/LessonWorkspace', () => ({ useLessonWorkspace: () => null }));
vi.mock('../live-activity/lessonWorkspacePlan', () => ({ lessonPrimitiveContext: (s: { instanceId: string }) => ({ instance_id: s.instanceId }) }));
vi.mock('../PipCharacter', () => ({ PipCharacter: () => null }));
vi.mock('../ManifestOrderRenderer', () => ({
  OrderedSection: ({ item }: { item: { instanceId: string } }) => (
    <div data-primitive-instance-id={item.instanceId}>{item.instanceId === 'deep' ? <img id="pic" alt="" /> : <span>opening</span>}</div>
  ),
}));

import { TutorSession } from './TutorSession';

const plan: LessonPlan = {
  hello: 'Hello diggers!',
  tiles: [{ title: 'Meet the digger', activityIds: ['deep'], wonder: 0 }, { title: 'Load it', activityIds: ['game'], wonder: -1 }],
  mapLine: "We'll meet the digger, then load a truck.",
  chooseLine: 'Which one do you wonder about? Tap it!',
  againLine: 'What next? Tap it!',
  activities: [
    { activityId: 'brief', open: 'Here we go.', points: [], handOver: '' },
    { activityId: 'deep', open: 'Look at this digger.', handOver: 'Now you try.', points: [
      { part: 'bucket', teach: 'The bucket scoops dirt.', ask: 'Can you tap the bucket?', right: 'Yes, the bucket!', miss: 'Not quite.' },
    ] },
    { activityId: 'game', open: 'Let us load the truck.', points: [], handOver: '' },
  ],
  bye: 'Bye!',
};
const sections = [
  { componentId: 'curator-brief' as never, instanceId: 'brief', title: 'Meet the machines', data: { title: 'Meet the machines', wonders: [{ text: 'How does it dig?' }] } },
  { componentId: 'deep-dive' as never, instanceId: 'deep', title: 'Two Machines', data: { title: 'Two Machines' } },
  { componentId: 'construction-site-diorama' as never, instanceId: 'game', title: 'Load the Truck', data: { title: 'Load the Truck' } },
];
const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
let planReady: Promise<void> = Promise.resolve();

beforeEach(() => {
  ai.sendText.mockReset(); ai.sendActivityMessage.mockReset();
  calls.length = 0;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    calls.push({ url, body });
    if (body.kind === 'prepare') await planReady;
    const json = url.includes('picture-parts') ? { parts: [{ name: 'bucket', x: 0.1, y: 0.1, w: 0.2, h: 0.2 }] }
      : body.kind === 'prepare' ? { result: plan }
      : body.pickedWonder ? { result: { move: 'go_to', activityId: 'deep', say: 'It digs with a bucket.' } }
      : { result: { move: 'next', say: 'Okay!' } };
    return { ok: true, json: async () => json };
  }));
  HTMLCanvasElement.prototype.getContext = (() => ({ drawImage: () => {} })) as never;
  HTMLCanvasElement.prototype.toDataURL = () => 'data:image/jpeg;base64,AAAA';
  // Every picture is 400 x 400 at the top left, fully drawn.
  Object.defineProperty(HTMLImageElement.prototype, 'complete', { configurable: true, get: () => true });
  Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', { configurable: true, get: () => 400 });
  Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', { configurable: true, get: () => 400 });
  HTMLImageElement.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 400, 400);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const said = () => ai.sendText.mock.calls.map(c => (c[1] as { say: string }).say);
const boards = () => ai.sendActivityMessage.mock.calls.map(c => c[0] as Record<string, unknown>).filter(e => e.event === 'board').map(e => e.view);
const flush = async () => { for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
const ui = () => <TutorSession sections={sections} topic="Digging work" gradeLevel="K" />;
async function pipSpeaks(rerender: () => void) {
  ai.isAudioPlaying = true; rerender(); await flush();
  ai.isAudioPlaying = false; rerender();
  await act(async () => { vi.advanceTimersByTime(800); });
  await flush();
}
const tapCard = (index: number, text: string) => act(async () => {
  window.dispatchEvent(new CustomEvent(BRIEF_WONDER_EVENT, { detail: { instanceId: 'brief', index, text } }));
});

describe('TutorSession', () => {
  it('hello, what is coming on the map, the cards; a tapped card slides the board to its part, which zooms to what Pip teaches', async () => {
    const { rerender, container } = render(ui());
    const again = () => rerender(ui());
    await flush();
    expect(said()[0]).toBe("Hi, I'm Pip! Today we're learning about Digging work.");
    await pipSpeaks(again);
    expect(said()[1]).toBe("We'll meet the digger, then load a truck.");
    await pipSpeaks(again);
    expect(container.querySelector('[data-map]')).toBeTruthy();
    expect(said()[2]).toBe('Which one do you wonder about? Tap it!');
    await pipSpeaks(again);
    expect(boards()).toContainEqual({ show: 'opening', focus: 'wonders' });

    await tapCard(0, 'How does it dig?');
    expect(said()[3]).toBe('Look at this digger.');
    await pipSpeaks(again);
    expect(container.querySelector('[data-board="activity"]')).toBeTruthy();
    await act(async () => { vi.advanceTimersByTime(400); }); await flush();
    expect(said()[4]).toBe('The bucket scoops dirt.');
    await pipSpeaks(again);
    expect(boards()).toContainEqual({ show: 'activity', id: 'deep', zoom: { name: 'bucket', x: 0.1, y: 0.1, w: 0.2, h: 0.2 } });
    expect(said()[5]).toBe('Can you tap the bucket?');
    await pipSpeaks(again);
    await act(async () => { document.dispatchEvent(new MouseEvent('pointerdown', { clientX: 80, clientY: 80, bubbles: true }) as PointerEvent); });
    expect(said()[6]).toBe('Yes, the bucket!');
    const logged = ai.sendActivityMessage.mock.calls.map(c => c[0] as Record<string, unknown>);
    expect(logged.find(e => e.event === 'tap')).toMatchObject({ judged: 'right' });
    expect(logged.find(e => e.event === 'picked')).toMatchObject({ wonder: 'How does it dig?', index: 0 });
  });

  it('a card tapped before the plan arrives is acted on at once', async () => {
    let release = () => {};
    planReady = new Promise(r => { release = r; });
    const { rerender } = render(ui());
    await flush();
    await tapCard(0, 'How does it dig?');
    await flush();
    expect(calls.find(c => c.body.kind === 'move')?.body).toMatchObject({ pickedWonder: 'How does it dig?' });
    await pipSpeaks(() => rerender(ui())); // the quick hello
    expect(said()).toContain('It digs with a bucket.');
    release();
    planReady = Promise.resolve();
  });
});
