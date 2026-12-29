// @vitest-environment jsdom
// The real provider's sendText, with only the socket, audio and auth replaced. It is the one
// place that decides whether a message reaches the live runtime as learner words.
import React from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { LuminaAIProvider, useLuminaAIContext } from './LuminaAIContext';
import { latestLearnerUtterance } from '@/components/lumina/components/live-activity/runtime/learnerUtterance';
import { helpOff, setHelpOff } from '@/components/lumina/utils/helpAvailability';
import { LiveLessonRuntime } from '@/components/lumina/components/live-activity/runtime/LiveLessonRuntime';

vi.mock('@/lib/AudioCaptureService', () => ({ default: class {
  setCallbacks() {} setWebSocket() {} getFramePeriodMs() { return 0; } stopCapture() {} destroy() {}
} }));
vi.mock('@/lib/hooks/useAudioPlayback', () => ({ useAudioPlayback: () => ({ processAndPlayRawAudio: vi.fn(),
  stopAudioPlayback: vi.fn(), resetForNextTurn: vi.fn(), isAudioPlaying: false, hasPendingAudio: false }) }));
vi.mock('@/components/lumina/contexts/ExhibitContext', () => ({ useExhibitContext: () => ({ objectives: [], manifestItems: [] }) }));
vi.mock('@/components/lumina/evaluation', () => ({ useEvaluationContext: () => null }));

const account = vi.hoisted(() => ({
  user: { uid: 'u1', getIdToken: async (refresh?: boolean) => refresh ? 'fresh' : 'saved' } as any,
  changed: (_user: unknown) => {},
}));
vi.mock('firebase/auth', () => ({
  getAuth: () => ({ authStateReady: async () => {}, get currentUser() { return account.user; } }),
  onAuthStateChanged: (_auth: unknown, changed: (user: unknown) => void) => { account.changed = changed; changed(account.user); return () => {}; },
}));

const sockets: FakeSocket[] = [];
class FakeSocket {
  static OPEN = 1;
  readyState = 1;
  sent: string[] = [];
  constructor(public url: string) { sockets.push(this); }
  send(message: string) { this.sent.push(message); }
  close = vi.fn();
}
vi.stubGlobal('WebSocket', FakeSocket);
const signedIn = account.user;
afterEach(() => { cleanup(); account.user = signedIn; setHelpOff({ tutor: false, lost: false }); });

let ai: ReturnType<typeof useLuminaAIContext>;
function Probe() { ai = useLuminaAIContext(); return null; }

it('sends host-written text to the runtime as a host turn, learner text as learner words, and silent text not at all', async () => {
  const events: Array<Record<string, unknown>> = [];
  render(<LuminaAIProvider onActivityEvent={e => events.push(e)} liveLessonRuntime={new LiveLessonRuntime('ctx')}><Probe /></LuminaAIProvider>);
  await act(async () => { void ai.connect({ primitive_type: 'counting-board', instance_id: 'board', primitive_data: {} } as never); });
  act(() => {
    ai.sendText('The learner submitted their selection.', { scripted: false, author: 'host' });
    ai.sendText('which one is red');
    ai.sendText('[ACTIVITY_START]', { silent: true });
  });
  expect(events.filter(e => e.type === 'runtime_host_text' || e.type === 'runtime_learner_text')).toEqual([
    { type: 'runtime_host_text' },
    { type: 'runtime_learner_text', text: 'which one is red', finished: true },
  ]);
  // All three still reach the model; the author is a client-side routing fact, not wire content.
  const wire = sockets.at(-1)!.sent.map(m => JSON.parse(m)).filter(m => m.type === 'text');
  expect(wire.map(m => m.content)).toEqual(['The learner submitted their selection.', 'which one is red', '[ACTIVITY_START]']);
  expect(wire.some(m => 'author' in m)).toBe(false);
});

it('keeps Pip\'s own line out of the child\'s words: her reply was read as an answer, 150 times (Chris, 2026-12-29)', async () => {
  const events: Array<Record<string, unknown>> = [];
  render(<LuminaAIProvider onActivityEvent={e => events.push(e)} liveLessonRuntime={new LiveLessonRuntime('ctx2')}><Probe /></LuminaAIProvider>);
  await act(async () => { void ai.connect({ primitive_type: 'counting-board', instance_id: 'board', primitive_data: {} } as never); });
  act(() => { ai.sendText('(the tutor\'s line)', { say: 'How did you know there were five eggs?' }); });
  expect(events.filter(e => e.type === 'runtime_learner_text' || e.type === 'runtime_host_text')).toEqual([]);
  expect(latestLearnerUtterance(ai.conversation, 0)).toBeNull();
  act(() => { ai.sendText('I counted them'); });
  expect(latestLearnerUtterance(ai.conversation, 0)?.text).toBe('I counted them');
});

it('tells the app when the server refuses this account, and forgets it once a session opens', async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  render(<LuminaAIProvider><Probe /></LuminaAIProvider>);
  const connect = () => act(async () => { void ai.connect({ primitive_type: 'counting-board', instance_id: 'board', primitive_data: {} } as never); });
  const socket = () => sockets.at(-1) as any;
  await connect();
  act(() => socket().onclose({ code: 1006, reason: '' }));
  expect(helpOff().tutor).toBe(false);
  await connect();
  act(() => socket().onclose({ code: 4030, reason: '' }));
  expect(helpOff().tutor).toBe(true);
  await connect();
  await act(async () => { await socket().onmessage({ data: JSON.stringify({ type: 'session_ready' }) }); });
  expect(helpOff().tutor).toBe(false);
});

const connectBoard = () => act(async () => { void ai.connect({ primitive_type: 'counting-board', instance_id: 'board', primitive_data: {} } as never); });
const last = () => sockets.at(-1) as any;
const tokenSent = () => JSON.parse(last().sent[0]).token;

it('goes on without a tutor when nobody is signed in, even if the server never answers, until someone signs in', async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  account.user = null;
  render(<LuminaAIProvider><Probe /></LuminaAIProvider>);
  await connectBoard();
  expect(helpOff().tutor).toBe(true);
  expect(last().close).toHaveBeenCalled();
  expect(last().sent).toEqual([]);
  act(() => account.changed({ uid: 'u2' }));
  expect(helpOff().tutor).toBe(false);
});

it('tries a refused sign-in once more with a fresh one, then goes on without a tutor', async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  render(<LuminaAIProvider><Probe /></LuminaAIProvider>);
  await connectBoard();
  await act(async () => { await last().onopen(); });
  expect(tokenSent()).toBe('saved');
  const before = sockets.length;
  await act(async () => { last().onclose({ code: 4001, reason: '' }); });
  expect(sockets.length).toBe(before + 1);
  expect(helpOff().tutor).toBe(false);
  await act(async () => { await last().onopen(); });
  expect(tokenSent()).toBe('fresh');
  await act(async () => { last().onclose({ code: 4001, reason: '' }); });
  expect(sockets.length).toBe(before + 1);
  expect(helpOff().tutor).toBe(true);
});

it('keeps the way back when only the connection failed', async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  account.user = { uid: 'u1', getIdToken: async () => { throw Object.assign(new Error('offline'), { code: 'auth/network-request-failed' }); } };
  render(<LuminaAIProvider><Probe /></LuminaAIProvider>);
  await connectBoard();
  await act(async () => { await last().onopen(); });
  expect(last().close).toHaveBeenCalled();
  act(() => last().onclose({ code: 1005, reason: '' }));
  expect(helpOff()).toMatchObject({ tutor: false, lost: true });
  expect(ai.sessionEnded).toBe(true);
  await connectBoard();
  await act(async () => { await last().onmessage({ data: JSON.stringify({ type: 'session_ready' }) }); });
  expect(helpOff().lost).toBe(false);
});
