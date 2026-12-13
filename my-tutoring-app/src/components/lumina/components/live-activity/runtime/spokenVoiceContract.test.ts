import { describe, expect, it } from 'vitest';
import { decideSpokenVoice, validSpokenVoiceRequest, VOICE_GATE } from './spokenVoiceContract';
import { voiceHeard } from '../../../service/agent-kit/canvas/canvasVoice';

const choice = (pick: string, probabilities: Record<string, number>) => ({ how: { type: 'choice', choice: pick, probabilities, confidence: 0.9 } });

describe('decideSpokenVoice', () => {
  it('names the voice at the gate and holds back below it', () => {
    const soft = decideSpokenVoice(choice('soft', { soft: 0.8, ordinary: 0.15, loud: 0.03, none: 0.02 }), 900, 'gemini-decision-1');
    expect(soft).toMatchObject({ voice: 'soft', reading: 'soft', p: 0.8, accepted: true });
    const unsure = decideSpokenVoice(choice('ordinary', { soft: 0.35, ordinary: 0.4, loud: 0.2, none: 0.05 }), 900);
    expect(unsure).toMatchObject({ voice: null, reading: 'ordinary', accepted: true, reason: 'below_gate' });
    expect(VOICE_GATE).toBe(0.5);
  });
  it('abstains on an answer it cannot read', () => {
    expect(decideSpokenVoice(choice('whisper', { soft: 1, ordinary: 0, loud: 0, none: 0 }), 1).accepted).toBe(false);
    expect(decideSpokenVoice(choice('loud', { loud: 0.9 }), 1).accepted).toBe(false);
    expect(decideSpokenVoice(undefined, 1).accepted).toBe(false);
  });
  it('takes only a scoped clip', () => {
    const scope = { sessionEpoch: 'canvas-voice', instanceId: 'a', itemId: 'b' };
    expect(validSpokenVoiceRequest({ scope, audioBase64: 'A'.repeat(64) })).toBe(true);
    expect(validSpokenVoiceRequest({ scope, audioBase64: 'short' })).toBe(false);
    expect(validSpokenVoiceRequest({ audioBase64: 'A'.repeat(64) })).toBe(false);
  });
});

describe('voiceHeard', () => {
  it('passes a reading a page may receive, and nothing else', () => {
    expect(voiceHeard({ voice: 'loud', p: 0.876 })).toEqual({ voice: 'loud', p: 0.88 });
    expect(voiceHeard({ voice: 'shout', p: 1 })).toBeNull();
    expect(voiceHeard(null)).toBeNull();
  });
});
