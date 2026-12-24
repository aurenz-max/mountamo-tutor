import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { asPictureView, picturePrompt } from './look';
import { placeNames } from '../../ui/LuminaLabeledPicture';

const src = resolve(__dirname, '../../../..');
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(join(dir, e.name))
  : /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []);
const code = ['components/lumina/service', 'components/lumina/primitives', 'app/api/lumina', 'lib/lumina'].flatMap(d => files(resolve(src, d)))
  .map(path => ({ path: relative(src, path).replace(/\\/g, '/'), text: readFileSync(path, 'utf8') }));

describe('one picture look', () => {
  it('asks the image model in one place only', () => {
    const asks = code.filter(f => /model:\s*['"]image['"]/.test(f.text)).map(f => f.path);
    expect(asks).toEqual(['components/lumina/service/pictures/drawPicture.ts']);
  });

  // Say what to show; `look.ts` says how it looks. A style word anywhere else brings back pictures that don't match.
  it('keeps style words out of everything that describes a picture', () => {
    const style = /photo-?realis|photographic|documentary photo|cinematic|3-?d render|picture-book (?:art|illustration)|watercolou?r (?:painting|style|illustration)|line art|dramatic (?:lighting|angle|perspective)|neon accent|luminous on dark|dark(?: navy)? background/i;
    const found = code.filter(f => !f.path.startsWith('components/lumina/service/pictures/') && /imagePrompt|visualPrompt|figurePrompt|drawPicture/.test(f.text))
      .flatMap(f => f.text.split('\n').flatMap((line, i) => (style.test(line) ? [`${f.path}:${i + 1} ${line.trim().slice(0, 120)}`] : [])));
    expect(found).toEqual([]);
  });

  it('never prints the request to the image model on the page', () => {
    const shown = /<p[^>]*>\s*(?:&quot;|")?\{[\w.]*(?:imagePrompt|visualPrompt)\}|alt=\{[\w.]*(?:imagePrompt|visualPrompt)\}/;
    expect(code.filter(f => shown.test(f.text)).map(f => f.path)).toEqual([]);
  });
});

describe('picturePrompt', () => {
  it('carries the look, the view, the part colours and the rule', () => {
    const prompt = picturePrompt({ show: 'A lever', view: 'parts', parts: [{ name: 'fulcrum', color: '#fbbf24' }], rule: 'One lever only.' });
    for (const part of ['glows softly on a night background', 'one palette hue of its own', 'fulcrum: #fbbf24', 'Subject: A lever', 'One lever only.']) expect(prompt).toContain(part);
  });
  it('is whole unless a known view is given', () => {
    expect(picturePrompt({ show: 'A duck' })).toContain('natural colours of the real thing');
    expect(['inside', 'schematic', undefined].map(asPictureView)).toEqual(['inside', 'whole', 'whole']);
  });
});

describe('placeNames', () => {
  const parts = [{ name: 'Cab', x: 36, y: 40 }, { name: 'Boom', x: 62, y: 20 }, { name: 'Arm', x: 90, y: 40 }, { name: 'Bucket', x: 88, y: 78 }, { name: 'Tracks', x: 33, y: 80 }];
  it('keeps names in the frame, off every part and off each other', () => {
    const at = placeNames(parts);
    at.forEach((a, i) => {
      expect(a.x > 2 && a.x < 98 && a.y > 2 && a.y < 98).toBe(true);
      for (const p of parts) expect(Math.abs(p.x - a.x) > 3 || Math.abs(p.y - a.y) > 5).toBe(true);
      at.slice(i + 1).forEach(b => expect(Math.abs(b.x - a.x) > 6 || Math.abs(b.y - a.y) >= 8.9).toBe(true));
    });
  });
});
