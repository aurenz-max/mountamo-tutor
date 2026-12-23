/**
 * The request and answer shapes every generator writes and reads. `openaiAdapter.ts` turns them into OpenAI's own.
 * Schemas use the upper-case `Type` names; the adapter lower-cases them.
 */
export enum Type {
  OBJECT = 'OBJECT', ARRAY = 'ARRAY', STRING = 'STRING', NUMBER = 'NUMBER', INTEGER = 'INTEGER', BOOLEAN = 'BOOLEAN',
}

export enum ThinkingLevel { LOW = 'LOW', MEDIUM = 'MEDIUM', HIGH = 'HIGH' }

export interface Schema {
  type?: Type;
  description?: string;
  /** Guides like "enum" on a string field; the adapter does not send it. */
  format?: string;
  title?: string;
  enum?: string[];
  nullable?: boolean;
  properties?: Record<string, Schema>;
  required?: string[];
  propertyOrdering?: string[];
  items?: Schema;
  anyOf?: Schema[];
  /** Counts may be written as strings. */
  minItems?: string;
  maxItems?: string;
  minLength?: string;
  maxLength?: string;
  minimum?: number;
  maximum?: number;
  pattern?: string;
  default?: unknown;
  example?: unknown;
}

export interface FunctionCall { id?: string; name?: string; args?: Record<string, unknown> }
export interface FunctionResponse { id?: string; name?: string; response?: Record<string, unknown> }
export interface FunctionDeclaration { name?: string; description?: string; parameters?: Schema; parametersJsonSchema?: unknown }

export interface Part {
  text?: string;
  /** A thought summary, not part of the answer. */
  thought?: boolean;
  /** Base64 data: a picture, or WAV/MP3 sound. */
  inlineData?: { mimeType?: string; data?: string };
  fileData?: { mimeType?: string; fileUri?: string };
  functionCall?: FunctionCall;
  functionResponse?: FunctionResponse;
}

export interface Content { role?: string; parts?: Part[] }

export interface Tool { functionDeclarations?: FunctionDeclaration[]; codeExecution?: object; googleSearch?: object }

export interface GenerateContentConfig {
  systemInstruction?: string | Part | Content | Array<string | Part>;
  responseMimeType?: string;
  responseSchema?: unknown;
  responseModalities?: string[];
  imageConfig?: { aspectRatio?: string; imageSize?: string };
  temperature?: number;
  topP?: number;
  topK?: number;
  seed?: number;
  maxOutputTokens?: number;
  thinkingConfig?: { thinkingLevel?: ThinkingLevel; thinkingBudget?: number; includeThoughts?: boolean };
  tools?: Tool[];
  toolConfig?: object;
  abortSignal?: AbortSignal;
  httpOptions?: { timeout?: number };
}

export interface GenerateContentParameters {
  model: string;
  contents: string | Part | Content | Array<string | Part | Content>;
  config?: GenerateContentConfig;
}

export interface UsageMetadata {
  promptTokenCount?: number;
  cachedContentTokenCount?: number;
  candidatesTokenCount?: number;
  thoughtsTokenCount?: number;
  totalTokenCount?: number;
  /** The model that ran and what the call cost. */
  billedModel?: string;
  usd?: number;
}

export interface GenerateContentResponse {
  text?: string;
  functionCalls?: FunctionCall[];
  candidates?: Array<{ content?: Content; finishReason?: string }>;
  modelVersion?: string;
  usageMetadata?: UsageMetadata;
}

export interface AiClient {
  models: {
    generateContent(p: GenerateContentParameters): Promise<GenerateContentResponse>;
    generateContentStream(p: GenerateContentParameters): Promise<AsyncGenerator<GenerateContentResponse>>;
  };
}
