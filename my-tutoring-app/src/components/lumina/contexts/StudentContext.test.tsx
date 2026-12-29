// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn() }));
const auth = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock('@/lib/authApiClient', () => ({ authApi: api }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => auth.value }));

import { childHeader } from '@/lib/activeChild';
import { StudentProvider, useStudent } from './StudentContext';
import { WhoIsPlaying } from '../components/WhoIsPlaying';

const OWN = { student_id: 1004, name: 'Ada', play_start: 'age-3', own: true };
const TWO = { student_id: 1010, name: 'Ben', play_start: 'age-4', own: false };
const seen: Array<{ id: string; header: Record<string, string> }> = [];
const Probe = () => {
  const s = useStudent();
  seen.push({ id: s.studentId, header: childHeader() });
  return <p data-testid="who">{`${s.studentId} ${s.child?.play_start ?? '-'} ${s.switches}`}</p>;
};
const mount = () => render(<StudentProvider><WhoIsPlaying /><Probe /></StudentProvider>);
const who = () => screen.getByTestId('who').textContent;

beforeEach(() => { auth.value = { user: { uid: 'u1' }, userProfile: { student_id: 1004 }, loading: false }; api.get.mockResolvedValue({ children: [OWN, TWO] }); seen.length = 0; });
afterEach(() => { cleanup(); window.localStorage.clear(); vi.clearAllMocks(); });

it('opens as the login\'s own child; a tap switches the student, the header and the start level, and the next visit remembers', async () => {
  mount();
  await waitFor(() => expect(who()).toBe('1004 age-3 0'));
  expect(childHeader()).toEqual({});
  fireEvent.click(screen.getByText('Ben'));
  expect(who()).toBe('1010 age-4 1');
  // The screens under the provider never see one child's id with the other's header.
  for (const s of seen) expect(s.header).toEqual(s.id === '1010' ? { 'X-Lumina-Child': '1010' } : {});
  cleanup();
  expect(childHeader()).toEqual({});
  api.get.mockRejectedValue(new Error('offline'));
  mount();
  expect(who()).toBe('1010 age-4 0');
});

it('a remembered child who is no longer this login\'s falls back to its own, and another login never sees the pick', async () => {
  window.localStorage.setItem('lumina-playing:u1', JSON.stringify({ ...TWO, student_id: 2000 }));
  mount();
  expect(who()).toMatch(/^2000/);
  await waitFor(() => expect(who()).toMatch(/^1004 age-3/));
  cleanup();
  window.localStorage.setItem('lumina-playing:u1', JSON.stringify(TWO));
  auth.value = { user: { uid: 'u2' }, userProfile: { student_id: 1200 }, loading: false };
  api.get.mockResolvedValue({ children: [] });
  mount();
  await act(async () => {});
  expect(who()).toMatch(/^1200/);
});

it('adds a child with a name and a start level and switches to them; a failed save says so', async () => {
  mount();
  await waitFor(() => screen.getByText('Add a child'));
  fireEvent.click(screen.getByText('Add a child'));
  fireEvent.change(screen.getByLabelText('First name'), { target: { value: ' Cy ' } });
  fireEvent.click(screen.getByText('Age 5'));
  api.post.mockRejectedValueOnce(new Error('down'));
  fireEvent.click(screen.getByText('Save'));
  await screen.findByRole('alert');
  api.post.mockResolvedValue({ student_id: 1011, name: 'Cy', play_start: 'ready-for-k', own: false });
  fireEvent.click(screen.getByText('Save'));
  await waitFor(() => expect(who()).toBe('1011 ready-for-k 1'));
  expect(api.post).toHaveBeenLastCalledWith('/api/children', { name: 'Cy', play_start: 'ready-for-k', reads: null });
});

it('a grown-up sets what the child reads, and the form opens on what was saved', async () => {
  api.put.mockResolvedValue({ ...OWN, reads: 'letters' });
  mount();
  await waitFor(() => screen.getByLabelText('Change Ada'));
  fireEvent.click(screen.getByLabelText('Change Ada'));
  expect(screen.getByText('Let Lumina tell').getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByText('Some letters'));
  fireEvent.click(screen.getByText('Save'));
  await waitFor(() => expect(api.put).toHaveBeenCalledWith('/api/children/1004', { name: 'Ada', play_start: 'age-3', reads: 'letters' }));
  await waitFor(() => screen.getByLabelText('Change Ada'));
  fireEvent.click(screen.getByLabelText('Change Ada'));
  expect(screen.getByText('Some letters').getAttribute('aria-pressed')).toBe('true');
});
