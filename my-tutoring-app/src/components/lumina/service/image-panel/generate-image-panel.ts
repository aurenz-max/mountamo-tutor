/**
 * Image Panel Generator - Dedicated service for AI-generated educational images
 *
 * Extracted from lessonService.ts as part of the registry refactoring.
 * This reduces context window requirements when adding new primitives.
 */

import { Type, Schema } from "../aiProvider/aiTypes";
import { ImagePanelData } from "../../types";
import { ai } from "../aiClient";
import { drawPicture } from "../pictures/drawPicture";
import { asPictureView, PICTURE_VIEWS, SHOW_RULE, VIEW_RULE } from "../pictures/look";

/**
 * Generate Image Panel content
 *
 * Creates metadata for an AI-generated image with title, description,
 * and the actual generated image.
 *
 * @param topic - The topic being visualized
 * @param gradeContext - Educational context for the target audience
 * @param config - Optional configuration including intent
 * @returns Image panel data with generated image URL
 */
export const generateImagePanel = async (
  topic: string,
  gradeContext: string,
  config?: {
    intent?: string;
    interactionMode?: 'view' | 'identify';
  }
): Promise<ImagePanelData> => {
  const interactionMode = config?.interactionMode || 'view';

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: "Title for the image panel" },
      description: { type: Type.STRING, description: "Brief description of what the image shows" },
      imagePrompt: {
        type: Type.STRING,
        description: `${SHOW_RULE} Name every feature the annotations point at.`
      },
      pictureView: { type: Type.STRING, enum: [...PICTURE_VIEWS], description: VIEW_RULE },
      category: {
        type: Type.STRING,
        enum: ["geography", "history", "science", "literature", "art", "general"],
        description: "Category that best fits the image content"
      },
      learningObjective: {
        type: Type.STRING,
        description: "Clear learning objective for this visualization (e.g., 'Identify key anatomical features of...')"
      },
      annotations: {
        type: Type.ARRAY,
        description: "List of 4-6 distinct visual features that should be identifiable in the image",
        items: {
          type: Type.OBJECT,
          properties: {
            label: {
              type: Type.STRING,
              description: "Short label for the feature (2-5 words)"
            },
            description: {
              type: Type.STRING,
              description: "Educational description explaining what this feature is and why it matters"
            },
            category: {
              type: Type.STRING,
              description: "Category/type of this feature (e.g., 'Body Structure', 'Geographic Region', 'Organelle')"
            },
            isKey: {
              type: Type.BOOLEAN,
              description: "Whether this is a key/essential feature for the learning objective"
            }
          },
          required: ["label", "description", "category", "isKey"]
        }
      }
    },
    required: ["title", "imagePrompt", "pictureView", "category", "learningObjective", "annotations"]
  };

  const response = await ai.models.generateContent({
    model: "fast",
    contents: `Create a visual learning lesson plan for: "${topic}"

TARGET AUDIENCE: ${gradeContext}
INTENT: ${config?.intent || 'Provide visual representation of the topic'}
INTERACTION MODE: ${interactionMode === 'identify' ? 'Students will identify and label features' : 'Display only'}

Generate complete lesson data including:

1. **Title and Description**: Clear, engaging title and brief description
2. **Learning Objective**: What students should understand or be able to identify
3. **Image Prompt**: ${SHOW_RULE} Name each feature the annotations point at, and keep the features apart so each can be marked.
4. **Annotations**: List of 4-6 distinct visual features/elements that should be identifiable in the generated image. Each annotation should:
   - Have a clear, specific label (e.g., "Magma Chamber", "Left Ventricle", "Cell Wall")
   - Include an educational description explaining what it is and its significance
   - Be categorized by type (e.g., "Internal Structure", "Organelle", "Body Part")
   - Be marked as key (isKey: true) if it's essential to the learning objective

The annotations must correspond to features that WILL appear in the image generated from your imagePrompt.

Choose the most appropriate category based on the content.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: schema,
    },
  });

  if (!response.text) throw new Error("No content generated");
  const metadata = JSON.parse(response.text);

  // Generate the actual image using the prompt
  let imageUrl: string | null = null;
  try {
    imageUrl = await drawPicture({ show: metadata.imagePrompt, view: asPictureView(metadata.pictureView), aspectRatio: '1:1' });
  } catch (error) {
    console.error("Failed to generate image:", error);
    // Continue without image - the component will handle the null case
  }

  // Convert annotations to include generated IDs
  const annotations = metadata.annotations?.map((ann: any, index: number) => ({
    id: `annotation-${index + 1}`,
    label: ann.label,
    description: ann.description,
    category: ann.category,
    isKey: ann.isKey,
  })) || [];

  console.log('🖼️ Image Panel Generated from dedicated service:', {
    topic,
    title: metadata.title,
    hasImage: !!imageUrl,
    annotationCount: annotations.length,
    interactionMode
  });

  return {
    title: metadata.title,
    description: metadata.description,
    imageUrl,
    imagePrompt: metadata.imagePrompt,
    pictureView: asPictureView(metadata.pictureView),
    category: metadata.category,
    learningObjective: metadata.learningObjective,
    annotations: annotations.length > 0 ? annotations : undefined,
    interactionMode: interactionMode,
    attribution: 'Generated with AI'
  };
};
