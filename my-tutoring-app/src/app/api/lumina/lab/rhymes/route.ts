import { NextResponse } from 'next/server';
import { WORDS } from '@/components/lumina/service/wordSpace/lexicon';
import { rhymesWith } from '@/components/lumina/service/wordSpace/rhymeSpaces';

/** Dev only: for each kindergarten word, up to 4 kindergarten words that rhyme with it, for the pretend child to say
 *  where an open spoken answer has no code-owned word (`components/live-activity/harnessWords.ts`). */
export async function GET() {
  if (process.env.NODE_ENV === 'production') return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const known = WORDS.filter(x => x.knownBy === 'K');
  const out: Record<string, string[]> = {};
  for (const t of WORDS) {
    const r = known.filter(x => x.w.length >= 3 && rhymesWith(t, x)).slice(0, 4).map(x => x.w);
    if (r.length) out[t.w] = r;
  }
  return NextResponse.json(out);
}
