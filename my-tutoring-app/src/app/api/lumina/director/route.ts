import { NextResponse, type NextRequest } from 'next/server';
import { nextMove, prepareLesson } from '@/components/lumina/service/director/director';
import { validMoveRequest, validPrepareRequest } from '@/components/lumina/service/director/requests';

export const maxDuration = 120;
const MAX_BYTES = 400_000;

/** The lesson director: `prepare` plans the lesson once; `move` answers what the child just said. It changes no record. */
export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return NextResponse.json({ error: 'Lesson too large' }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }); }
  const kind = (body as { kind?: unknown })?.kind;
  if (kind === 'prepare' && validPrepareRequest(body)) return NextResponse.json(await prepareLesson(body, request.signal));
  if (kind === 'move' && validMoveRequest(body)) return NextResponse.json(await nextMove(body, request.signal));
  return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
}
