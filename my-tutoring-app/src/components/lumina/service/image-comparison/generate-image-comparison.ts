import { ImageComparisonData } from '../../types';
import { ai } from '../aiClient';
import { drawPicture } from '../pictures/drawPicture';
import { asPictureView, PICTURE_VIEWS, SHOW_RULE, VIEW_RULE } from '../pictures/look';
import { Type } from '../aiProvider/aiTypes';
import type { GenerationContext } from '../generation/generationContext';

type ImageComparisonConfig = {
  focusArea?: string;
  aspectRatio?: string;
};

/**
 * Generate before/after image comparison using AI
 * @param topic The main topic for the comparison
 * @param gradeContext The grade level context for appropriate difficulty
 * @param config Optional configuration for comparison generation
 * @returns ImageComparisonData with generated before/after images
 */
export async function generateImageComparison(
  ctx: GenerationContext
): Promise<ImageComparisonData> {
  const topic = ctx.topic;
  const gradeContext = ctx.gradeContext;
  const rawConfig = ctx.raw as ImageComparisonConfig;
  const config: ImageComparisonConfig = {
    focusArea: ctx.intent || rawConfig.focusArea,
    aspectRatio: rawConfig.aspectRatio || '1:1',
  };
  const focusArea = config?.focusArea || '';

  // Step 1: Analyze the topic to determine the best before/after progression
  const analysisPrompt = `You are an expert visual educator. The user wants to visualize a 2-stage 'Before' and 'After' transformation for the topic: "${topic}"${focusArea ? ` (focus: ${focusArea})` : ''}.

Target audience: ${gradeContext}

Determine the most logical, educational, or narrative visual progression for this specific topic.
- If scientific (e.g., "Snell's Law"), show the process step-by-step (e.g., Light approaching -> Light refracting).
- If biological (e.g., "Mitochondria"), show context vs detail (e.g., Whole cell -> Zoomed into Mitochondria) or function (ADP inputs -> ATP creation).
- If historical/evolutionary, show the timeline.
- If abstract, show the concept forming.

Also provide a deep educational explanation of the phenomenon.

Return a JSON object with:
- pictureView: ${VIEW_RULE} Both pictures use it.
- beforePrompt: The first picture. ${SHOW_RULE}
- afterPrompt: The second picture: the same subject, saying exactly what has changed and what stays the same.
- beforeLabel: A short label (1-3 words) for the 'Before' state (e.g., "Incident Ray", "Caterpillar", "Raw").
- afterLabel: A short label (1-3 words) for the 'After' state (e.g., "Refracted Ray", "Butterfly", "Cooked").
- description: A short, punchy 1-sentence summary of the transformation.
- detailedExplanation: A comprehensive paragraph (approx 3-4 sentences) explaining the scientific principles, historical context, or logic behind this phenomenon. Focus on the "Why" and "How".
- keyTakeaways: An array of 3 concise bullet points highlighting the most important facts or mechanisms at play.`;

  try {
    // First API call: Topic analysis
    const analysisResponse = await ai.models.generateContent({
      model: 'smart',
      contents: analysisPrompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            pictureView: { type: Type.STRING, enum: [...PICTURE_VIEWS] },
            beforePrompt: { type: Type.STRING },
            afterPrompt: { type: Type.STRING },
            beforeLabel: { type: Type.STRING },
            afterLabel: { type: Type.STRING },
            description: { type: Type.STRING },
            detailedExplanation: { type: Type.STRING },
            keyTakeaways: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ['pictureView', 'beforePrompt', 'afterPrompt', 'beforeLabel', 'afterLabel', 'description', 'detailedExplanation', 'keyTakeaways']
        }
      }
    });

    const analysisText = analysisResponse.text;
    if (!analysisText) {
      throw new Error('No analysis generated');
    }

    const analysis = JSON.parse(analysisText);
    const {
      beforePrompt,
      afterPrompt,
      beforeLabel,
      afterLabel,
      description,
      detailedExplanation,
      keyTakeaways
    } = analysis;

    const view = asPictureView(analysis.pictureView);

    // Step 2: Generate 'Before' image
    const beforeImage = await drawPicture({ show: beforePrompt, view, aspectRatio: '1:1' });

    if (!beforeImage) {
      throw new Error('Failed to generate before image');
    }

    // Step 3: Generate 'After' image using 'Before' as reference
    const afterImage = await drawPicture({ show: afterPrompt, view, aspectRatio: '1:1', like: beforeImage });

    if (!afterImage) {
      throw new Error('Failed to generate after image');
    }

    return {
      title: `${topic} - Visual Transformation`,
      description: description || `Visualizing the transformation of ${topic}`,
      beforeImage,
      afterImage,
      beforeLabel: beforeLabel || 'Before',
      afterLabel: afterLabel || 'After',
      detailedExplanation: detailedExplanation || '',
      keyTakeaways: keyTakeaways || []
    };
  } catch (error) {
    console.error('Error generating image comparison:', error);

    // Return a minimal fallback with placeholder
    return {
      title: `${topic} - Comparison`,
      description: `Visual comparison for ${topic}`,
      beforeImage: '', // Empty - component will show "no images" state
      afterImage: '',
      beforeLabel: 'Before',
      afterLabel: 'After',
      detailedExplanation: 'Image generation is currently unavailable. Please try again later.',
      keyTakeaways: []
    };
  }
}
