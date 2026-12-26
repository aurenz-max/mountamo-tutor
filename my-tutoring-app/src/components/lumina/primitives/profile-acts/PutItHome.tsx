'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Home } from 'lucide-react';
import type { DrawnThing } from '../../things/things';
import { drawnSet } from '../../things/things';
import { LuminaAnswerChoice, LuminaButton, LuminaDrawn, LuminaPanel, LuminaPrompt, LuminaReadAloud } from '../../ui';
import { SoundManager } from '../../utils/SoundManager';
import type { HomeAnswer, HomeChoice, HomeQuestion } from './putItHomeModel';

export interface PutItHomeProps {
  /** The organism, as the card names it. */
  name: string;
  /** Its library drawing; null shows its name on a token. */
  drawing: DrawnThing | null;
  questions: HomeQuestion[];
  preReader: boolean;
  /** Called once, after the last question. */
  onDone: (answers: HomeAnswer[]) => void;
  /** Called after each answer, so the card can show that field. */
  onAnswered?: (answer: HomeAnswer) => void;
  /** Sends a silent cue to the tutor. */
  say?: (message: string) => void;
}

const RIGHT_PAUSE_MS = 1600;
const RIGHT_PAUSE_PRE_MS = 3200;

const askOf = (q: HomeQuestion, name: string) => q.kind === 'home'
  ? `Where does the ${name} live? Drag it to its home.`
  : `What does the ${name} eat? Drag it to its food.`;

/**
 * Put it home (PRINCIPLES.md principle 1): the child drags the organism onto where it lives, then onto what it eats,
 * each from three. Tapping a place works too, so a child still learning to drag is never stuck. The places never lock
 * while the tutor talks; each question is judged on the drop, then the card's own words for it show.
 */
export const PutItHome: React.FC<PutItHomeProps> = ({ name, drawing, questions, preReader, onDone, onAnswered, say }) => {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<HomeAnswer[]>([]);
  const [drag, setDrag] = useState<{ id: number; x0: number; y0: number; dx: number; dy: number } | null>(null);
  const tileRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const q = questions[idx];
  const answer = answers.find(a => a.kind === q?.kind) ?? null;
  const set = useMemo(() => drawnSet((q?.choices ?? []).map(c => `:${c.drawing}`)), [q]);

  // A pre-reader hears each question; nothing is printed for them.
  useEffect(() => {
    if (!preReader || !say || !q) return;
    say(`[${q.kind === 'home' ? 'HOME' : 'FOOD'}_ASK] Ask the child, in one short sentence: "${askOf(q, name)}" `
      + 'Never name any of the three pictures, and never say where it lives or what it eats.');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, preReader]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const next = (all: HomeAnswer[]) => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (idx + 1 >= questions.length) onDone(all);
    else setIdx(idx + 1);
  };

  const choose = (c: HomeChoice, how: HomeAnswer['how']) => {
    if (!q || answer) return;
    const a: HomeAnswer = { kind: q.kind, answerId: q.answer.id, chosenId: c.id, correct: c.id === q.answer.id, how };
    const all = [...answers, a];
    setAnswers(all);
    onAnswered?.(a);
    if (a.correct) SoundManager.playCorrect(); else SoundManager.playIncorrect();
    if (preReader && say) {
      say(`[${q.kind === 'home' ? 'HOME' : 'FOOD'}_REVEAL] The child chose ${a.correct ? 'right' : 'another picture'}. `
        + `${a.correct ? 'Cheer in a few words, then read' : 'Say kindly that it is this one, then read'} this aloud, word for word: `
        + `"The ${name} ${q.kind === 'home' ? 'lives in' : 'eats'} ${q.fieldText}."`);
    }
    if (a.correct) timer.current = setTimeout(() => next(all), preReader ? RIGHT_PAUSE_PRE_MS : RIGHT_PAUSE_MS);
  };

  if (!q) return null;

  const tileUnder = (x: number, y: number): HomeChoice | undefined => q.choices.find(c => {
    const r = tileRefs.current.get(c.id)?.getBoundingClientRect();
    return !!r && r.width > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  });
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (answer) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    setDrag({ id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 });
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag || e.pointerId !== drag.id) return;
    setDrag({ ...drag, dx: e.clientX - drag.x0, dy: e.clientY - drag.y0 });
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    setDrag(null);
    const hit = tileUnder(e.clientX, e.clientY);
    if (hit) choose(hit, 'drag');
  };

  const stateOf = (c: HomeChoice) => (!answer ? 'idle'
    : c.id === q.answer.id ? 'correct'
    : c.id === answer.chosenId ? 'incorrect' : 'dimmed');
  // Once answered, the organism sits on its real home.
  const placedOn = answer ? q.answer.id : null;
  const token = (
    <div className="flex flex-col items-center gap-1 pointer-events-none">
      {drawing
        ? <img src={drawing.src} alt="" draggable={false} className="h-20 w-auto max-w-[8rem] object-contain select-none" />
        : <span className="rounded-full bg-emerald-400/20 border border-emerald-300/40 px-4 py-3 text-slate-100 font-bold">{preReader ? '' : name}</span>}
    </div>
  );

  return (
    <LuminaPanel className="space-y-4" data-testid="put-it-home">
      <div className="flex items-center gap-2">
        <Home className="w-5 h-5 text-emerald-300" />
        {!preReader && <span className="font-bold text-emerald-200">{q.kind === 'home' ? 'Put it home' : 'Feed it'}</span>}
        {preReader && say && (
          <LuminaReadAloud iconOnly size="sm" accent="cyan" aria-label="Hear the question again"
            onClick={() => { SoundManager.tap(); say(`[${q.kind === 'home' ? 'HOME' : 'FOOD'}_ASK] Ask again, in one short sentence: "${askOf(q, name)}" Never name any of the pictures.`); }} />
        )}
      </div>
      {!preReader && <LuminaPrompt>{askOf(q, name)}</LuminaPrompt>}

      {/* The organism: drag it onto a place. */}
      {!placedOn && (
        <div className="flex justify-center">
          <div
            data-testid="home-token"
            aria-label={`Drag the ${name}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => setDrag(null)}
            className={`touch-none select-none rounded-2xl p-2 ${drag ? 'cursor-grabbing z-10 scale-110' : 'cursor-grab transition-transform'}`}
            style={drag ? { transform: `translate(${drag.dx}px, ${drag.dy}px)` } : undefined}
          >
            {token}
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3" role="group" aria-label="Places">
        {q.choices.map((c, i) => (
          <LuminaAnswerChoice
            key={c.id}
            ref={el => { if (el) tileRefs.current.set(c.id, el); else tileRefs.current.delete(c.id); }}
            data-choice={c.id}
            state={stateOf(c)}
            onClick={() => choose(c, 'tap')}
            aria-label={preReader ? `Picture ${i + 1}` : c.label}
            className="p-3 min-h-36 flex flex-col items-center justify-center gap-2 text-center"
          >
            <span className="text-6xl leading-none"><LuminaDrawn set={set} emoji={`:${c.drawing}`} grow={1.2} /></span>
            {!preReader && <span className="text-sm text-slate-100 font-medium">{c.label}</span>}
            {placedOn === c.id && <span className="absolute bottom-2 right-2">{drawing ? <img src={drawing.src} alt="" className="h-10 w-auto" /> : null}</span>}
          </LuminaAnswerChoice>
        ))}
      </div>

      {answer && (
        <div role="status" className="text-center space-y-2">
          {!preReader && (
            <p className="text-slate-200">
              The {name} {q.kind === 'home' ? 'lives in' : 'eats'}: <span className="font-semibold">{q.fieldText}</span>
            </p>
          )}
          {!answer.correct && (
            <LuminaButton tone="primary" aria-label="Next" onClick={() => next(answers)} className="h-14 px-6 rounded-full inline-flex items-center gap-2">
              {!preReader && 'Next'}<ArrowRight size={24} />
            </LuminaButton>
          )}
        </div>
      )}
    </LuminaPanel>
  );
};

export default PutItHome;
