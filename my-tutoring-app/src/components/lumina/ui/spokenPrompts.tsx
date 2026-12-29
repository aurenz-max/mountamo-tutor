/**
 * A board for a child who cannot read yet: the tutor says every task, so a printed sentence is only something they cannot use
 * (PRINCIPLES.md 5: print only taught words). Inside this provider `LuminaPrompt` shows a button that says its sentence again
 * instead of the sentence. Set once, around the board, by the session that has a voice; no activity knows about it.
 */
import * as React from 'react';

/** Says a prompt's words aloud. */
export const SpokenPrompts = React.createContext<((text: string) => void) | null>(null);

/** The words of a prompt, or null when part of it is not plain text (a picture, a control). */
export function promptText(node: React.ReactNode): string | null {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) {
    const parts = node.map(promptText);
    return parts.some(p => p === null) ? null : parts.join('');
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node) && (typeof node.type === 'string' ? !/^(button|input|select|textarea|img|svg|iframe|canvas)$/.test(node.type) : node.type === React.Fragment)) return promptText(node.props.children);
  return null;
}

/** A word or two ("5 frogs") can stay; a sentence cannot. */
const SENTENCE_WORDS = 4;
export const isSentence = (text: string | null): text is string => !!text && text.trim().split(/\s+/).length >= SENTENCE_WORDS;
