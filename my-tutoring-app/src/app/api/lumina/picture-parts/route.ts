import { NextResponse, type NextRequest } from 'next/server';
import { findParts } from '@/components/lumina/service/director/pictureParts';

export const maxDuration = 60;
const MAX_BYTES = 6_000_000;
const IMAGE = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/;

/** Where the named parts sit in one lesson picture, for the lesson director's rings and tap checks. */
export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return NextResponse.json({ error: 'Picture too large' }, { status: 413 });
  let body: { image?: unknown; names?: unknown };
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }); }
  const image = typeof body.image === 'string' ? body.image.match(IMAGE) : null;
  const names = Array.isArray(body.names) ? body.names.filter((n): n is string => typeof n === 'string' && n.length > 0 && n.length <= 60).slice(0, 12) : [];
  if (!image || !names.length) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  try {
    return NextResponse.json({ parts: await findParts({ mimeType: image[1], data: image[2] }, names, request.signal) });
  } catch (e) {
    console.warn('[picture parts] failed', e instanceof Error ? e.message : e);
    return NextResponse.json({ parts: [] });
  }
}
