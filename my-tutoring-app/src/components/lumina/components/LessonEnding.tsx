'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import { LuminaButton, LuminaPanel } from '../ui';

/**
 * What a child sees after the last section of a kindergarten lesson, whatever was or wasn't checked or saved. It says the lesson
 * is over and nothing about what was learned: `LessonSummary` below it says that, from the results.
 */
export const LessonEnding: React.FC<{ onwardLabel: string; onOnward: () => void }> = ({ onwardLabel, onOnward }) => (
  <LuminaPanel role="status" className="mx-auto mt-16 flex max-w-2xl flex-col items-center gap-6 p-10 text-center">
    <span className="text-7xl" aria-hidden="true">🎉</span>
    <h2 className="text-4xl font-bold text-slate-100">All done!</h2>
    <LuminaButton tone="primary" className="h-16 px-8 text-xl" onClick={onOnward}>
      {onwardLabel}
      <ArrowRight className="ml-2 h-6 w-6" aria-hidden="true" />
    </LuminaButton>
  </LuminaPanel>
);
