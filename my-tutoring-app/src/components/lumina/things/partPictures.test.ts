import { createHash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import index from '../../../../../backend/assets/pictures-drawn/index.json';
import list from './partPictures.json';
import views from './views.json';
import { partMeant, partName, partOfName, partPicture, pictureParts } from './partPictures';
import { thingsNamed } from './lessonThings';
import { drawnSet, drawnThing, drawnThingNamed, drawnThingsNamed } from './things';

const folder = join(process.cwd(), 'public/part-pictures');
const meant = (name: string, ...things: string[]) => { const m = partMeant(name, things); return m && `${m.thing}/${m.part}`; };

describe('the pictures of parts', () => {
  it('are there for every part a drawing names, made from the drawing as it is now', () => {
    const files = new Set(readdirSync(folder)), rows = list as Record<string, { from: string }>, used = new Set<string>();
    for (const [thing, it] of Object.entries(views as unknown as Record<string, { views: Record<string, { labels: { name: string }[] }> }>)) {
      const forms = (index.pictures.find(p => p.id === `${thing}-drawing`)!.forms) as unknown as Record<string, { file: string } | undefined>;
      const from = createHash('sha256').update([1, forms.drawing!.file, ...['parts', 'inside'].flatMap(w => forms[w]?.file ?? [])].join()).digest('hex').slice(0, 8);
      expect(rows[thing]?.from, `${thing} changed: run node scripts/drawing-parts.mjs`).toBe(from);
      for (const { name } of Object.values(it.views).flatMap(v => v.labels)) {
        if (thing === 'owl' && /^(Wing|Leg) bones$/.test(name)) continue; // UNTRUE in drawing-parts.mjs
        const file = partPicture(thing, name)?.src.split('/').pop();
        expect(file && files.has(file), `${thing} has no picture of its ${name}`).toBe(true);
        used.add(file!);
      }
    }
    expect(files.size).toBe(used.size);
    expect(existsSync(folder)).toBe(true);
  });

  it('go by a name wherever a drawing does', () => {
    expect(partName('excavator', 'Engine cover')).toBe(':excavator/engine-cover');
    expect(partOfName(':excavator/engine-cover')).toEqual({ thing: 'excavator', part: 'Engine cover' });
    expect(drawnThing(':excavator/bucket')).toEqual(partPicture('excavator', 'Bucket'));
    expect(drawnSet([':excavator/bucket', ':excavator/arm', ':excavator'])?.size).toBe(3);
    for (const none of [':excavator/wing', ':nothing/bucket', ':constructor/name', ':excavator/', '🚜']) expect(partOfName(none), none).toBeNull();
    expect(drawnThing(':excavator/wing')).toBeNull();
    expect(pictureParts('constructor')).toEqual([]);
  });

  it('show for a name that says the thing and its part, in any activity that asks by name', () => {
    expect(drawnThingNamed('Excavator bucket')?.id).toBe('excavator/bucket');
    expect(drawnThingNamed("The elephant's trunk")).toBeNull();
    expect(drawnThingNamed("Elephant's Trunk")?.id).toBe('elephant/trunk');
    expect(drawnThingNamed('Fire truck ladder')?.id).toBe('fire-truck/ladder');
    expect(drawnThingNamed('Excavator')?.id).toBe('excavator');
    expect(drawnThingNamed('Excavator driver')).toBeNull();
    expect(drawnThingsNamed(['Bulldozer blade', 'Excavator bucket'])?.length).toBe(2);
    expect(thingsNamed(['The elephant heads off'], 3).map(t => t.drawn.id)).toEqual(['elephant']);
  });
});

describe('the part a name means in a lesson about a thing', () => {
  it('is found by its name, however the lesson writer puts it', () => {
    expect(meant('Bucket', 'excavator')).toBe('excavator/Bucket');
    expect(meant('The Excavator\'s Arm', 'excavator')).toBe('excavator/Arm');
    expect(meant('Track', 'excavator')).toBe('excavator/Tracks');
    expect(meant('Long arm', 'excavator')).toBe('excavator/Arm');
    expect(meant('Arm', 'bulldozer')).toBe('bulldozer/Push arms');
    expect(partMeant('Bucket teeth', ['excavator'])).toEqual({ thing: 'excavator', part: 'Bucket', sure: false });
  });
  it('belongs to the machine the name says, in a lesson about two', () => {
    expect(meant('Backhoe arm', 'excavator', 'backhoe')).toBe('backhoe/Arm');
    expect(meant('Wheels', 'excavator', 'backhoe')).toBe('backhoe/Wheels');
    expect(meant('Arm', 'excavator', 'backhoe')).toBe('excavator/Arm');
  });
  it('is nothing for a part the thing does not have, for the thing itself, or in a lesson about nothing we drew', () => {
    expect(meant('Wheel', 'excavator')).toBeNull();
    expect(meant('Excavator', 'excavator')).toBeNull();
    expect(meant('Bucket')).toBeNull();
  });
});
