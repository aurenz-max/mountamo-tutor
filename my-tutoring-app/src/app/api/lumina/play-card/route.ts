import { NextResponse, type NextRequest } from 'next/server';
import { validCardRequest } from '@/components/lumina/service/childAgent/playCard';
import { writePlayCard } from '@/components/lumina/service/childAgent/writePlayCard';

export const maxDuration = 90;
const MAX_BYTES = 80_000;

/** The child agent's card for one play session: what to watch for, and a line for Pip after a miss. It changes no record. */
export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return NextResponse.json({ error: 'Session too large' }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Invalid session' }, { status: 400 }); }
  if (!validCardRequest(body)) return NextResponse.json({ error: 'Invalid session' }, { status: 400 });
  return NextResponse.json(await writePlayCard(body, request.signal));
}
