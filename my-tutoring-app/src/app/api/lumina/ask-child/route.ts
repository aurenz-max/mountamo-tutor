import { NextResponse, type NextRequest } from 'next/server';
import { askChild } from '@/components/lumina/service/childAgent/askChild';
import { validAskRequest } from '@/components/lumina/service/childAgent/askChildRequest';

export const maxDuration = 150;
const MAX_BYTES = 2_000_000;

/** The agent that knows each child: one grown-up's question, answered from that child's records. It changes no record. */
export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return NextResponse.json({ error: 'Records too large' }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Invalid question' }, { status: 400 }); }
  if (!validAskRequest(body)) return NextResponse.json({ error: 'Invalid question' }, { status: 400 });
  return NextResponse.json(await askChild(body, request.signal));
}
