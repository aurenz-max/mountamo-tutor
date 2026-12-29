'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Home } from 'lucide-react';
import type { DrawnThing } from '../../things/things';
import { drawnSet } from '../../things/things';
import { LuminaAnswerChoice, LuminaDrawn, LuminaPanel, LuminaPrompt, LuminaReadAloud } from '../../ui';
import { SoundManager } from '../../utils/SoundManager';
import type { HomeAnswer, HomeChoice, HomeQuestion } from './putItHomeModel';
import { homeTarget } from './putItHomeWorkspace';

export interface PutItHomeProps {
  /** The organism, as the card names it. */
  name: string;
  /** Its library drawing; null shows its name on a token. */
  drawing: DrawnThing | null;
  /** The one question on screen; the tutor's runtime moves to the next. */
  question: HomeQuestion;
  preReader: boolean;
  /** False while the runtime is not taking an answer (the tutor is judging or between items). */
  open?: boolean;
  /** Called once per try with the chosen picture; the card judges and records it. */
  onChoose: (choice: HomeChoice, how: HomeAnswer['how']) => void;
  /** Asks the tutor to say the question again (a pre-reader cannot read it). */
  onHear?: () => void;
}

const askOf = (q: HomeQuestion, name: string) => q.kind === 'home'
  ? `Where does the ${name} live? Drag it to its home.`
  : `What does the ${name} eat? Drag it to its food.`;

/**
 * Put it home (PRINCIPLES.md principle 1): the child drags the organism onto where it lives, or onto what it eats,
 * from three. Tapping a place works too, so a child still learning to drag is never stuck. A right pick sits the
 * organism on its home and shows the card's own words; a wrong one is marked and nothing is revealed, so Try again
 * (a fresh mount, keyed by the card) is a real try. Moving on is the tutor's.
 */
export const PutItHome: React.FC<PutItHomeProps> = ({ name, drawing, question: q, preReader, open = true, onChoose, onHear }) => {
  const [chosen, setChosen] = useState<{ id: string; how: HomeAnswer['how'] } | null>(null);
  const [drag, setDrag] = useState<{ id: number; x0: number; y0: number; dx: number; dy: number } | null>(null);
  const tileRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const set = useMemo(() => drawnSet(q.choices.map(c => `:${c.drawing}`)), [q]);
  const right = chosen?.id === q.answer.id;

  const choose = (c: HomeChoice, how: HomeAnswer['how']) => {
    if (chosen || !open) return;
    setChosen({ id: c.id, how });
    if (c.id === q.answer.id) SoundManager.playCorrect(); else SoundManager.playIncorrect();
    onChoose(c, how);
  };

  const tileUnder = (x: number, y: number): HomeChoice | undefined => q.choices.find(c => {
    const r = tileRefs.current.get(c.id)?.getBoundingClientRect();
    return !!r && r.width > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  });
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (chosen || !open) return;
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

  // Only a right pick names the right place; a wrong one marks that picture alone.
  const stateOf = (c: HomeChoice) => (!chosen ? 'idle'
    : right ? (c.id === q.answer.id ? 'correct' : 'dimmed')
    : c.id === chosen.id ? 'incorrect' : 'idle');
  const placedOn = right ? q.answer.id : null;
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
        {preReader && onHear && (
          <LuminaReadAloud iconOnly size="sm" accent="cyan" aria-label="Hear the question again"
            onClick={() => { SoundManager.tap(); onHear(); }} />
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
            data-pip-object={homeTarget(i)}
            state={stateOf(c)}
            disabled={!open && !chosen}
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

      {right && !preReader && (
        <p role="status" className="text-center text-slate-200">
          The {name} {q.kind === 'home' ? 'lives in' : 'eats'}: <span className="font-semibold">{q.fieldText}</span>
        </p>
      )}
    </LuminaPanel>
  );
};

export default PutItHome;
