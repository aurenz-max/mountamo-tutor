import { NextResponse, type NextRequest } from 'next/server';
import { nextMove, prepareLesson, readyLines, replyToSpokenAnswer, sayForNotes } from '@/components/lumina/service/director/director';
import { pieceFits } from '@/components/lumina/service/director/beta/fits';
import { validFitRequest, validLeaveRequest, validLinesRequest, validMoveRequest, validNextRequest, validNoteRequest, validPieceRequest, validPrepareRequest, validReadyRequest, validSpokenAnswerRequest } from '@/components/lumina/service/director/requests';
import { choosePiece, decideLeave, decideNext, writeLines } from '@/components/lumina/service/director/beta/tutorAgent';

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
  // What the activity on the board just told the tutor (a question came up, an answer was right): Pip's line for it.
  if (kind === 'note' && validNoteRequest(body)) return NextResponse.json(await sayForNotes(body, request.signal));
  // The task on the board has not been answered yet: Pip's lines for a right answer and a wrong one, so she never makes the child wait.
  if (kind === 'ready' && validReadyRequest(body)) return NextResponse.json(await readyLines(body, request.signal));
  // The beta tutor session: one piece of the lesson, built as it teaches.
  if (kind === 'piece' && validPieceRequest(body)) return NextResponse.json(await choosePiece(body, request.signal));
  if (kind === 'piece-lines' && validLinesRequest(body)) return NextResponse.json(await writeLines(body, request.signal));
  if (kind === 'piece-fits' && validFitRequest(body)) { const { off, strays, confidence, reason, ms } = await pieceFits(body, request.signal); return NextResponse.json({ off, strays, confidence, reason, ms }); }
  // The beta tutor: has the child got what they needed from this board, or do we stay?
  if (kind === 'leave' && validLeaveRequest(body)) { const { topic, gradeLevel, objective, board, did, left, asked, quietSeconds, boardSeconds, next, recent } = body;
    return NextResponse.json(await decideLeave({ topic, gradeLevel, objective, board, did, left, asked, quietSeconds, boardSeconds, next, recent }, request.signal)); }
  // The beta tutor: a piece has ended; another go, the next idea, or back to an earlier one?
  if (kind === 'next' && validNextRequest(body)) { const { topic, gradeLevel, objective, tries, did, moves, upNext, earlier, planned, recent } = body;
    return NextResponse.json(await decideNext({ topic, gradeLevel, objective, tries, did, moves, upNext, earlier, planned, recent }, request.signal)); }
  return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
}
