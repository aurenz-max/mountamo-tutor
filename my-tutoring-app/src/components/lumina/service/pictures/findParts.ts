/** Finds named parts in a drawn picture, so the app can write their names on it: the image model never writes. Server only. */
import { ai } from '../aiClient';
import { Type, type Schema } from '../aiProvider/aiTypes';
import type { PartSpot } from './look';

const schema: Schema = { type: Type.OBJECT, required: ['parts'], properties: { parts: { type: Type.ARRAY, items: { type: Type.OBJECT, required: ['number', 'found', 'x', 'y'], properties: {
  number: { type: Type.NUMBER, description: 'The number of the name in the list' },
  found: { type: Type.BOOLEAN, description: 'False when the picture does not clearly show this as one thing you can point at' },
  x: { type: Type.NUMBER, description: 'Percent from the left edge, 0-100' }, y: { type: Type.NUMBER, description: 'Percent from the top edge, 0-100' },
} } } } };

/** A name that is not clearly in the picture is left out: no label is better than a wrong one. */
export async function findParts(imageUrl: string, names: string[]): Promise<PartSpot[]> {
  const [, mimeType, data] = imageUrl?.match(/^data:(image\/[a-z+]+);base64,(.+)$/) ?? [];
  if (!data || !names?.length) return [];
  try {
    const response = await ai.models.generateContent({
      model: 'smart',
      contents: [{ role: 'user', parts: [{ inlineData: { mimeType, data } }, { text:
        `A child will see these names written on the picture, each with a line to a point on it:\n${names.map((n, i) => `${i + 1}. ${n}`).join('\n')}\n`
        + 'For each name give one point that lies ON that part, well inside it and not on a neighbouring part. '
        + 'When a name is an idea and not a thing in the picture, or you are not sure which part it is, say it is not found.' }] }],
      config: { responseMimeType: 'application/json', responseSchema: schema },
    });
    const seen = new Set<string>();
    return ((JSON.parse(response.text ?? '{}').parts ?? []) as { number: number; found: boolean; x: number; y: number }[]).flatMap(p => {
      const name = names[p.number - 1];
      if (!name || !p.found || seen.has(name) || !(p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100)) return [];
      seen.add(name);
      return [{ name, x: p.x, y: p.y }];
    });
  } catch (error) {
    console.error('[picture] parts not found:', error);
    return [];
  }
}
