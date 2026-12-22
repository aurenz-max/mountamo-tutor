// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const getPartTries = vi.fn();
vi.mock('@/lib/studentAnalyticsAPI', () => ({ analyticsApi: { getPartTries: (...a: unknown[]) => getPartTries(...a) } }));
vi.mock('@/lib/authApiClient', () => ({ authApi: { get: vi.fn(async () => ({ notes: [{ id: 'n1', play: 'x', title: 'X', on: '2026-12-21', startedAt: '2026-12-21T10:00:00Z', finished: true,
  games: [{ id: 'count-the-chicks', of: 4, solved: 4, clean: 4, moves: 9, needed: 9, wrong: 0, picks: [], tells: true, seconds: 60, finished: true }] }] })), put: vi.fn() } }));
vi.mock('../contexts/StudentContext', () => ({ useStudent: () => ({ children: [{ student_id: 7, name: 'Ada' }] }) }));

import AskAboutChild from './AskAboutChild';

afterEach(() => { cleanup(); getPartTries.mockReset(); });
const answer = () => document.querySelector('[data-answer]')!.textContent!;

it('answers about SATPIN, and every line opens to its tries', async () => {
  const p = (at: string) => ({ id: at, at, game: 'Say the Sounds: s a t i p', tries: [{ ask: 'sound', letter: 'p', by: 'picked', right: false, picked: 't' }], evidence: [] });
  getPartTries.mockResolvedValue({ attempts: [p('2026-12-22T18:00:00Z'), p('2026-12-21T18:00:00Z')], more: false });
  render(<AskAboutChild studentId={7} />);
  expect(screen.getByText('How is Ada doing with...')).toBeTruthy();
  expect(getPartTries).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('SATPIN'));
  const claim = await screen.findByText('Mixes up the sound of p with t: 2 times in 2.');
  expect(getPartTries).toHaveBeenCalledWith(7);
  expect(answer()).toContain('Not checked yet');
  expect(answer()).toContain('Write p and t on two pieces of paper');
  expect(document.querySelector('[data-tries]')).toBeNull();
  fireEvent.click(claim);
  expect(document.querySelector('[data-tries]')!.textContent).toContain('Say the Sounds: s a t i p: picked t for p');
});

it('says so when nothing is saved, when it cannot read the question, and when the read fails', async () => {
  getPartTries.mockResolvedValue({ attempts: [], more: false });
  render(<AskAboutChild studentId={7} />);
  fireEvent.click(screen.getByText('Letter sounds'));
  await waitFor(() => expect(answer()).toContain('Nothing is saved about this yet.'));
  expect(answer()).toMatch(/letter sounds on day \d+/);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'fractions' } });
  fireEvent.submit(screen.getByRole('textbox').closest('form')!);
  expect(answer()).toContain('I did not find “fractions”');
  getPartTries.mockRejectedValue(new Error('offline'));
  fireEvent.click(screen.getByText('SATPIN'));
  await waitFor(() => expect(answer()).toContain('could not load'));
});

it('answers about other topics from the play notes', async () => {
  render(<AskAboutChild studentId={7} />);
  fireEvent.click(screen.getByText('Counting'));
  await waitFor(() => expect(answer()).toContain('Count the Chicks, '));
  expect(answer()).toContain('4 solved, no wrong picks');
});
