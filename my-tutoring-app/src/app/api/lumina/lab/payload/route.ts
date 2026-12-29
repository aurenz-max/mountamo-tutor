import { NextResponse, type NextRequest } from 'next/server';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/** Dev only: one saved activity payload (the journey sweep's `testing/w1-payloads/<name>.json`) for the boss-activities lab. */
export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV === 'production') return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const name = (request.nextUrl.searchParams.get('name') || '').replace(/[^a-z0-9._-]/gi, '');
  try {
    const file = join(process.cwd(), 'src/components/lumina/components/live-activity/runtime/testing/w1-payloads', `${name}.json`);
    return NextResponse.json(JSON.parse(await readFile(file, 'utf8')));
  } catch (e) {
    return NextResponse.json({ error: `No saved payload "${name}": ${(e as Error).message}` }, { status: 404 });
  }
}
