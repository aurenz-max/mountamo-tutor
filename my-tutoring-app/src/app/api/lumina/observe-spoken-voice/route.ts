import { NextResponse, type NextRequest } from 'next/server';
import { observeSpokenVoice } from '@/components/lumina/service/typesafe/observeSpokenVoice';
import { MAX_VOICE_AUDIO, validSpokenVoiceRequest } from '@/components/lumina/components/live-activity/runtime/spokenVoiceContract';

/** `spoken_voice`: how the learner used their voice (soft, ordinary, loud, none), from their clip (`DECISIONS_HEAR_MODEL`). */
export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (raw.length > MAX_VOICE_AUDIO + 20000) return NextResponse.json({ error: 'Clip too large' }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Invalid clip' }, { status: 400 }); }
  if (!validSpokenVoiceRequest(body)) return NextResponse.json({ error: 'Invalid clip' }, { status: 400 });
  return NextResponse.json(await observeSpokenVoice(body, request.signal));
}
