/**
 * The one place that asks the image model for a lesson picture. Server only; a component calls `drawPicture` in `lessonApi`.
 * A picture is kept by the backend (`backend/app/services/picture_cloud.py`), so the same request is paid for once.
 */
import { createHash } from 'node:crypto';
import { ai } from '../aiClient';
import { backend } from '../generation/generationRequest';
import { picturePrompt, type PictureRequest } from './look';

export interface DrawRequest extends PictureRequest {
  /** An earlier picture (a data URL) of the same subject to start from, so the child follows one thing through the lesson. */
  like?: string;
  /** Off for a picture that is checked after it is drawn and may be wrong. */
  keep?: boolean;
}

const JPEG = 'data:image/jpeg;base64,';
/** Keeping is a saving, never a condition: with no backend, no key or no sign-in the picture is drawn as before. */
const stored = async <T>(path: string, body: unknown, waitMs: number): Promise<T | null> => {
  try {
    return await backend(`/api/pictures/scene/${path}`, body, waitMs) as T | null;
  } catch (error) {
    console.warn(`[picture] ${path} failed:`, error instanceof Error ? error.message : error);
    return null;
  }
};

/** A data URL, or null when no picture came back. */
export async function drawPicture({ like, keep = true, ...request }: DrawRequest): Promise<string | null> {
  if (!request.show?.trim()) return null;
  const [, mimeType, data] = like?.match(/^data:(image\/[a-z+]+);base64,(.+)$/) ?? [];
  const text = picturePrompt(request)
    + (data ? '\n\nThe attached picture shows the same subject in this look. Keep its viewpoint, position, size and every detail that is not changing.' : '');
  const aspectRatio = request.aspectRatio ?? '16:9';
  // Everything that decides what is drawn, the look included: a new look gives new pictures.
  const key = createHash('sha256').update(JSON.stringify([text, aspectRatio, data ?? ''])).digest('hex');
  const before = keep ? await stored<{ jpeg: string | null }>('find', { key }, 7000) : null;
  if (before?.jpeg) return JPEG + before.jpeg;
  try {
    const response = await ai.models.generateContent({
      model: 'image',
      contents: [{ role: 'user', parts: [...(data ? [{ inlineData: { mimeType, data } }] : []), { text }] }],
      config: { responseModalities: ['image', 'text'], imageConfig: { aspectRatio } },
    });
    const made = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData?.mimeType?.startsWith('image/'))?.inlineData;
    if (keep && made?.data && made.mimeType === 'image/jpeg') await stored('keep', { key, jpeg: made.data }, 9000);
    return made ? `data:${made.mimeType};base64,${made.data}` : null;
  } catch (error) {
    console.error('[picture] not drawn:', error);
    return null;
  }
}
