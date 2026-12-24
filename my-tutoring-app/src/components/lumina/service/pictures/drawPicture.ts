/** The one place that asks the image model for a lesson picture. Server only; a component calls `drawPicture` in `lessonApi`. */
import { ai } from '../aiClient';
import { picturePrompt, type PictureRequest } from './look';

export interface DrawRequest extends PictureRequest {
  /** An earlier picture (a data URL) of the same subject to start from, so the child follows one thing through the lesson. */
  like?: string;
}

/** A data URL, or null when no picture came back. */
export async function drawPicture({ like, ...request }: DrawRequest): Promise<string | null> {
  if (!request.show?.trim()) return null;
  const [, mimeType, data] = like?.match(/^data:(image\/[a-z+]+);base64,(.+)$/) ?? [];
  const text = picturePrompt(request)
    + (data ? '\n\nThe attached picture shows the same subject in this look. Keep its viewpoint, position, size and every detail that is not changing.' : '');
  try {
    const response = await ai.models.generateContent({
      model: 'image',
      contents: [{ role: 'user', parts: [...(data ? [{ inlineData: { mimeType, data } }] : []), { text }] }],
      config: { responseModalities: ['image', 'text'], imageConfig: { aspectRatio: request.aspectRatio ?? '16:9' } },
    });
    const made = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData?.mimeType?.startsWith('image/'))?.inlineData;
    return made ? `data:${made.mimeType};base64,${made.data}` : null;
  } catch (error) {
    console.error('[picture] not drawn:', error);
    return null;
  }
}
