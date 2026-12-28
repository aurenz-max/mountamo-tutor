// Client-side API wrapper for AI service functions
// This file is safe to use in client components ('use client')
//
// POST-REFACTOR: All primitive generation now routes through generateComponentContent
// Individual primitive endpoints have been removed from route.ts

import type { PartSpot, PictureRequest } from './pictures/look';
import { childHeader } from '@/lib/activeChild';
import {
  ItemDetailData,
  ExhibitManifest,
  ExhibitData,
  ProblemType,
  ProblemData,
  IntroBriefingData,
  ComponentId,
  ManifestItemConfig,
  PracticeManifest,
  HydratedPracticeItem,
  SessionBrief,
} from '../types';
import type { SignedLearningObservations, StudentGenerationContext, StudentPersona } from './studentContext/types';

/**
 * Progress callback for manifest generation streaming
 */
export interface ManifestProgressCallback {
  onThinking?: (thought: string) => void;
  onProgress?: (message: string) => void;
  onPartialManifest?: (partial: Partial<ExhibitManifest>) => void;
}

const API_BASE = '/api/lumina';

async function generationHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const { auth } = await import('@/lib/firebase');
    const token = await auth.currentUser?.getIdToken();
    if (token) Object.assign(headers, { Authorization: `Bearer ${token}` }, childHeader());
  } catch { /* anonymous/offline generation can continue */ }
  return headers;
}

async function callAPI(action: string, params: any) {
  const response = await fetch(API_BASE, {
    method: 'POST',
    headers: await generationHeaders(),
    body: JSON.stringify({ action, params }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'API call failed');
  }

  return response.json();
}

// ============================================
// CORE CONTENT GENERATION
// ============================================

export const generateItemDetail = async (
  contextTopic: string,
  item: string
): Promise<ItemDetailData> => {
  return callAPI('generateItemDetail', { contextTopic, item });
};

/** Draws a lesson picture in Lumina's one look. Say what is in it, never how it should look: `service/pictures/look.ts` owns that. */
export const drawPicture = async (request: PictureRequest): Promise<string | null> => {
  const result = await callAPI('drawPicture', request);
  return result.imageUrl;
};

/** Where each named part is in a picture, in percent from the top left. A part that is not in it is left out. */
export const findParts = async (imageUrl: string, names: string[]): Promise<PartSpot[]> => {
  const result = await callAPI('findPictureParts', { imageUrl, names });
  return result.parts;
};

/**
 * Universal component content generator
 * Routes to all primitives via the content registry pattern
 *
 * @param componentId - The component type (e.g., 'fraction-bar', 'lever-lab')
 * @param topic - The educational topic
 * @param gradeLevel - The grade level context
 * @param config - Optional configuration for the component
 */
export const generateComponentContent = async (
  componentId: ComponentId,
  topic: string,
  gradeLevel: string,
  config?: ManifestItemConfig
): Promise<any> => {
  return callAPI('generateComponentContent', { componentId, topic, gradeLevel, config });
};

// ============================================
// MANIFEST & EXHIBIT ORCHESTRATION
// ============================================

export const generateExhibitManifest = async (
  topic: string,
  gradeLevel: string
): Promise<ExhibitManifest> => {
  return callAPI('generateExhibitManifest', { topic, gradeLevel });
};

export const generateExhibitManifestWithObjectives = async (
  topic: string,
  gradeLevel: string,
  objectives: Array<{ id: string; text: string; verb: string; icon: string; subskillId?: string; skillId?: string; grade?: string }>
): Promise<ExhibitManifest> => {
  return callAPI('generateExhibitManifestWithObjectives', { topic, gradeLevel, objectives });
};

/**
 * Generate manifest with streaming progress updates via API
 * This uses Server-Sent Events to stream real-time progress
 */
export const generateExhibitManifestWithObjectivesStreaming = async (
  topic: string,
  gradeLevel: string,
  objectives: Array<{ id: string; text: string; verb: string; icon: string; subskillId?: string; skillId?: string; grade?: string }>,
  callbacks?: ManifestProgressCallback,
  studentContext?: StudentGenerationContext | null,
  studentId?: string,
  /** The plan is a pool for the tutor session (`ManifestPromptOptions.tutor`). */
  tutor?: boolean,
): Promise<ExhibitManifest> => {
  const response = await fetch('/api/lumina/manifest-stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ topic, gradeLevel, objectives, studentContext, studentId, tutor }),
  });

  if (!response.ok) {
    throw new Error('Manifest streaming failed');
  }

  const reader = response.body?.getReader();
  const decoder = new TextDecoder();

  if (!reader) {
    throw new Error('No response body reader available');
  }

  let buffer = '';
  let finalManifest: ExhibitManifest | null = null;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      // Decode chunk and add to buffer
      buffer += decoder.decode(value, { stream: true });

      // Process complete lines
      const lines = buffer.split('\n');
      buffer = lines.pop() || ''; // Keep incomplete line in buffer

      for (const line of lines) {
        if (!line.trim()) continue;

        try {
          const event = JSON.parse(line);

          switch (event.type) {
            case 'progress':
              callbacks?.onProgress?.(event.message);
              break;
            case 'thinking':
              callbacks?.onThinking?.(event.thought);
              break;
            case 'partial':
              callbacks?.onPartialManifest?.(event.manifest);
              break;
            case 'complete':
              finalManifest = event.manifest;
              break;
            case 'error':
              throw new Error(event.error);
          }
        } catch (parseError) {
          console.error('Failed to parse streaming event:', line, parseError);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  if (!finalManifest) {
    throw new Error('No manifest received from stream');
  }

  return finalManifest;
};

export const buildCompleteExhibitFromManifest = async (
  manifest: ExhibitManifest,
  curatorBrief: IntroBriefingData
): Promise<ExhibitData> => {
  return callAPI('buildCompleteExhibitFromManifest', { manifest, curatorBrief });
};

/**
 * Progress callback for exhibit build streaming
 */
export interface BuildProgressCallback {
  onComponentComplete?: (event: {
    instanceId: string;
    componentId: string;
    index: number;
    total: number;
  }) => void;
}

/**
 * Streaming version of buildCompleteExhibitFromManifest.
 * Streams per-component completion events as each finishes on the server,
 * then returns the final assembled exhibit.
 */
export const buildCompleteExhibitFromManifestStreaming = async (
  manifest: ExhibitManifest,
  curatorBrief: IntroBriefingData,
  callbacks?: BuildProgressCallback,
  /** Backend-signed observation packet from the generation context; forwarded verbatim, never read here. */
  learningObservations?: SignedLearningObservations | null,
): Promise<ExhibitData> => {
  const response = await fetch('/api/lumina/build-stream', {
    method: 'POST',
    headers: await generationHeaders(),
    body: JSON.stringify({ manifest, curatorBrief, ...(learningObservations ? { learningObservations } : {}) }),
  });

  if (!response.ok) {
    throw new Error('Build streaming failed');
  }

  const reader = response.body?.getReader();
  const decoder = new TextDecoder();

  if (!reader) {
    throw new Error('No response body reader available');
  }

  let buffer = '';
  let finalExhibit: ExhibitData | null = null;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.trim()) continue;

        try {
          const event = JSON.parse(line);

          switch (event.type) {
            case 'component-complete':
              callbacks?.onComponentComplete?.(event);
              break;
            case 'exhibit-complete':
              finalExhibit = event.exhibit;
              break;
            case 'error':
              throw new Error(event.error);
          }
        } catch (parseError) {
          // Re-throw stream errors (from the 'error' case); only swallow JSON parse failures
          if (!(parseError instanceof SyntaxError)) {
            throw parseError;
          }
          console.error('Failed to parse build stream event:', line, parseError);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  if (!finalExhibit) {
    throw new Error('No exhibit received from build stream');
  }

  return finalExhibit;
};

// ============================================
// CURATOR BRIEF & INTRO
// ============================================

export const generateIntroBriefing = async (
  topic: string,
  gradeLevel: string,
  persona?: StudentPersona | null,
  /** Mid-session continuity fact ("just finished a Social Studies lesson…"). */
  sessionHandoff?: string | null,
  /** Curriculum-launched objectives: the brief keeps them verbatim and writes the evidence each must collect. */
  objectives?: Array<{ id: string; text: string; verb: string }>,
): Promise<IntroBriefingData> => {
  return callAPI('generateIntroBriefing', { topic, gradeLevel, persona, sessionHandoff, objectives });
};

// ============================================
// KNOWLEDGE CHECK & ASSESSMENT
// ============================================

export const generateKnowledgeCheckProblems = async (
  topic: string,
  gradeLevel: string,
  count: number,
  options?: {
    problemType?: ProblemType;
    bloomsTier?: string;
    insetType?: string;
  }
): Promise<ProblemData[]> => {
  return callAPI('generateKnowledgeCheckProblems', {
    topic,
    gradeLevel,
    count,
    problemType: options?.problemType,
    bloomsTier: options?.bloomsTier,
    insetType: options?.insetType,
  });
};

export const generateProblemHint = async (
  problem: ProblemData,
  hintLevel: number
): Promise<string> => {
  return callAPI('generateProblemHint', { problem, hintLevel });
};

