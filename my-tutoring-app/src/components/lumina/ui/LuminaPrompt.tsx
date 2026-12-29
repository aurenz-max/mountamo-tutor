/**
 * LuminaPrompt — the task / question banner.
 *
 * The full-width panel that states what the student must do ("There are 3
 * stars already counted. Can you count on to find the total?"). Appears above
 * the interaction surface in every multi-phase primitive. Neutral glass by
 * default; pass an accent to tint it.
 *
 *   <LuminaPrompt>{currentChallenge.instruction}</LuminaPrompt>
 *   <LuminaPrompt accent="purple" center>Use the unit rate to find…</LuminaPrompt>
 */
import * as React from 'react';
import { cn } from '@/lib/utils';
import { LuminaReadAloud } from './LuminaReadAloud';
import { isSentence, promptText, SpokenPrompts } from './spokenPrompts';
import { accentSoftBg, accentSoftBorder, type LuminaAccent } from './tokens';

export interface LuminaPromptProps extends React.HTMLAttributes<HTMLDivElement> {
  accent?: LuminaAccent;
  center?: boolean;
}

export const LuminaPrompt = React.forwardRef<HTMLDivElement, LuminaPromptProps>(
  ({ className, accent, center, children, ...props }, ref) => {
    const say = React.useContext(SpokenPrompts), text = say ? promptText(children) : null;
    // For a child who cannot read: the button that says it again. The words stay for a screen reader.
    if (say && isSentence(text)) {
      return (
        <div ref={ref} className={cn('flex justify-center', className)} data-spoken-prompt="" {...props}>
          <LuminaReadAloud size="lg" iconOnly aria-label="Hear it again" onClick={() => say(text)} />
          <span className="sr-only">{children}</span>
        </div>
      );
    }
    return (
    <div
      ref={ref}
      className={cn(
        'rounded-xl border p-4',
        accent ? cn(accentSoftBg[accent], accentSoftBorder[accent]) : 'bg-white/5 border-white/10',
        center && 'text-center',
        className
      )}
      {...props}
    >
      <div className="text-slate-100 font-medium leading-relaxed">{children}</div>
    </div>
    );
  }
);
LuminaPrompt.displayName = 'LuminaPrompt';
