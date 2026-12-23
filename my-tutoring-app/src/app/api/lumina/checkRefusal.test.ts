import { afterEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { CHECK_NOT_ALLOWED, checkFetch, checkNotice, helpOff, setHelpOff } from '@/components/lumina/utils/helpAvailability';
import { POST } from './route';

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); setHelpOff({ checks: false }); });

it('answers a check it may not send with a line a child can read, and the app remembers it', async () => {
  vi.stubEnv('VERCEL', '1'); vi.stubEnv('LUMINA_HOME_SERVER', 'yes'); vi.stubEnv('OPENAI_ZDR_APPROVED', ''); vi.stubEnv('OPENAI_API_KEY', 'x');
  const sent = vi.fn(); vi.stubGlobal('fetch', sent);
  const response = await POST(new NextRequest('http://localhost/api/lumina', { method: 'POST', body: JSON.stringify({ action: 'evaluateDigitDrawing',
    params: { canvasBase64: 'data:image/png;base64,AA==', targetDigit: 3, challengeType: 'write' } }) }));
  expect(sent).not.toHaveBeenCalled();
  expect(response.status).toBe(403);
  const body = await response.clone().json();
  expect(body.code).toBe(CHECK_NOT_ALLOWED);
  expect(body.error).not.toMatch(/OpenAI|server|LUMINA/);
  vi.stubGlobal('fetch', async () => response);
  expect(checkNotice('again')).toBe('again');
  await checkFetch({ method: 'POST' });
  expect(helpOff().checks).toBe(true);
  expect(checkNotice('again')).toMatch(/You can go on/);
});
