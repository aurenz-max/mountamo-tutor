/**
 * foundation-explorer's content for the shared workspace, pure: each concept is taught (an ungraded section with its
 * line), then checked (its self-check, answered by tapping a choice or saying it). Behavior lives in the boss runtime;
 * this file only says what each item is, how it is asked, what its key is, and what the board shows.
 */
import type { FoundationConcept, FoundationExplorerData } from '../types';
import type { WorkspaceScene } from '../components/live-activity/runtime/useTeachingWorkspace';
import { askLeaks, containsPhrase, type SpokenKey } from '../components/live-activity/spokenKey';
import type { KnownMiss } from '../components/live-activity/runtime/spokenMissContract';

export interface FoundationItem {
  id: string;
  /** Which concept, in lesson order. */
  index: number;
  concept: FoundationConcept;
}

/** A self-check the board can show and the code can judge. */
const checkable = (c: FoundationConcept) => {
  const s = c?.selfCheck;
  return !!s && typeof s.prompt === 'string' && !!s.prompt.trim() && Array.isArray(s.options) && s.options.length >= 2
    && Number.isInteger(s.correctIndex) && !!s.options[s.correctIndex]?.trim();
};

export const foundationItems = (data: Pick<FoundationExplorerData, 'concepts'>): FoundationItem[] =>
  (data.concepts ?? []).flatMap((concept, index) => (checkable(concept) ? [{ id: `check-${index + 1}`, index, concept }] : []));

/** The ask is the self-check's own question. */
export const foundationAsk = (item: FoundationItem) => item.concept.selfCheck.prompt.trim();

/** The section's line: the concept's name, what it is, and where it is on the picture. A pre-reader gets the first two. */
export function teachLineFor(concept: FoundationConcept, preReader: boolean): string {
  const said = (t?: string) => (t ?? '').replace(/["“”]/g, '').trim();
  const parts = [`This is ${said(concept.name).replace(/^(the|a|an) /i, 'the ')}.`, said(concept.briefDefinition)];
  if (!preReader) parts.push(said(concept.inContext?.whereToFind));
  return parts.filter(Boolean).join(' ').replace(/\.\./g, '.');
}

/** Stable shuffle, so the answer never sits in a slot the generator chose. */
const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h; };
export const optionOrder = (concept: FoundationConcept): number[] =>
  concept.selfCheck.options.map((text, i) => ({ i, k: hash(`${concept.id}:${i}:${text}`) })).sort((a, b) => a.k - b.k).map(({ i }) => i);

/** Each choice's workspace target, by its place in the generator's list (never its place on screen). */
export const choiceTarget = (original: number) => `choice-${original + 1}`;

/** A choice the learner can say: a word or a short phrase. */
const SAYABLE = /^[A-Za-z0-9À-ÿ][A-Za-z0-9À-ÿ '.,:%()+=/-]*$/;
const sayable = (o: string) => SAYABLE.test(o.trim()) && o.trim().length <= 30 && o.trim().split(/\s+/).length <= 4;

/** The spoken key, or null when a choice cannot be said (then it is answered only by a tap). */
export function foundationKey(item: FoundationItem): SpokenKey | null {
  const { prompt, options, correctIndex } = item.concept.selfCheck;
  if (!options.every(sayable)) return null;
  const answer = options[correctIndex].trim();
  const menu = options.map(o => o.trim());
  if (menu.every(o => containsPhrase(prompt, o))) return { answer, alsoAccept: [], menu };
  const key: SpokenKey = { answer, alsoAccept: [], signatureError: 'Naming two choices, or hedging between them, is not an answer.' };
  return askLeaks(prompt, key).length ? null : key;
}

/** What a wrong answer shows. */
export type FoundationMiss = 'wrong_choice';
export const foundationMiss = (): FoundationMiss => 'wrong_choice';

export function foundationSpokenMisses(item: FoundationItem): KnownMiss[] {
  if (!foundationKey(item)) return [];
  const { options, correctIndex } = item.concept.selfCheck;
  const others = options.filter((_, i) => i !== correctIndex).map(o => o.trim());
  return others.length ? [{ id: 'wrong_choice', pattern: `The learner's answer is another of the choices: ${others.join(', ')}.`, examples: others.slice(0, 3) }] : [];
}

/** The learner's pick in words, never the key. */
export const describePick = (item: FoundationItem, original: number | null) =>
  original === null ? 'Nothing picked yet' : `Picked "${item.concept.selfCheck.options[original]?.trim() ?? ''}"`;

/** The harness's taps: the right choice and a wrong one. */
export function foundationHarnessTargets(item: FoundationItem): { correct: string; wrong: string | null } {
  const { options, correctIndex } = item.concept.selfCheck;
  const wrong = options.findIndex((_, i) => i !== correctIndex);
  return { correct: choiceTarget(correctIndex), wrong: wrong >= 0 ? choiceTarget(wrong) : null };
}

/** What the tutor is shown: the section being taught, or the check and its choices. */
export function workspaceScene(data: FoundationExplorerData, item: FoundationItem, stage: 'teach' | 'check', picked: number | null, preReader: boolean): WorkspaceScene {
  const c = item.concept;
  const shown = optionOrder(c).map(i => c.selfCheck.options[i].trim());
  return {
    objects: stage === 'check' ? optionOrder(c).map(i => ({ id: choiceTarget(i), label: c.selfCheck.options[i].trim(), selected: picked === i })) : [],
    facts: {
      kind: 'foundation explorer',
      picture: data.diagram?.description ?? '',
      concept: `${item.index + 1} of ${data.concepts.length}: ${c.name}`,
      ...(stage === 'teach'
        ? { stage: `teaching ${c.name}`, teach: `${c.briefDefinition} ${c.inContext?.whereToFind ?? ''}`.trim(), constraints: 'nothing to answer yet; the check comes after this part' }
        : { stage: 'check', choices: shown.join(' | '), constraints: 'answered by tapping one choice, or saying it', learnerWork: describePick(item, picked) }),
      ...(preReader ? { reader: 'the learner may not read' } : {}),
    },
  };
}
