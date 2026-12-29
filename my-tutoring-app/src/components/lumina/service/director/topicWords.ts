/**
 * How Pip names what the lesson is about. A curriculum lesson's topic is the standard's own text ("Match and name basic 2D shapes
 * (circles, squares, ...) regardless of size, color, or orientation"), and she read it out word for word (2026-12-29).
 */
const MOST_WORDS = 6;
/** What standards open with: "about Match and name shapes" is not a sentence. */
const INSTRUCTS = /^(match|name|identify|recogni[sz]e|blend|segment|count|compare|describe|write|read|solve|add|subtract|use|sort|classify|demonstrate|explain|represent|understand|determine|compose|decompose|build|make|find|tell|say|ask|answer|know|produce|isolate|distinguish|measure|order|draw|create|learn)\b/i;

/** A topic a person would say as it stands: "excavators", "the letter S". */
export const saidAsIs = (topic: string): boolean => {
  const t = topic.trim();
  return !!t && t.split(/\s+/).length <= MOST_WORDS && !/[()[\]:;/"]|\be\.g\b/.test(t) && !INSTRUCTS.test(t);
};

/** `today`: the brief's own plain sentence for the child ("We will match and name circles and squares."). */
export function helloLine(topic: string, today?: string): string {
  if (saidAsIs(topic)) return `Hi, I'm Pip! Today we're learning about ${topic.trim()}.`;
  const plain = today?.trim();
  return plain ? `Hi, I'm Pip! ${/[.!?]$/.test(plain) ? plain : `${plain}.`}` : 'Hi, I\'m Pip! I\'m so glad you\'re here.';
}
export const doneLine = (topic: string): string => (saidAsIs(topic) ? `You did it! Today we learned about ${topic.trim()}.` : 'You did it! Great work today.');
