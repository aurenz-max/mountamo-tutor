// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/lib/authApiClient', () => ({ authApi: api }));

import { PlayPanel, PlayedDays } from './PlayPanel';
import { PLAY_DAYS } from '../service/manifest/preschool-play/playDays';
import { PLAY_CANVASES } from '../service/manifest/preschool-play/playCanvases';
import { loadPlayLog, recordPlayDay } from '../service/manifest/preschool-play/playDayProgress';

afterEach(() => { cleanup(); window.localStorage.clear(); api.get.mockReset(); api.post.mockReset(); });
const [one, two] = PLAY_DAYS;

describe('PlayPanel', () => {
  it('shows every day, ticks the finished ones, marks today, and launches the day that is tapped', () => {
    const onPlay = vi.fn();
    render(<PlayPanel log={{ [one.id]: { finished_on: '2026-12-12' } }} todayId={two.id} onPlay={onPlay} />);
    for (const d of PLAY_DAYS) expect(screen.getByText(new RegExp(`^\\d+\\. ${d.title}$`))).toBeTruthy();
    expect(screen.getAllByLabelText('Played')).toHaveLength(1);
    expect(screen.getByRole('button', { current: 'date' }).textContent).toContain(two.title);
    fireEvent.click(screen.getByText(`5. ${PLAY_DAYS[4].title}`));
    expect(onPlay).toHaveBeenCalledWith(PLAY_DAYS[4].id);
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
