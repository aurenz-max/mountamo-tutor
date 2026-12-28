/**
 * LuminaYesNo — thumbs up and thumbs down for a yes/no or true/false answer a pre-reader can give.
 *
 * Always one centered pair under the whole question, never under one of the things it is about (Chris, 2026-12-28:
 * the thumbs sat under the excavator and looked like they belonged to it). Each button is a `LuminaAnswerChoice`,
 * so it shows the same right/wrong states as every other answer. `data-pip-object` is `yes` / `no`.
 */
import * as React from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LuminaAnswerChoice, type AnswerChoiceState } from './LuminaAnswerChoice';

export interface LuminaYesNoProps {
  stateOf: (value: boolean) => AnswerChoiceState;
  onAnswer: (value: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export const LuminaYesNo: React.FC<LuminaYesNoProps> = ({ stateOf, onAnswer, disabled, className }) => (
  <div className={cn('flex w-full justify-center gap-6 sm:gap-10', className)} role="group" aria-label="Yes or no" data-yes-no>
    {[true, false].map(v => (
      <LuminaAnswerChoice key={String(v)} data-pip-object={v ? 'yes' : 'no'} className="flex h-24 w-32 items-center justify-center"
        state={stateOf(v)} disabled={disabled} onClick={() => onAnswer(v)} aria-label={v ? 'Yes' : 'No'}>
        {v ? <ThumbsUp className="h-12 w-12 text-emerald-300" /> : <ThumbsDown className="h-12 w-12 text-rose-300" />}
      </LuminaAnswerChoice>
    ))}
  </div>
);
