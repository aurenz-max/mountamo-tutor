import { it } from 'vitest';
import { PLAY_DAYS } from './playDays';
import { sessionsOf } from './playSessions';
import { PLAY_CANVASES } from './playCanvases';
import { writeFileSync } from 'node:fs';
it('x', () => { writeFileSync('/tmp/gen/news.txt', PLAY_DAYS.map((d, i) => `${i + 1} ${d.id} [${d.canvases.join(' ')}] ` + sessionsOf(d).map(s => s.track + ':' + s.canvases.map(c => (c.isNew ? '*' : '') + c.id).join(',')).join(' | ')).join('\n')); });
