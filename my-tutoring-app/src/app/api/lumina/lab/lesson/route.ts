import { NextResponse, type NextRequest } from 'next/server';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { exhibitFromPackage, parseLessonPackage } from '@/components/lumina/service/qa/lessonBench/lessonPackage';

/** Dev only: a saved lesson package for the tutor-session lab (qa/director/<name>-package.json), assembled as the app does. */
export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV === 'production') return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const name = (request.nextUrl.searchParams.get('name') || 'excavator').replace(/[^a-z0-9-]/gi, '');
  try {
    const raw = JSON.parse(await readFile(join(process.cwd(), 'qa', 'director', `${name}-package.json`), 'utf8'));
    return NextResponse.json({ exhibit: exhibitFromPackage(parseLessonPackage(raw)) });
  } catch (e) {
    return NextResponse.json({ error: `No saved lesson "${name}": ${(e as Error).message}` }, { status: 404 });
  }
}
