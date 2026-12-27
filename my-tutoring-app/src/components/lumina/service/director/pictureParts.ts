import 'server-only';
import { createHash } from 'node:crypto';
import { ai } from '../aiClient';
import { aiAllowed } from '../aiProvider/router';
import { currentSource, withSpendSource } from '../spend/spendMeter';
import { DIRECTOR_LABEL } from './director';
import { validBoxes, type PartBox } from './partBoxes';

/**
 * Where named parts sit in a lesson picture, so Pip's teaching can ring "the bucket" and the child can answer by tapping it.
 * Any picture the lesson shows works: a vision model boxes the parts, and code keeps only sane boxes. Probe on the excavator
 * picture (2026-12-27): 8 of 8 parts boxed well, about 2,000 tokens. One call per picture, cached by the picture and the names.
 */
const cache = new Map<string, PartBox[]>();

const SCHEMA = { type: 'OBJECT', required: ['parts'], properties: { parts: { type: 'ARRAY', items: { type: 'OBJECT',
  required: ['name', 'found', 'x', 'y', 'w', 'h'], properties: {
    name: { type: 'STRING' }, found: { type: 'BOOLEAN' },
    x: { type: 'NUMBER' }, y: { type: 'NUMBER' }, w: { type: 'NUMBER' }, h: { type: 'NUMBER' },
  } } } } };

export async function findParts(image: { mimeType: string; data: string }, names: string[], signal?: AbortSignal): Promise<PartBox[]> {
  if (!aiAllowed('content') || !names.length) return [];
  const key = createHash('sha256').update(image.data).update(names.join('|')).digest('hex');
  const hit = cache.get(key);
  if (hit) return hit;
  const prompt = `Find each named part in this picture. For each, give the tightest box around it as fractions of the picture's width and
height: x and y of the top-left corner, then w and h, each from 0 to 1. A part that is not in the picture: found=false.
Parts: ${names.map(n => JSON.stringify(n)).join(', ')}.`;
  const result = await withSpendSource(currentSource().source, DIRECTOR_LABEL, () => ai.models.generateContent({
    model: process.env.LUMINA_PICTURE_PARTS_MODEL || 'smart',
    contents: [{ role: 'user', parts: [{ text: prompt }, { inlineData: image }] }],
    config: { responseMimeType: 'application/json', responseSchema: SCHEMA, abortSignal: signal },
  }));
  let parsed: unknown = null;
  try { parsed = JSON.parse(result.text ?? ''); } catch { /* no boxes */ }
  const boxes = validBoxes((parsed as { parts?: unknown })?.parts, names);
  cache.set(key, boxes);
  return boxes;
}
