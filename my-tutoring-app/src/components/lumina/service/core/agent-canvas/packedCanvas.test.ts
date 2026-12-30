/** The Canvas page shows what lessons serve, with or without a check file on this machine ("where is weather tools?", 2026-12-30). */
import { describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('@/components/lumina/service/agent-kit/canvas/canvasAuthor', () => ({ authorCanvas: vi.fn() }));
import { GET } from '../../../../../app/api/lumina/canvas/route';
import { openedCanvas, packedCanvas, servedIds } from './packedCanvas';

const get = async (q = '') => (await GET({ url: `http://localhost/api/lumina/canvas${q}` } as never)).json();

describe('the Canvas page list', () => {
  it('lists every canvas a lesson can be served, once', async () => {
    const { runs } = await get() as { runs: Array<{ name: string; title: string; library: boolean }> };
    expect(new Set(runs.map(r => r.name)).size).toBe(runs.length);
    expect(runs.filter(r => r.library).map(r => r.name).sort()).toEqual(Array.from(servedIds()).sort());
    expect(runs.find(r => r.title === 'Weather Tools')).toMatchObject({ name: 'weather-tools', library: true });
  }, 60_000);
  it('opens a packed canvas with no check file, ready to play', async () => {
    const d = await get('?name=weather-tools');
    expect(d.lessonError).toBeUndefined();
    expect(d.lesson.challenges.length).toBeGreaterThan(0);
  });
  it('plays the packed program over an older check file', async () => {
    const packed = (await packedCanvas('weather-tools'))!;
    expect(openedCanvas(packed, { source: 'old', problems: packed.problems, title: 'Old' })).toMatchObject({ source: packed.source, title: 'Weather Tools' });
    const same = { source: packed.source, problems: packed.problems, agentDebug: { plays: 3 } };
    expect(openedCanvas(packed, same)).toBe(same);
  });
});
