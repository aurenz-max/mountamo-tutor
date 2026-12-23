import React from 'react';

export interface TranscriptMessage {
  role: 'user' | 'assistant';
  content: string;
  /** Only streaming chunks share an ID. The underlying event feed stays append-only. */
  streamId?: number;
  /** Tutor speech answering a scripted cue: heard, never shown. */
  cue?: boolean;
}

export function transcriptTurns(messages: readonly TranscriptMessage[]): TranscriptMessage[] {
  const turns: TranscriptMessage[] = [];
  for (const message of messages) {
    if (message.cue) continue;
    const last = turns[turns.length - 1];
    if (message.streamId !== undefined && last?.streamId === message.streamId && last.role === message.role) {
      // The model sends transcript deltas, including its own spaces and word splits.
      last.content += message.content;
    } else {
      turns.push({ ...message });
    }
  }
  return turns;
}

/** The tutor's latest turn as one line, or null when it was a scripted cue. OpenAI sends a turn as single words and full stops. */
export function latestTutorLine(messages: readonly TranscriptMessage[]): string | null {
  const last = messages.filter(m => m.role === 'assistant').pop();
  if (!last || last.cue) return null;
  return last.streamId === undefined ? last.content
    : messages.filter(m => m.role === 'assistant' && m.streamId === last.streamId).map(m => m.content).join('');
}

/** Presentation only: never replace the chunk feed consumed by the speech judge. */
export default function ConversationTranscript({ messages }: { messages: readonly TranscriptMessage[] }) {
  const turns = transcriptTurns(messages);
  return turns.length ? <>{turns.map((m, i) =>
    <p key={i} className={m.role === 'user' ? 'text-indigo-200' : 'text-slate-300'}>
      <strong>{m.role === 'user' ? 'You' : 'Tutor'}:</strong> {m.content}
    </p>)}</> : <p className="text-slate-500">Your conversation will appear here.</p>;
}
