'use client';
/**
 * The comparison panel when the lesson director runs the session (the tutor-ready contract, `service/director/tutorReady.ts`).
 * Chris's 12-28 run: the panel showed two cards of text bullets to a child who cannot read, and Pip, who says only exact
 * lines under the director, said nothing about them. Here it is one frame at a time:
 *   meet the first thing (its picture, big; Pip says what it is) -> tap it -> meet the second -> tap it ->
 *   both pictures side by side, one "which one?" check at a time, answered by tapping a picture.
 * Code writes every line from the panel's own content and judges every tap; nothing here calls a model.
 */
import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { LuminaAnswerChoice } from '../ui';
import { SoundManager } from '../utils/SoundManager';
import { fitLine, whichOneChecks } from '../service/director/tutorReady';
import { useOnBoard } from '../components/director/onBoard';

export interface FrameItem { name: string; description?: string; points?: string[] }
export interface FrameAnswer { ask: string; answer: string; tapped: string; isCorrect: boolean; attemptNumber: number }

type Frame = { at: 'meet'; item: 1 | 2 } | { at: 'check'; index: number } | { at: 'done' };

/** A right answer stays on screen this long before the next check. */
const RIGHT_PAUSE_MS = 2200;

export const ComparisonFrames: React.FC<{
  item1: FrameItem;
  item2: FrameItem;
  image1: string | null;
  image2: string | null;
  /** True/false statements, used only when no "which one?" check can be built from the points. */
  gates: { question: string; correctAnswer: boolean }[];
  say: (line: string) => void;
  onDone: (answers: FrameAnswer[]) => void;
}> = ({ item1, item2, image1, image2, gates, say, onDone }) => {
  const [checks] = useState(() => {
    const which = whichOneChecks(item1, item2).map(c => ({ ask: c.ask, answer: c.answer as 1 | 2 | boolean }));
    return which.length ? which : gates.map(g => ({ ask: fitLine(g.question, 'Is that right?'), answer: g.correctAnswer as 1 | 2 | boolean }));
  });
  const thumbs = checks.length > 0 && typeof checks[0].answer === 'boolean';
  const [frame, setFrame] = useState<Frame>({ at: 'meet', item: 1 });
  const [tapped, setTapped] = useState<{ choice: 1 | 2 | boolean; right: boolean } | null>(null);
  const answers = useRef<FrameAnswer[]>([]);
  const tries = useRef<Record<number, number>>({});
  const items = { 1: item1, 2: item2 } as const;
  const images = { 1: image1, 2: image2 } as const;
  const live = useOnBoard();
  const said = useRef('');
  // Pip names a thing only once its picture is on the board (or after a while, with the placeholder showing).
  const [waited, setWaited] = useState(false);
  useEffect(() => { const t = setTimeout(() => setWaited(true), 8000); return () => clearTimeout(t); }, []);
  const pictureIn = frame.at !== 'meet' || !!images[frame.item] || waited;

  // Pip says each frame's line as it comes up.
  const key = frame.at === 'meet' ? `meet-${frame.item}` : frame.at === 'check' ? `check-${frame.index}` : 'done';
  useEffect(() => {
    if (!live || !pictureIn || said.current === key) return;
    said.current = key;
    if (frame.at === 'meet') {
      const it = items[frame.item];
      say(fitLine(`${frame.item === 1 ? 'This is' : 'And this is'} the ${it.name.toLowerCase()}.`, it.description, 'Tap it!'));
    } else if (frame.at === 'check') {
      say(checks[frame.index].ask);
    } else {
      onDone(answers.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, live, pictureIn]);

  const nameOf = (c: 1 | 2 | boolean) => (typeof c === 'boolean' ? (c ? 'yes' : 'no') : items[c].name);
  const next = () => setFrame(f => (f.at === 'check' && f.index + 1 < checks.length ? { at: 'check', index: f.index + 1 } : { at: 'done' }));

  const meet = (n: 1 | 2) => {
    SoundManager.tap();
    if (n === 1) setFrame({ at: 'meet', item: 2 });
    else setFrame(checks.length ? { at: 'check', index: 0 } : { at: 'done' });
  };

  // Taps are never blocked: an answer while Pip talks counts.
  const answer = (choice: 1 | 2 | boolean) => {
    if (frame.at !== 'check' || tapped?.right) return;
    const check = checks[frame.index];
    const right = choice === check.answer;
    const attempt = (tries.current[frame.index] ?? 0) + 1;
    tries.current[frame.index] = attempt;
    answers.current.push({ ask: check.ask, answer: nameOf(check.answer), tapped: nameOf(choice), isCorrect: right, attemptNumber: attempt });
    setTapped({ choice, right });
    if (right) {
      SoundManager.playCorrect();
      say(typeof choice === 'boolean' ? 'Yes, that is right!' : `Yes! The ${items[choice].name.toLowerCase()}.`);
      setTimeout(() => { setTapped(null); next(); }, RIGHT_PAUSE_MS);
    } else {
      SoundManager.playIncorrect();
      say(typeof choice === 'boolean' ? fitLine('Not quite. Listen again.', check.ask)
        : fitLine(`That's the ${items[choice].name.toLowerCase()}.`, check.ask));
      setTimeout(() => setTapped(t => (t && !t.right ? null : t)), 1200);
    }
  };

  const picture = (n: 1 | 2, big: boolean) => (
    <div className={`flex w-full flex-col items-center gap-3 ${big ? 'max-w-xl' : 'max-w-xs'}`}>
      <div className="relative aspect-square w-full overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60">
        {images[n] ? <img src={images[n]!} alt={items[n].name} draggable={false} className="h-full w-full object-contain" />
          : <div className="h-full w-full animate-pulse bg-slate-800/60" aria-label={`Drawing the ${items[n].name}`} />}
      </div>
      <span className={`font-semibold text-slate-100 ${big ? 'text-3xl' : 'text-xl'}`}>{items[n].name}</span>
    </div>
  );

  return (
    <div className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-6 p-4" data-tutor-frame={key}>
      <AnimatePresence mode="wait">
        {frame.at === 'meet' && (
          <motion.button key={key} type="button" onClick={() => meet(frame.item)} data-frame-target={`item-${frame.item}`}
            initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ duration: 0.45 }}
            className="flex w-full justify-center rounded-3xl p-2 outline-none ring-cyan-300/60 focus-visible:ring-4">
            {picture(frame.item, true)}
          </motion.button>
        )}
        {frame.at === 'check' && (
          <motion.div key="check" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex w-full flex-col items-center gap-6">
            <div className="grid w-full max-w-3xl grid-cols-2 gap-6" role="group" aria-label="Which one?">
              {([1, 2] as const).map(n => (
                <LuminaAnswerChoice key={n} data-frame-target={`item-${n}`} className="flex justify-center p-3"
                  state={thumbs || !tapped || tapped.choice !== n ? 'idle' : tapped.right ? 'correct' : 'incorrect'}
                  onClick={() => (thumbs ? undefined : answer(n))} aria-label={items[n].name}>
                  {picture(n, false)}
                </LuminaAnswerChoice>
              ))}
            </div>
            {thumbs && (
              <div className="flex gap-8">
                {[true, false].map(v => (
                  <LuminaAnswerChoice key={String(v)} data-frame-target={v ? 'yes' : 'no'} className="flex h-24 w-32 items-center justify-center"
                    state={!tapped || tapped.choice !== v ? 'idle' : tapped.right ? 'correct' : 'incorrect'} onClick={() => answer(v)} aria-label={v ? 'Yes' : 'No'}>
                    {v ? <ThumbsUp className="h-12 w-12 text-emerald-300" /> : <ThumbsDown className="h-12 w-12 text-rose-300" />}
                  </LuminaAnswerChoice>
                ))}
              </div>
            )}
          </motion.div>
        )}
        {frame.at === 'done' && (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="grid w-full max-w-3xl grid-cols-2 gap-6">
            {picture(1, false)}
            {picture(2, false)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
