'use client';

/**
 * DiLetterSounds — the first Direct Instruction primitive: the child says the
 * sound a printed letter makes (or the first sound of a word), out loud, and the
 * Live tutor teaches it on the shared tutor/JEV workspace
 * (below; wired on its boss, `diLetterSounds.card.ts` + `diLetterSounds.boss.ts`).
 *
 * The scripted DISTAR drill that used to run when no live runtime was mounted
 * was deleted in LA-14 S5 (qa/live-runtime-handoffs/13-delete-di-scripted-drills.md).
 * The DISTAR content that is task structure (the keyword route, the elicitation
 * fork, the clipped-stop ruling, the block on letter NAMES) lives in
 * `diLetterSoundsDomain`; an unbound mount renders a visible "needs the tutor"
 * state (`DiTeachingStage`).
 */

/**
 * The stage: the letter-sounds stage as a tutor/JEV teaching
 * workspace (fourth adopter, after Counting Board, Shape Sorter and the number
 * train; first adopter outside math, and the first DI pack to migrate).
 *
 * What the DI pedagogy KEEPS, because it is task structure rather than control
 * protocol: the child answers out loud in every mode; the printed stimulus stays
 * on screen at every tier; a short vowel accepts its keyword (it distorts alone);
 * a stop is still judged as a clipped release; the letter's NAME is still not
 * the answer. What it loses is the requirement that the tutor say one exact
 * sentence and that the application read progression out of those words.
 *
 * Objects: the stimulus card (the printed grapheme, or the keyword in print for
 * onset isolation) and the keyword picture. On an onset item the picture is
 * always drawn (it carries the spoken word for a pre-reader); on a grapheme item
 * it is the `keyword_picture` lever (ruling R4), on screen at easy only, because
 * a child who hears first sounds can answer from it. The tutor can mark either
 * one. It never says the item's sound or its keyword route ("moon starts with
 * mmm") before the child tries (R2, 2026-10-03); a model is a DIFFERENT letter.
 *
 * LEVERS (`diLetterSoundsLevers.ts`, DI family 4): the model card, the keyword
 * picture, DISTAR's continuous-sound arrow under a held letter, and empty sound
 * boxes under an onset picture, the first lit.
 *
 * The workspace binding, evaluation and recap are `DiTeachingStage`.
 */

import { LuminaDrawn } from '../../../ui';
import { drawnSet } from '../../../things/things';
import React, { useMemo } from 'react';
import DiTeachingStage, { diStageMetrics, type DiStageView } from './DiTeachingStage';
import { buildLetterSoundItems, workspaceScene, type LetterSoundItem } from './diLetterSoundsDomain';
import { diLetterSoundsBoss } from './diLetterSounds.boss';
import { FIRST_BOX, KEYWORD_SOUNDS, MODEL_SOUND, SOUND_ARROW, LETTER_LEVERS, modelFor, pictureShown,
  startingLevers } from './diLetterSoundsLevers';
import type { LetterSoundMenuEntry } from './diLetterSoundsMenu';
import { DiModelCard } from './DiModelCard';
import { letterSoundTally } from '../literacy/readingRecord';
import type { PrimitiveEvaluationResult, DiLetterSoundsMetrics } from '../../../evaluation/types';
import type { DiLetterSoundChallenge, DiLetterSoundChallengeType } from './diLetterSoundsDomain';

export type { DiLetterSoundChallenge, DiLetterSoundChallengeType, DiLetterSoundsSupportTier } from './diLetterSoundsDomain';

export interface DiLetterSoundsData {
  title: string;
  description: string;
  /** Letter-sound items, up to `DI_LETTER_SOUNDS_MAX_ITEMS` for a named review
   *  set. REQUIRED. Built by the menu-scoped generator. */
  challenges: DiLetterSoundChallenge[];
  /** Session core task identity — the resolved/primary eval-mode skill. */
  challengeType: DiLetterSoundChallengeType;
  /** Flat "m, s, f" item-set summary, attached by the generator for the
   *  tutoring scaffold's RUNTIME STATE (catalog contextKey `letters`). */
  letters?: string;
  gradeLevel?: string;
  /** Letters the OBJECTIVE names that the session's modes cannot ask.
   *  Reported by the generator, never silently dropped. */
  unaskableLetters?: string[];

  // Evaluation props (auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  componentIntent?: string;
  objectiveText?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<DiLetterSoundsMetrics>) => void;
}

export interface DiLetterSoundsProps {
  data: DiLetterSoundsData;
  index?: number;
  className?: string;
  runtimePlanItemId?: string;
  /** The RESOLVED eval mode from the live mount; never rebuilt from a label. */
  runtimeEvalMode?: string;
}

const COPY = {
  empty: 'These sounds are still being prepared. Try generating this practice again.',
  title: 'Letter Sounds', badge: 'Say it out loud', prompt: 'Say the sound out loud, or ask for help.',
  heading: 'Great work today!', celebration: 'You said every sound!',
};

/** The model card: a DIFFERENT letter with its picture (onset: a different picture with its word). */
function ModelCard({ model, onset }: { model: LetterSoundMenuEntry; onset: boolean }) {
  return <DiModelCard lever={MODEL_SOUND} data-model-letter={model.letter} aria-label={`My turn: ${onset ? model.keyword : `the letter ${model.letter}`}`}
    className="flex items-center gap-3">
    <span aria-hidden="true" className="text-4xl leading-none"><LuminaDrawn set={drawnSet([model.emoji])} emoji={model.emoji} grow={1.25} /></span>
    <span className={`font-bold ${onset ? 'text-2xl lowercase' : 'text-4xl'}`}>{onset ? model.keyword : model.letter}</span>
  </DiModelCard>;
}

function stimulus(item: LetterSoundItem, marks: readonly string[], view: DiStageView, model: LetterSoundMenuEntry | null) {
  const printed = item.stimulus === 'word' ? item.keyword : item.letter;
  const onset = item.stimulus === 'word';
  const boxes = onset && view.pulled.includes(FIRST_BOX) ? KEYWORD_SOUNDS[item.keyword.toLowerCase()] ?? 0 : 0;
  return <div data-practice-item={view.practice || undefined} className="flex flex-wrap items-center justify-center gap-6">
    <div className="flex flex-col items-center gap-4">
      {pictureShown(item, view.pulled) && <div data-sound-object="picture" data-pip-object="stage" data-lever={onset ? undefined : 'keyword_picture'}
        data-tutor-demonstration={marks.includes('picture')}
        aria-label={`Picture of a ${item.keyword}`}
        className={`rounded-2xl border px-6 py-3 text-7xl leading-none ${marks.includes('picture')
          ? 'border-purple-300 outline outline-2 outline-dashed outline-offset-4 outline-purple-400'
          : 'border-transparent'}`}>
        <span aria-hidden="true"><LuminaDrawn set={drawnSet([item.emoji])} emoji={item.emoji} grow={1.25} /></span>
      </div>}
      {boxes > 0 && <div data-lever={FIRST_BOX} aria-label="One box for each sound in the word; the first box is lit" className="flex gap-2">
        {Array.from({ length: boxes }, (_, i) => <span key={i} data-sound-box={i} data-lit={i === 0}
          className={`h-10 w-10 rounded-lg border-2 ${i === 0 ? 'border-amber-300 bg-amber-400/30' : 'border-slate-400/60 bg-slate-800/40'}`} />)}
      </div>}
      <div data-sound-object="stimulus" data-assignment-target="true"
        data-tutor-demonstration={marks.includes('stimulus')}
        aria-label={onset ? `The word ${item.keyword}` : `The letter ${item.letter}`}
        className={`rounded-2xl border-2 border-amber-300 bg-amber-400/10 px-10 py-4 font-bold tracking-wide text-white ${
          onset ? 'text-5xl lowercase' : 'text-7xl'} ${marks.includes('stimulus')
            ? 'outline outline-2 outline-dashed outline-offset-4 outline-purple-400' : ''}`}>
        {printed}
      </div>
      {/* DISTAR's continuous-sound mark: a ball and a long arrow. It says "hold it", never which sound. */}
      {view.pulled.includes(SOUND_ARROW) && <div data-lever={SOUND_ARROW} aria-label="Hold the sound" className="flex w-40 items-center">
        <span className="h-4 w-4 rounded-full bg-amber-300" />
        <span className="h-1 flex-1 bg-amber-300" />
        <span className="h-0 w-0 border-y-[8px] border-l-[14px] border-y-transparent border-l-amber-300" />
      </div>}
    </div>
    {model && view.pulled.includes(MODEL_SOUND) && <ModelCard model={model} onset={onset} />}
  </div>;
}

/** PLATFORM PROP CONTRACT: registry primitives mount as
 *  `<Component data={…} index={…} />` — the generated data arrives as ONE `data`
 *  prop (evaluation props merged in), never spread across props. */
export const DiLetterSounds: React.FC<DiLetterSoundsProps> = ({ data, className, runtimePlanItemId, runtimeEvalMode }) => {
  const items = useMemo(() => buildLetterSoundItems(data.challenges), [data.challenges]);
  // The levers read the whole session: a model is never a letter or picture a later item asks.
  const levers = useMemo(() => ({ ...LETTER_LEVERS.bind({ items }), starting: startingLevers }), [items]);
  return <DiTeachingStage<LetterSoundItem, DiLetterSoundsMetrics> primitiveId="di-letter-sounds" data={data}
    items={items} runtimeEvalMode={runtimeEvalMode} className={className} runtimePlanItemId={runtimePlanItemId}
    assignment={diLetterSoundsBoss.assignment} scene={(item, view) => workspaceScene(item, view)} copy={COPY} levers={levers}
    stimulus={(item, marks, view) => stimulus(item, marks, view, view.practice ? null : modelFor(item, items))}
    recapLabel={item => item.stimulus === 'word' ? item.keyword : item.letter}
    metrics={result => ({ type: 'di-letter-sounds', ...diStageMetrics(result, items, data.challengeType),
      // A printed letter's sound said on the first try counts toward that letter's pair (`service/componentMastery`).
      // A first sound heard in a word is phonemic awareness, not print to sound: left out.
      componentTallies: letterSoundTally(items.filter(item => item.stimulus === 'letter')
        .map(item => ({ id: item.id, letters: item.letter })), result.teachingAttempts) })} />;
};

export default DiLetterSounds;
