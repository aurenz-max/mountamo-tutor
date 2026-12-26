import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import type { ConceptCardData, ConceptCardGridData } from '../types';
import { ConceptCard } from './ConceptCard';
import { useLuminaAI } from '../hooks/useLuminaAI';
import { SoundManager } from '../utils/SoundManager';
import { isPreReaderGrade } from '../utils/kindergartenMode';
import { useActivityPictures, type PictureWord } from '../utils/pictures';
import { LuminaAnswerChoice, LuminaButton, LuminaPanel, LuminaPicture, LuminaReadAloud } from '../ui';
import { usePrimitiveEvaluation, type ConceptCardGridMetrics, type PrimitiveEvaluationResult } from '../evaluation';
import { cardChoices, whichCardRound, type CardRoundAnswer } from './conceptCardRound';

interface ConceptCardGridProps {
  data: ConceptCardGridData;
  index?: number;
  instanceId?: string;
}

type Phase = 'explore' | 'round' | 'done';

/** How long a right answer stays on screen before the next clue. */
const RIGHT_PAUSE_MS = 1600;
const RIGHT_PAUSE_PRE_MS = 3400;

/**
 * Concept cards the child acts on (PRINCIPLES.md principle 1). The child opens the 3-4 cards; once every card has
 * been opened, a "which card?" round asks, for each card, a clue from that card's own content with its name taken
 * out, and the child taps the card it belongs to. A reader reads the clue and taps a name; a pre-reader hears the
 * clue from the tutor and taps a picture. A tap judges itself (no Check): a right answer moves on by itself, a miss
 * shows the right card and waits for a big Next. Choices never lock while the tutor talks. The round is recorded.
 */
const ConceptCardGrid: React.FC<ConceptCardGridProps> = ({ data, instanceId }) => {
  const cards: ConceptCardData[] = useMemo(() => (Array.isArray(data.cards) ? data.cards : []), [data.cards]);
  const preReader = isPreReaderGrade(cards[0]?.gradeLevel);
  const resolvedInstanceId = data.instanceId || instanceId || 'concept-card-grid';

  const [phase, setPhase] = useState<Phase>('explore');
  const [opened, setOpened] = useState<Set<number>>(() => new Set());
  const [focus, setFocus] = useState<{ index: number; flipped: boolean }>({ index: 0, flipped: false });
  const [pos, setPos] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [answers, setAnswers] = useState<CardRoundAnswer[]>([]);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clues = useMemo(() => whichCardRound(cards), [cards]);
  const clue = phase === 'round' ? clues[pos] : undefined;
  const choices = useMemo(() => (clue ? cardChoices(cards, clue) : []), [cards, clue]);
  const answered = chosen !== null;
  const allOpened = cards.length > 0 && opened.size >= cards.length;

  const pictureWord = (c: ConceptCardData | undefined): PictureWord[] =>
    (preReader && c?.cardEmoji ? [{ word: c.title.toLowerCase(), emoji: c.cardEmoji }] : []);
  const pictures = useActivityPictures(resolvedInstanceId, choices.flatMap(i => pictureWord(cards[i])), cards.flatMap(pictureWord));

  const { submitResult, hasSubmitted } = usePrimitiveEvaluation<ConceptCardGridMetrics>({
    primitiveType: 'concept-card-grid',
    instanceId: resolvedInstanceId,
    skillId: data.skillId,
    subskillId: data.subskillId,
    objectiveId: data.objectiveId,
    exhibitId: data.exhibitId,
    onSubmit: data.onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  // --- AI Tutoring Integration --- (one tutor line for the whole block; the cards speak through it)
  const focusCard = phase === 'explore' ? cards[focus.index] : (clue && answered ? cards[clue.cardIndex] : undefined);
  const aiPrimitiveData = {
    phase,
    title: focusCard?.title || '',
    definition: focusCard?.definition || '',
    conceptElementLabels: focusCard?.conceptElements?.map(el => el.label).join(', ') || '',
    curiosityNote: focusCard?.curiosityNote || '',
    timelineContext: focusCard?.timelineContext || '',
    cardIndex: phase === 'explore' ? focus.index + 1 : (clue ? clue.cardIndex + 1 : 0),
    totalCards: cards.length,
    isFlipped: phase === 'explore' && focus.flipped,
    cardsOpened: opened.size,
    clue: clue?.clue || '',
    clueIndex: phase === 'round' ? pos + 1 : 0,
    totalClues: clues.length,
    answered,
    answeredRight: answered && clue ? chosen === clue.cardIndex : null,
  };

  const { sendText } = useLuminaAI({
    primitiveType: 'concept-card-grid',
    instanceId: resolvedInstanceId,
    primitiveData: aiPrimitiveData,
  });

  const askMsg = clue
    ? `[CARD_ROUND_ASK] A pre-reader is choosing a picture. Read this clue aloud, word for word, then ask "Which card is it?": `
      + `"${clue.clue}". Do not say the card's name or name any picture.`
    : '';
  const revealMsg = clue
    ? `[CARD_ROUND_REVEAL] The child has tapped. Say warmly: "It is ${clue.title}!" then read this aloud, word for word: "${clue.full}".`
    : '';

  // PRE: the tutor reads each clue when it is asked.
  useEffect(() => {
    if (!preReader || phase !== 'round' || !clue || answered) return;
    sendText(askMsg, { silent: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos, phase, preReader]);

  useEffect(() => () => { if (advanceTimer.current) clearTimeout(advanceTimer.current); }, []);

  const onFlip = useCallback((index: number, flipped: boolean) => {
    setFocus({ index, flipped });
    if (flipped) setOpened(prev => (prev.has(index) ? prev : new Set(Array.from(prev).concat(index))));
  }, []);

  const startRound = () => {
    SoundManager.tap();
    setPos(0);
    setChosen(null);
    setAnswers([]);
    setPhase('round');
  };

  const finish = useCallback((all: CardRoundAnswer[]) => {
    setPhase('done');
    if (preReader) {
      sendText(`[CARD_ROUND_COMPLETE] The pre-reader matched all ${clues.length} clues. Celebrate in 1-2 warm sentences.`, { silent: true });
    }
    if (hasSubmitted || clues.length === 0) return;
    const firsts = new Map<number, CardRoundAnswer>();
    for (const a of all) if (!firsts.has(a.cardIndex)) firsts.set(a.cardIndex, a);
    const correct = Array.from(firsts.values()).filter(a => a.correct).length;
    const score = Math.round((correct / clues.length) * 100);
    submitResult(score >= 80, score, {
      type: 'concept-card-grid',
      totalCards: cards.length,
      cardsOpened: opened.size,
      cluesAsked: clues.length,
      correct,
      answers: all,
    }, { answers: all });
  }, [cards.length, clues.length, hasSubmitted, opened.size, preReader, sendText, submitResult]);

  const goNext = useCallback(() => {
    if (advanceTimer.current) { clearTimeout(advanceTimer.current); advanceTimer.current = null; }
    if (pos + 1 >= clues.length) { finish(answers); return; }
    setChosen(null);
    setPos(pos + 1);
  }, [answers, clues.length, finish, pos]);
  const goNextRef = useRef(goNext);
  useEffect(() => { goNextRef.current = goNext; }, [goNext]);

  const choose = (cardIndex: number) => {
    if (!clue || answered) return;
    const correct = cardIndex === clue.cardIndex;
    setChosen(cardIndex);
    setAnswers(prev => [...prev, { cardIndex: clue.cardIndex, title: clue.title, chosenIndex: cardIndex, correct, clueFrom: clue.source }]);
    if (preReader) sendText(revealMsg, { silent: true });
    if (correct) {
      SoundManager.playCorrect();
      advanceTimer.current = setTimeout(() => goNextRef.current(), preReader ? RIGHT_PAUSE_PRE_MS : RIGHT_PAUSE_MS);
    } else {
      SoundManager.playIncorrect();
    }
  };

  if (cards.length === 0) return null;

  if (phase === 'explore') {
    return (
      <div className="flex flex-col items-center gap-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 justify-items-center max-w-7xl mx-auto w-full">
          {cards.map((card, i) => (
            <div key={i} className="w-full flex justify-center" style={{ animationDelay: `${i * 150}ms` }}>
              <ConceptCard data={card} index={i} totalCards={cards.length} sendText={sendText} onFlip={flipped => onFlip(i, flipped)} />
            </div>
          ))}
        </div>
        {clues.length > 0 && (allOpened ? (
          <LuminaButton
            onClick={startRound}
            tone="primary"
            aria-label="Which card is it?"
            className="h-16 px-8 rounded-full text-lg font-bold flex items-center gap-2 animate-pulse"
          >
            {!preReader && 'Which card is it?'}
            <ArrowRight size={28} />
          </LuminaButton>
        ) : !preReader && (
          <p className="text-sm text-slate-400">Open every card. Then you will match clues to the cards.</p>
        ))}
      </div>
    );
  }

  if (phase === 'round' && clue) {
    const stateOf = (i: number) => (!answered ? 'idle' : i === clue.cardIndex ? 'correct' : i === chosen ? 'incorrect' : 'dimmed');
    const missed = answered && chosen !== clue.cardIndex;
    return (
      <div className="w-full max-w-2xl mx-auto px-6 py-8 flex flex-col items-center gap-6" data-testid="card-round">
        <LuminaPanel className="w-full p-6 flex flex-col items-center gap-3 text-center">
          {preReader ? (
            <LuminaReadAloud
              iconOnly
              size="lg"
              accent="cyan"
              className="scale-150 my-4"
              aria-label="Hear it again"
              onClick={() => { SoundManager.tap(); sendText(answered ? revealMsg : askMsg, { silent: true }); }}
            />
          ) : (
            <>
              <span className="text-sm text-slate-400">Which card is this about?</span>
              <p className="text-xl text-white leading-relaxed" data-testid="card-clue">{answered ? clue.full : clue.clue}</p>
            </>
          )}
        </LuminaPanel>

        <div className={preReader ? 'grid grid-cols-2 gap-4 w-full max-w-lg' : 'flex flex-col gap-3 w-full max-w-md'} role="group" aria-label="Choices">
          {choices.map((i, n) => (
            <LuminaAnswerChoice
              key={i}
              data-choice={i}
              state={stateOf(i)}
              disabled={answered}
              onClick={() => choose(i)}
              aria-label={preReader ? `Picture ${n + 1}` : cards[i].title}
              className={preReader ? 'p-3 flex items-center justify-center min-h-32' : 'p-4 text-base text-slate-100'}
            >
              {preReader
                ? <LuminaPicture set={pictures} word={cards[i].title.toLowerCase()} emoji={cards[i].cardEmoji || '⭐'} emojiSize="text-6xl" className="h-24 w-24" moves={answered && i === clue.cardIndex && 'by-itself'} />
                : cards[i].title}
            </LuminaAnswerChoice>
          ))}
        </div>

        {missed && (
          <LuminaButton onClick={goNext} tone="primary" aria-label="Next clue" className="h-16 px-8 rounded-full text-lg font-bold flex items-center gap-2">
            {!preReader && 'Next'}
            <ArrowRight size={28} />
          </LuminaButton>
        )}
        {!preReader && <span className="text-[10px] uppercase tracking-widest text-slate-500 font-medium">{pos + 1} / {clues.length}</span>}
      </div>
    );
  }

  const right = new Set(answers.filter(a => a.correct).map(a => a.cardIndex)).size;
  return (
    <div className="w-full max-w-lg mx-auto px-6 py-12 flex flex-col items-center text-center gap-6">
      {preReader ? (
        <div className="text-7xl" role="status" aria-label="All done">🎉</div>
      ) : (
        <LuminaPanel className="p-6 rounded-2xl flex flex-col items-center w-full">
          <span className="text-3xl font-bold text-white">{right} / {clues.length}</span>
          <span className="text-slate-400 text-sm">cards matched to their clue</span>
        </LuminaPanel>
      )}
      <LuminaButton
        onClick={() => { SoundManager.tap(); setPhase('explore'); }}
        tone="ghost"
        aria-label="Look at the cards again"
        className="h-14 px-6 rounded-full font-bold flex items-center gap-2"
      >
        <RotateCcw size={22} />
        {!preReader && 'Look at the cards again'}
      </LuminaButton>
    </div>
  );
};

export default ConceptCardGrid;
