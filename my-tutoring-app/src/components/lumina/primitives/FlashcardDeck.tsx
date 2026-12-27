import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { FlashcardDeckData, FlashcardItem } from '../types';
import { BookOpen, Shuffle, ArrowRight } from 'lucide-react';
import { SoundManager } from '../utils/SoundManager';
import { useActivityPictures, type PictureWord } from '../utils/pictures';
import { useLuminaAI } from '../hooks/useLuminaAI';
import { isPreReaderGrade } from '../utils/kindergartenMode';
import { LuminaAnswerChoice, LuminaButton, LuminaPanel, LuminaPicture, LuminaReadAloud } from '../ui';
import { usePrimitiveEvaluation, type FlashcardDeckMetrics, type PrimitiveEvaluationResult } from '../evaluation';
import { recallChoices, maskTerm, type CardAnswer } from './flashcardRecall';

interface FlashcardDeckProps {
  data: FlashcardDeckData;
  className?: string;
  instanceId?: string;
}

type GamePhase = 'ready' | 'playing' | 'summary';

/** How long a right answer stays on screen before the next card, so the child sees the meaning they chose. */
const RIGHT_PAUSE_MS = 1400;
const RIGHT_PAUSE_PRE_MS = 3200;

/**
 * Flashcards the child answers (PRINCIPLES.md principle 1: the child acts). Each card asks before it turns over:
 * a reader sees the word and taps its meaning, a pre-reader hears the meaning and taps its picture. The choices are
 * other cards of the same deck, built by code (`flashcardRecall.ts`). Tapping an answer turns the card over to the
 * real meaning; a right answer moves on by itself, a missed card shows its meaning until the child taps on, and
 * comes back once at the end. There is no "I know it" button: what is recorded is what the child chose.
 */
const FlashcardDeck: React.FC<FlashcardDeckProps> = ({ data, className, instanceId }) => {
  const preReader = isPreReaderGrade(data.gradeLevel);

  const [phase, setPhase] = useState<GamePhase>(preReader ? 'playing' : 'ready');
  const [deck, setDeck] = useState<FlashcardItem[]>(data.cards);
  // The cards still to answer, by id: the deck in order, then each missed card once more.
  const [queue, setQueue] = useState<string[]>(() => data.cards.map(c => c.id));
  const [pos, setPos] = useState(0);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<CardAnswer[]>([]);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const byId = useMemo(() => new Map(deck.map(c => [c.id, c])), [deck]);
  const currentCard = phase === 'playing' ? byId.get(queue[pos]) : undefined;
  const choices = useMemo(
    () => (currentCard && deck.length >= 2 ? recallChoices(deck, currentCard) : []),
    [deck, currentCard],
  );
  const answered = chosenId !== null;
  const isFlipped = answered || (currentCard !== undefined && choices.length === 0);
  const attemptOf = (cardId: string) => answers.filter(a => a.cardId === cardId).length + 1;

  const pictureWord = (card: FlashcardItem | undefined): PictureWord[] => (preReader && card?.cardEmoji ? [{ word: card.term.toLowerCase(), emoji: card.cardEmoji }] : []);
  const pictures = useActivityPictures(instanceId || 'flashcard-deck', choices.flatMap(pictureWord), deck.flatMap(pictureWord));
  const resolvedInstanceId = data.instanceId || instanceId || `flashcard-deck-${Date.now()}`;

  const { submitResult, hasSubmitted } = usePrimitiveEvaluation<FlashcardDeckMetrics>({
    primitiveType: 'flashcard-deck',
    instanceId: resolvedInstanceId,
    skillId: data.skillId,
    subskillId: data.subskillId,
    objectiveId: data.objectiveId,
    exhibitId: data.exhibitId,
    onSubmit: data.onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  // --- AI Tutoring Integration ---
  const aiPrimitiveData = {
    title: data.title || 'Flashcards',
    term: currentCard?.term || '',
    definition: answered ? (currentCard?.definition || '') : '',
    category: currentCard?.category || '',
    cardIndex: pos + 1,
    totalCards: queue.length,
    isFlipped,
    answered,
    answeredRight: answered ? chosenId === currentCard?.id : null,
  };

  const { sendText } = useLuminaAI({
    primitiveType: 'flashcard-deck',
    instanceId: resolvedInstanceId,
    primitiveData: aiPrimitiveData,
  });

  const cardReadAloudMsg = currentCard
    ? `[FLASHCARD_READ_ALOUD] Read this card aloud to the child, word for word, warmly and simply. `
      + `The word is "${currentCard.term}". It means: "${currentCard.definition}".`
    : '';
  const askMsg = currentCard
    ? `[FLASHCARD_ASK] A pre-reader is choosing a picture. Read this clue aloud, word for word, then ask "Which one?": `
      + `"${maskTerm(currentCard.definition, currentCard.term)}". Do not say the word or name any picture.`
    : '';

  // PRE: the tutor reads the clue (the word itself taken out) when a card is asked.
  useEffect(() => {
    if (!preReader || phase !== 'playing' || !currentCard || answered || choices.length === 0) return;
    sendText(askMsg, { silent: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos, phase, preReader, queue]);

  // PRE: the whole card is read aloud once it has turned over.
  useEffect(() => {
    if (!preReader || !isFlipped || !currentCard) return;
    sendText(cardReadAloudMsg, { silent: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFlipped, pos]);

  useEffect(() => () => { if (advanceTimer.current) clearTimeout(advanceTimer.current); }, []);

  const finish = useCallback((all: CardAnswer[]) => {
    setPhase('summary');
    if (preReader) {
      sendText(
        `[DECK_COMPLETE] The pre-reader finished all ${deck.length} picture cards. `
        + `Celebrate their effort in 1-2 warm sentences.`,
        { silent: true },
      );
    }
    if (hasSubmitted || deck.length === 0) return;
    const first = new Map<string, CardAnswer>();
    const returned = new Map<string, CardAnswer>();
    for (const a of all) (a.attempt === 1 ? first : returned).set(a.cardId, a);
    const firsts = Array.from(first.values());
    const firstTryCorrect = firsts.filter(a => a.correct).length;
    const missed = firsts.length - firstTryCorrect;
    const rightOnReturn = Array.from(returned.values()).filter(a => a.correct).length;
    const score = Math.round((firstTryCorrect / deck.length) * 100);
    submitResult(score >= 80, score, {
      type: 'flashcard-deck',
      totalCards: deck.length,
      firstTryCorrect,
      missedCards: missed,
      rightOnReturn,
      answers: all,
    }, { answers: all });
  }, [deck.length, hasSubmitted, preReader, sendText, submitResult]);

  const goNext = useCallback(() => {
    if (advanceTimer.current) { clearTimeout(advanceTimer.current); advanceTimer.current = null; }
    if (pos + 1 >= queue.length) {
      finish(answers);
      return;
    }
    setChosenId(null);
    setPos(pos + 1);
  }, [answers, finish, pos, queue.length]);

  const choose = (card: FlashcardItem) => {
    if (!currentCard || answered) return;
    const correct = card.id === currentCard.id;
    const attempt = attemptOf(currentCard.id);
    const answer: CardAnswer = { cardId: currentCard.id, term: currentCard.term, chosenId: card.id, correct, attempt };
    setChosenId(card.id);
    setAnswers(prev => [...prev, answer]);
    if (correct) {
      SoundManager.playCorrect();
      advanceTimer.current = setTimeout(() => goNextRef.current(), preReader ? RIGHT_PAUSE_PRE_MS : RIGHT_PAUSE_MS);
    } else {
      SoundManager.playIncorrect();
      if (attempt === 1) setQueue(q => [...q, currentCard.id]);
    }
  };

  // The timer reads the latest goNext, which closes over the answers just added.
  const goNextRef = useRef(goNext);
  useEffect(() => { goNextRef.current = goNext; }, [goNext]);

  const restart = (shuffle: boolean) => {
    if (advanceTimer.current) { clearTimeout(advanceTimer.current); advanceTimer.current = null; }
    const next = [...deck];
    if (shuffle) {
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
    }
    setDeck(next);
    setQueue(next.map(c => c.id));
    setPos(0);
    setChosenId(null);
    setAnswers([]);
    setPhase('playing');
  };

  // Keyboard: 1-3 choose, Enter or the right arrow moves on after a miss.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== 'playing') return;
      const n = Number(e.key);
      if (!answered && n >= 1 && n <= choices.length) choose(choices[n - 1]);
      else if (answered && (e.key === 'Enter' || e.key === 'ArrowRight')) goNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Ready Screen (reader grades only — pre-readers auto-start)
  if (phase === 'ready') {
    return (
      <div className={`w-full max-w-2xl mx-auto px-6 py-12 ${className || ''}`}>
        <div className="flex flex-col items-center text-center">
          <div className="mb-6 p-4 bg-indigo-500/10 rounded-full text-indigo-400 border border-indigo-500/30">
            <BookOpen size={48} />
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            {data.title || 'Flashcard Deck'}
          </h2>
          {data.description && (
            <p className="text-slate-400 text-lg mb-8 max-w-md">{data.description}</p>
          )}
          <p className="mb-8 text-slate-300 text-sm">
            <span className="font-bold text-2xl text-white">{deck.length}</span> cards. Pick the meaning before the card turns over.
          </p>
          <div className="flex gap-4">
            <LuminaButton onClick={() => restart(false)} tone="primary" className="px-8 py-4 h-auto rounded-xl font-bold text-lg">
              Start
            </LuminaButton>
            <LuminaButton onClick={() => restart(true)} tone="ghost" className="px-8 py-4 h-auto rounded-xl font-bold text-lg flex items-center gap-2">
              <Shuffle size={20} />
              Shuffle
            </LuminaButton>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'playing' && currentCard) {
    const cardEmoji = currentCard.cardEmoji || '⭐';
    const stateOf = (c: FlashcardItem) => (!answered ? 'idle'
      : c.id === currentCard.id ? 'correct'
      : c.id === chosenId ? 'incorrect' : 'dimmed');
    const missed = answered && chosenId !== currentCard.id;

    return (
      <div className={`w-full max-w-2xl mx-auto px-6 py-8 ${className || ''}`}>
        <div className="flex flex-col items-center gap-6">
          {/* The card: the question on the front, the real meaning on the back. It turns only when answered. */}
          <div className="relative w-full max-w-md h-72" style={{ perspective: '1000px' }} data-testid="flashcard">
            <div
              className="relative w-full h-full duration-500 transition-all"
              style={{ transformStyle: 'preserve-3d', transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
            >
              <div
                className="absolute w-full h-full rounded-2xl p-8 flex flex-col items-center justify-center bg-white/10 backdrop-blur-xl border border-white/20 shadow-[0_8px_32px_0_rgba(0,0,0,0.36)] text-white"
                style={{ backfaceVisibility: 'hidden' }}
                aria-hidden={isFlipped}
              >
                {preReader ? (
                  <LuminaReadAloud
                    iconOnly
                    size="lg"
                    accent="cyan"
                    className="scale-150"
                    aria-label="Hear it again"
                    onClick={() => { SoundManager.tap(); sendText(askMsg, { silent: true }); }}
                  />
                ) : (
                  <>
                    {currentCard.category && (
                      <span className="absolute top-4 right-4 text-xs font-bold tracking-wider text-indigo-200/70 uppercase border border-indigo-200/20 px-2 py-1 rounded-full">
                        {currentCard.category}
                      </span>
                    )}
                    <h2 className="text-3xl font-bold text-center leading-tight select-none drop-shadow-md">{currentCard.term}</h2>
                    <p className="absolute bottom-6 text-indigo-200/70 text-sm font-medium">What does it mean?</p>
                  </>
                )}
              </div>

              <div
                className="absolute w-full h-full rounded-2xl p-8 flex flex-col items-center justify-center gap-4 bg-indigo-950 border border-indigo-400/30 shadow-[0_8px_32px_0_rgba(0,0,0,0.36)] text-white text-center"
                style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                aria-hidden={!isFlipped}
              >
                {preReader ? (
                  <>
                    <div className="flex items-center gap-3">
                      <LuminaPicture set={pictures} word={currentCard.term.toLowerCase()} emoji={cardEmoji} emojiSize="text-5xl" className="h-24 w-32" moves={isFlipped && 'by-itself'} />
                      <span className="text-2xl font-bold">{currentCard.term}</span>
                    </div>
                    <p className="text-xl font-medium leading-snug select-none">{currentCard.definition}</p>
                  </>
                ) : (
                  <>
                    <span className="text-xl font-bold text-indigo-200">{currentCard.term}</span>
                    <p className="text-2xl font-medium leading-snug select-none drop-shadow-sm">{currentCard.definition}</p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* The choices: always tappable until one is chosen, even while the tutor talks. */}
          {choices.length > 0 && (
            <div className={preReader ? 'grid grid-cols-3 gap-4 w-full max-w-lg' : 'flex flex-col gap-3 w-full max-w-md'} role="group" aria-label="Choices">
              {choices.map((c, i) => (
                <LuminaAnswerChoice
                  key={c.id}
                  data-choice={c.id}
                  state={stateOf(c)}
                  disabled={answered}
                  onClick={() => choose(c)}
                  aria-label={preReader ? `Picture ${i + 1}` : c.definition}
                  className={preReader ? 'p-3 flex items-center justify-center min-h-32' : 'p-4 text-base text-slate-100'}
                >
                  {preReader
                    ? <LuminaPicture set={pictures} word={c.term.toLowerCase()} emoji={c.cardEmoji || '⭐'} emojiSize="text-6xl" className="h-24 w-24" />
                    : c.definition}
                </LuminaAnswerChoice>
              ))}
            </div>
          )}

          {(missed || choices.length === 0) && (
            <LuminaButton
              onClick={goNext}
              tone="primary"
              aria-label="Next card"
              className="h-16 px-8 rounded-full text-lg font-bold flex items-center gap-2"
            >
              {!preReader && 'Next'}
              <ArrowRight size={28} />
            </LuminaButton>
          )}

          {!preReader && (
            <span className="text-[10px] uppercase tracking-widest text-slate-500 font-medium">
              {pos + 1} / {queue.length}
            </span>
          )}
        </div>
      </div>
    );
  }

  if (phase === 'summary') {
    if (preReader) {
      return (
        <div className={`w-full max-w-lg mx-auto px-6 py-12 ${className || ''}`}>
          <div className="flex flex-col items-center text-center gap-8">
            <div className="text-7xl" role="status" aria-label="All done">🎉</div>
            <button
              onClick={() => restart(true)}
              aria-label="Play again"
              className="w-20 h-20 rounded-full bg-indigo-500/15 border-2 border-indigo-400 text-indigo-300 flex items-center justify-center hover:bg-indigo-500/30 active:scale-95 transition-all"
            >
              <Shuffle size={36} />
            </button>
          </div>
        </div>
      );
    }

    const firstTry = answers.filter(a => a.attempt === 1 && a.correct).length;
    const missedTerms = Array.from(new Set(answers.filter(a => a.attempt === 1 && !a.correct).map(a => a.term)));

    return (
      <div className={`w-full max-w-lg mx-auto px-6 py-12 ${className || ''}`}>
        <div className="flex flex-col items-center text-center">
          <h2 className="text-3xl font-bold text-white mb-8">Deck done</h2>
          <LuminaPanel className="p-6 rounded-2xl flex flex-col items-center w-full mb-6">
            <span className="text-3xl font-bold text-white">{firstTry} / {deck.length}</span>
            <span className="text-slate-400 text-sm">right the first time</span>
          </LuminaPanel>
          {missedTerms.length > 0 && (
            <p className="text-slate-300 mb-8">Practise again: {missedTerms.join(', ')}</p>
          )}
          <LuminaButton
            onClick={() => restart(true)}
            tone="primary"
            className="w-full py-4 h-auto rounded-xl font-bold text-lg flex items-center justify-center gap-2"
          >
            <Shuffle size={20} />
            Shuffle and go again
          </LuminaButton>
        </div>
      </div>
    );
  }

  return null;
};

export default FlashcardDeck;
