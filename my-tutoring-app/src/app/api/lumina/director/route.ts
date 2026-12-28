import { NextResponse, type NextRequest } from 'next/server';
import { nextMove, prepareLesson, replyToSpokenAnswer } from '@/components/lumina/service/director/director';
import { validLinesRequest, validMoveRequest, validPieceRequest, validPrepareRequest, validSpokenAnswerRequest } from '@/components/lumina/service/director/requests';
import { choosePiece, writeLines } from '@/components/lumina/service/director/beta/tutorAgent';

export const maxDuration = 120;
const MAX_BYTES = 400_000;

/** The lesson director: `prepare` plans the lesson once; `move` answers what the child just said; `piece` picks the beta's next piece. It changes no record. */
export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return NextResponse.json({ error: 'Lesson too large' }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }); }
  const kind = (body as { kind?: unknown })?.kind;
  if (kind === 'prepare' && validPrepareRequest(body)) return NextResponse.json(await prepareLesson(body, request.signal));
  if (kind === 'move' && validMoveRequest(body)) return NextResponse.json(await nextMove(body, request.signal));
  // A spoken answer to an activity's question: Pip's reply, which the item's own judge then reads.
  if (kind === 'spoken' && validSpokenAnswerRequest(body)) return NextResponse.json(await replyToSpokenAnswer(body, request.signal));
  // The beta tutor session: one piece of the lesson, built as it teaches.
  if (kind === 'piece' && validPieceRequest(body)) return NextResponse.json(await choosePiece(body, request.signal));
  if (kind === 'piece-lines' && validLinesRequest(body)) return NextResponse.json(await writeLines(body, request.signal));
  return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
}
