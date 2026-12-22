// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/lib/authApiClient', () => ({ authApi: api }));

import { PlayPanel, PlayedDays } from './PlayPanel';
import { PLAY_DAYS } from '../service/manifest/preschool-play/playDays';
import { PLAY_CANVASES } from '../service/manifest/preschool-play/playCanvases';
import { sessionsOf } from '../service/manifest/preschool-play/playSessions';
import { loadPlayLog, recordPlayDay } from '../service/manifest/preschool-play/playDayProgress';

afterEach(() => { cleanup(); window.localStorage.clear(); api.get.mockReset(); api.post.mockReset(); });
const [one, two] = PLAY_DAYS;

describe('PlayPanel', () => {
  it('names the literacy and the play canvases of each day in the list, and opens on the level of today', () => {
    const reading = PLAY_DAYS.find(d => d.tier === 'kindergarten')!;
    const [done] = sessionsOf(reading);
    render(<PlayPanel log={{ [done.id]: { finished_on: '2026-12-21' } }} todayId={reading.id} onPlay={vi.fn()} />);
    const row = screen.getByRole('button', { current: 'date' });
    for (const s of sessionsOf(reading)) for (const c of s.canvases) expect(row.textContent).toContain(PLAY_CANVASES[c.id].title);
    expect(screen.getAllByLabelText(/ played$/)).toHaveLength(1);
    expect(screen.queryByText(`1. ${one.title}`)).toBeNull();
  });

  it('shows every day, ticks the finished ones, marks today, and opens the day that is tapped', () => {
    const onPlay = vi.fn(), seen = new Set<string>();
    render(<PlayPanel log={{ [one.id]: { finished_on: '2026-12-12' } }} todayId={two.id} onPlay={onPlay} />);
    expect(screen.getAllByLabelText('Played')).toHaveLength(1);
    expect(screen.getByRole('button', { current: 'date' }).textContent).toContain(two.title);
    for (const level of ['Age 4', 'Ready for kindergarten', 'Kindergarten reading', 'Age 3']) {
      fireEvent.click(screen.getByText(level));
      const tier = PLAY_DAYS.find(d => screen.queryByText(`${PLAY_DAYS.indexOf(d) + 1}. ${d.title}`))!.tier;
      PLAY_DAYS.forEach((d, i) => { if (d.tier === tier) expect(screen.getByText(`${i + 1}. ${d.title}`)).toBeTruthy(); });
      seen.add(tier);
    }
    expect(seen).toEqual(new Set(PLAY_DAYS.map(d => d.tier)));
    fireEvent.click(screen.getByText(`5. ${PLAY_DAYS[4].title}`));
    expect(onPlay).not.toHaveBeenCalled();
    expect(screen.getByText(`Day 5: ${PLAY_DAYS[4].title}`)).toBeTruthy();
    fireEvent.click(screen.getByText('← All days'));
    expect(screen.getByText(`5. ${PLAY_DAYS[4].title}`)).toBeTruthy();
  });

  it('shows a day as its sessions, marks new canvases and played sessions, and plays the session that is tapped', () => {
    const onPlay = vi.fn();
    const day = PLAY_DAYS[10];
    const [hands, numbers, words] = sessionsOf(day);
    render(<PlayPanel log={{ [hands.id]: { finished_on: '2026-12-12' } }} todayId={day.id} onPlay={onPlay} />);
    fireEvent.click(screen.getByText(`11. ${day.title}`));
    expect(screen.getByText('Hands and keys')).toBeTruthy();
    expect(screen.getByText('Numbers and shapes')).toBeTruthy();
    expect(screen.getByText('Letters and words')).toBeTruthy();
    expect(screen.getByText('1 of 3 played')).toBeTruthy();
    const newOnes = [hands, numbers, words].flatMap(s => s.canvases).filter(c => c.isNew).length;
    expect(screen.getAllByText('New')).toHaveLength(newOnes);
    for (const s of [hands, numbers, words]) for (const c of s.canvases) expect(screen.getAllByTitle(PLAY_CANVASES[c.id].skill).length).toBeGreaterThan(0);
    expect(screen.getByText('Play again')).toBeTruthy();
    fireEvent.click(screen.getByText('Play numbers and shapes'));
    expect(onPlay).toHaveBeenCalledWith(numbers.id);
  });

  it('offers every canvas on its own', () => {
    const onPlay = vi.fn();
    render(<PlayPanel log={{}} todayId={one.id} onPlay={onPlay} />);
    fireEvent.click(screen.getByText('Pick one canvas'));
    for (const c of Object.values(PLAY_CANVASES)) expect(screen.getByTitle(c.skill)).toBeTruthy();
    fireEvent.click(screen.getByTitle(PLAY_CANVASES['quick-look'].skill));
    expect(onPlay).toHaveBeenCalledWith('canvas-quick-look');
  });
});

describe('the play log', () => {
  it('saves to the profile and reads it back on a device that has no copy', async () => {
    api.post.mockResolvedValue({});
    await recordPlayDay('7', one.id, 'finished');
    expect(api.post).toHaveBeenCalledWith(`/api/daily-activities/play-days/7/${one.id}`, expect.objectContaining({ event: 'finished' }));
    window.localStorage.clear();
    api.get.mockResolvedValue({ days: { [one.id]: { finished_on: '2026-12-12' } } });
    expect((await loadPlayLog('7'))[one.id].finished_on).toBe('2026-12-12');
  });

  it('keeps the day in this browser when nobody is signed in, and never saves a single canvas', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    api.post.mockRejectedValue(new Error('User not authenticated'));
    api.get.mockRejectedValue(new Error('User not authenticated'));
    await recordPlayDay('1', one.id, 'finished');
    await recordPlayDay('1', 'canvas-quick-look', 'finished');
    expect(Object.keys(await loadPlayLog('1'))).toEqual([one.id]);
  });

  it('saves a session and its day: started with any session, finished with the last', async () => {
    api.post.mockResolvedValue({});
    const [a, b, c] = sessionsOf(two);
    await recordPlayDay('7', a.id, 'started');
    expect(api.post).toHaveBeenCalledWith(`/api/daily-activities/play-days/7/${a.id}`, expect.objectContaining({ event: 'started' }));
    expect(api.post).toHaveBeenCalledWith(`/api/daily-activities/play-days/7/${two.id}`, expect.objectContaining({ event: 'started' }));
    for (const s of [a, b]) await recordPlayDay('7', s.id, 'finished');
    expect(api.post).not.toHaveBeenCalledWith(`/api/daily-activities/play-days/7/${two.id}`, expect.objectContaining({ event: 'finished' }));
    await recordPlayDay('7', c.id, 'finished');
    expect(api.post).toHaveBeenCalledWith(`/api/daily-activities/play-days/7/${two.id}`, expect.objectContaining({ event: 'finished' }));
  });

  it('lists finished days on My Progress, and nothing for a child with none', async () => {
    api.get.mockResolvedValue({ days: { [two.id]: { finished_on: '2026-12-13' } } });
    render(<PlayedDays studentId="7" />);
    expect(await screen.findByText(two.title)).toBeTruthy();
    cleanup();
    api.get.mockResolvedValue({ days: {} });
    const { container } = render(<PlayedDays studentId="8" />);
    await Promise.resolve();
    expect(container.innerHTML).toBe('');
  });
});
