import React, { useState, useCallback, useEffect } from 'react';
import { FlashcardDeckData, FlashcardItem } from '../types';
import { Check, X, BookOpen, Shuffle, AlertCircle } from 'lucide-react';
import { SoundManager } from '../utils/SoundManager';
import { useActivityPictures, type PictureWord } from '../utils/pictures';
import { useLuminaAI } from '../hooks/useLuminaAI';
import { isPreReaderGrade } from '../utils/kindergartenMode';
import { LuminaButton, LuminaPanel, LuminaPicture, LuminaReadAloud } from '../ui';

interface FlashcardDeckProps {
  data: FlashcardDeckData;
  className?: string;
  instanceId?: string;
}

type GamePhase = 'ready' | 'playing' | 'summary';

interface GameStats {
  correct: number;
  incorrect: number;
  remaining: number;
  streak: number;
}

const FlashcardDeck: React.FC<FlashcardDeckProps> = ({ data, className, instanceId }) => {
  // Pre-reader (kindergarten / PRE band): the card FACE is a big emoji (the child
  // cannot read the term), the tutor voices the term on show + reads the card on flip,
  // adult chrome (category badge, "Click to Reveal", the N/M counter, progress dots,
  // button sublabels, the stat ledger) is hidden, and the deck auto-starts (no text
  // ready screen). Driven by the generator-stamped gradeLevel.
  const preReader = isPreReaderGrade(data.gradeLevel);

  const [phase, setPhase] = useState<GamePhase>(preReader ? 'playing' : 'ready');
  const [deck, setDeck] = useState<FlashcardItem[]>(data.cards);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [direction, setDirection] = useState<'left' | 'right' | null>(null);
  const [stats, setStats] = useState<GameStats>(
    preReader
      ? { correct: 0, incorrect: 0, remaining: data.cards.length, streak: 0 }
      : { correct: 0, incorrect: 0, remaining: 0, streak: 0 }
  );
  const [results, setResults] = useState<(boolean | null)[]>(
    preReader ? new Array(data.cards.length).fill(null) : []
  );

  const currentCard = deck[currentCardIndex];
  const pictureWord = (card: typeof currentCard | undefined): PictureWord[] => (preReader && card?.cardEmoji ? [{ word: card.term.toLowerCase(), emoji: card.cardEmoji }] : []);
  const pictures = useActivityPictures(instanceId || 'flashcard-deck', pictureWord(currentCard), deck.flatMap(pictureWord));
  const resolvedInstanceId = instanceId || `flashcard-deck-${Date.now()}`;

  // --- AI Tutoring Integration (new: the deck had no tutor block before item 9d) ---
  const aiPrimitiveData = {
    title: data.title || 'Flashcards',
    term: currentCard?.term || '',
    definition: currentCard?.definition || '',
    category: currentCard?.category || '',
    cardIndex: currentCardIndex + 1,
    totalCards: deck.length,
    isFlipped,
  };

  const { sendText } = useLuminaAI({
    primitiveType: 'flashcard-deck',
    instanceId: resolvedInstanceId,
    primitiveData: aiPrimitiveData,
  });

  // The read-aloud script for the flipped card (term → meaning). The durable carrier
  // is the catalog PRE-READER READ-ALOUD directive, which overrides the one-sentence cap.
  const cardReadAloudMsg = currentCard
    ? `[FLASHCARD_READ_ALOUD] Read this card aloud to the child, word for word, warmly and simply. `
      + `The word is "${currentCard.term}". It means: "${currentCard.definition}".`
    : '';

  // PRE: voice the term when a new card is shown (front = a picture the child can't read).
  useEffect(() => {
    if (!preReader || phase !== 'playing' || !currentCard) return;
    sendText(
      `[FLASHCARD_SHOWN] A pre-reader is looking at a picture card. Warmly say the word and invite `
      + `them to tap the card to learn about it. The word is "${currentCard.term}".`,
      { silent: true },
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentCardIndex, phase, preReader]);

  // PRE: read the whole card aloud when it is flipped to the meaning side.
  useEffect(() => {
    if (!preReader || !isFlipped || !currentCard) return;
    sendText(cardReadAloudMsg, { silent: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFlipped]);

  const handleStart = () => {
    setCurrentCardIndex(0);
    setResults(new Array(deck.length).fill(null));
    setStats({ correct: 0, incorrect: 0, remaining: deck.length, streak: 0 });
    setIsFlipped(false);
    setPhase('playing');
  };

  const handleShuffle = () => {
    const shuffled = [...deck];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setDeck(shuffled);
    setCurrentCardIndex(0);
    setResults(new Array(shuffled.length).fill(null));
    setStats({ correct: 0, incorrect: 0, remaining: shuffled.length, streak: 0 });
    setIsFlipped(false);
    setPhase('playing');
  };

  const handleFlip = () => {
    if (phase === 'playing') {
      SoundManager.tap();
      setIsFlipped(!isFlipped);
    }
  };

  const handleNextCard = useCallback((known: boolean) => {
    if (phase !== 'playing') return;

    setDirection(known ? 'right' : 'left');
    if (known) {
      SoundManager.playCorrect();
    } else {
      SoundManager.playIncorrect();
    }

    setTimeout(() => {
      setStats(prev => ({
        correct: known ? prev.correct + 1 : prev.correct,
        incorrect: !known ? prev.incorrect + 1 : prev.incorrect,
        remaining: prev.remaining - 1,
        streak: known ? prev.streak + 1 : 0
      }));

      setResults(prev => {
        const newResults = [...prev];
        newResults[currentCardIndex] = known;
        return newResults;
      });

      setDirection(null);
      setIsFlipped(false);

      const nextIndex = currentCardIndex + 1;
      if (nextIndex < deck.length) {
        setCurrentCardIndex(nextIndex);
      } else {
        if (preReader) {
          sendText(
            `[DECK_COMPLETE] The pre-reader finished all ${deck.length} picture cards. `
            + `Celebrate their effort in 1-2 warm sentences.`,
            { silent: true },
          );
        }
        setPhase('summary');
      }
    }, 300);
  }, [currentCardIndex, deck.length, phase, preReader, sendText]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'playing') return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (!direction) {
          SoundManager.tap();
          setIsFlipped(prev => !prev);
        }
      } else if (isFlipped && !direction) {
        if (e.key === 'ArrowLeft') {
          handleNextCard(false);
        } else if (e.key === 'ArrowRight') {
          handleNextCard(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, direction, isFlipped, handleNextCard]);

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
            <p className="text-slate-400 text-lg mb-8 max-w-md">
              {data.description}
            </p>
          )}

          <div className="mb-8 text-slate-300">
            <p className="text-sm mb-2">
              <span className="font-bold text-2xl text-white">{deck.length}</span> cards ready to study
            </p>
          </div>

          <div className="flex gap-4">
            <LuminaButton
              onClick={handleStart}
              tone="primary"
              className="px-8 py-4 h-auto rounded-xl font-bold text-lg"
            >
              Start Studying
            </LuminaButton>
            <LuminaButton
              onClick={handleShuffle}
              tone="ghost"
              className="px-8 py-4 h-auto rounded-xl font-bold text-lg flex items-center gap-2"
            >
              <Shuffle size={20} />
              Shuffle
            </LuminaButton>
          </div>

          <p className="mt-8 text-slate-500 text-sm">
            Use <kbd className="px-2 py-1 bg-slate-800 rounded border border-slate-600">Space</kbd> to flip,{' '}
            <kbd className="px-2 py-1 bg-slate-800 rounded border border-slate-600">←</kbd> if you don't know,{' '}
            <kbd className="px-2 py-1 bg-slate-800 rounded border border-slate-600">→</kbd> if you know
          </p>
        </div>
      </div>
    );
  }

  // Playing Phase
  if (phase === 'playing' && currentCard) {
    let animationClass = 'animate-slide-in';
    if (direction === 'left') animationClass = 'animate-slide-out-left';
    if (direction === 'right') animationClass = 'animate-slide-out-right';

    const cardEmoji = currentCard.cardEmoji || '⭐';

    return (
      <div className={`w-full max-w-2xl mx-auto px-6 py-8 ${className || ''}`}>
        <div className="flex flex-col items-center gap-6">
          {/* Flashcard */}
          <div
            className={`relative w-full max-w-md h-80 cursor-pointer perspective-1000 group ${animationClass}`}
            onClick={handleFlip}
            style={{ perspective: '1000px' }}
          >
            <div
              className={`relative w-full h-full duration-500 transition-all`}
              style={{
                transformStyle: 'preserve-3d',
                transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)'
              }}
            >
              {/* Front */}
              <div
                className="absolute w-full h-full rounded-2xl p-8 flex flex-col items-center justify-center bg-white/10 backdrop-blur-xl border border-white/20 shadow-[0_8px_32px_0_rgba(0,0,0,0.36)] text-white group-hover:border-white/30 group-hover:shadow-[0_8px_32px_0_rgba(99,102,241,0.2)] transition-all"
                style={{ backfaceVisibility: 'hidden' }}
              >
                {/* Category badge (adult chrome — hidden for pre-readers) */}
                {!preReader && (
                  <span className="absolute top-4 right-4 text-xs font-bold tracking-wider text-indigo-200/70 uppercase border border-indigo-200/20 px-2 py-1 rounded-full">
                    {currentCard.category}
                  </span>
                )}

                {preReader ? (
                  <div className="flex flex-col items-center justify-center gap-4 text-center">
                    <LuminaPicture set={pictures} word={currentCard.term.toLowerCase()} emoji={cardEmoji} emojiSize="text-[6rem] leading-none" className="h-40 w-60" moves={!isFlipped && 'by-itself'} />
                    <h2 className="text-3xl font-bold select-none">{currentCard.term}</h2>
                    <span className="text-2xl animate-bounce" aria-hidden title="Tap the card">👆</span>
                  </div>
                ) : (
                  <>
                    <h2 className="text-3xl font-bold text-center leading-tight select-none drop-shadow-md">
                      {currentCard.term}
                    </h2>
                    <p className="absolute bottom-6 text-indigo-200/60 text-sm font-medium animate-pulse">
                      Click to Reveal
                    </p>
                  </>
                )}
              </div>

              {/* Back */}
              <div
                className="absolute w-full h-full rounded-2xl p-8 flex flex-col items-center justify-center bg-indigo-950 border border-indigo-400/30 shadow-[0_8px_32px_0_rgba(0,0,0,0.36)] text-white"
                style={{
                  backfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)'
                }}
              >
                {preReader ? (
                  <div className="flex flex-col items-center justify-center gap-4 text-center">
                    <div className="flex items-center gap-3">
                      <LuminaPicture set={pictures} word={currentCard.term.toLowerCase()} emoji={cardEmoji} emojiSize="text-4xl" className="h-20 w-28" />
                      <span className="text-2xl font-bold">{currentCard.term}</span>
                      <LuminaReadAloud
                        iconOnly
                        size="md"
                        accent="cyan"
                        aria-label="Hear this card again"
                        onClick={(e?: React.MouseEvent) => {
                          e?.stopPropagation();
                          SoundManager.tap();
                          sendText(cardReadAloudMsg, { silent: true });
                        }}
                      />
                    </div>
                    <p className="text-2xl font-medium leading-snug select-none">
                      {currentCard.definition}
                    </p>
                  </div>
                ) : (
                  <>
                    <h3 className="text-xl text-indigo-300 font-semibold mb-3 uppercase tracking-wide text-xs">
                      Answer
                    </h3>
                    <p className="text-2xl font-medium text-center leading-snug select-none drop-shadow-sm">
                      {currentCard.definition}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Controls */}
          {!isFlipped ? (
            <div className="h-24 flex items-center justify-center text-slate-400 text-sm">
              {!preReader && 'Flip the card to reveal options'}
            </div>
          ) : (
            <div className="flex gap-6 h-24 items-center justify-center animate-slide-in">
              <button
                onClick={() => handleNextCard(false)}
                disabled={direction !== null}
                className="flex flex-col items-center gap-2 group focus:outline-none"
                aria-label="I don't know this yet"
              >
                <div className="w-16 h-16 rounded-full bg-red-500/10 border-2 border-red-500 text-red-500 flex items-center justify-center transition-all duration-200 group-hover:bg-red-500 group-hover:text-white group-active:scale-95">
                  <X size={32} />
                </div>
                {/* Text sublabels — adult chrome, hidden for pre-readers */}
                {!preReader && <span className="text-xs font-semibold text-red-400 uppercase tracking-wider group-hover:text-red-300">Study Again</span>}
                {!preReader && <span className="text-[10px] text-slate-500 hidden md:block">Left Arrow</span>}
              </button>

              <div className="w-px h-12 bg-slate-700/50"></div>

              <button
                onClick={() => handleNextCard(true)}
                disabled={direction !== null}
                className="flex flex-col items-center gap-2 group focus:outline-none"
                aria-label="I know this"
              >
                <div className="w-16 h-16 rounded-full bg-emerald-500/10 border-2 border-emerald-500 text-emerald-500 flex items-center justify-center transition-all duration-200 group-hover:bg-emerald-500 group-hover:text-white group-active:scale-95">
                  <Check size={32} />
                </div>
                {!preReader && <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider group-hover:text-emerald-300">Got It</span>}
                {!preReader && <span className="text-[10px] text-slate-500 hidden md:block">Right Arrow</span>}
              </button>
            </div>
          )}

          {/* Progress (adult chrome — hidden for pre-readers) */}
          {!preReader && (
            <div className="flex flex-col items-center gap-2 mt-4">
              <div className="flex items-center gap-1.5 p-2 rounded-full bg-slate-900/40 backdrop-blur-md border border-white/5">
                {Array.from({ length: deck.length }).map((_, i) => {
                  const isPast = i < currentCardIndex;
                  const isCurrent = i === currentCardIndex;
                  const result = results[i];

                  let statusClasses = 'w-2 bg-slate-700/50';

                  if (isCurrent) {
                    statusClasses = 'w-8 bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]';
                  } else if (isPast) {
                    if (result === true) {
                      statusClasses = 'w-2 bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.4)]';
                    } else if (result === false) {
                      statusClasses = 'w-2 bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.4)]';
                    } else {
                      statusClasses = 'w-2 bg-slate-500';
                    }
                  }

                  return (
                    <div
                      key={i}
                      className={`h-2 rounded-full transition-all duration-500 ease-out ${statusClasses}`}
                    />
                  );
                })}
              </div>
              <span className="text-[10px] uppercase tracking-widest text-slate-500 font-medium">
                {currentCardIndex + 1} / {deck.length}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Summary Screen
  if (phase === 'summary') {
    if (preReader) {
      // Wordless celebration + a big replay button (no percentage/accuracy ledger).
      return (
        <div className={`w-full max-w-lg mx-auto px-6 py-12 ${className || ''}`}>
          <div className="flex flex-col items-center text-center gap-8">
            <div className="text-7xl" role="status" aria-label="All done">🎉</div>
            <button
              onClick={handleShuffle}
              aria-label="Play again"
              className="w-20 h-20 rounded-full bg-indigo-500/15 border-2 border-indigo-400 text-indigo-300 flex items-center justify-center hover:bg-indigo-500/30 active:scale-95 transition-all"
            >
              <Shuffle size={36} />
            </button>
          </div>
        </div>
      );
    }

    const total = stats.correct + stats.incorrect;
    const percentage = total > 0 ? Math.round((stats.correct / total) * 100) : 0;

    return (
      <div className={`w-full max-w-lg mx-auto px-6 py-12 ${className || ''}`}>
        <div className="flex flex-col items-center text-center">
          <h2 className="text-3xl font-bold text-white mb-8">Session Complete!</h2>

          <div className="grid grid-cols-2 gap-4 w-full mb-8">
            <LuminaPanel className="p-6 rounded-2xl flex flex-col items-center">
              <AlertCircle className="text-yellow-400 mb-2" size={32} />
              <span className="text-3xl font-bold text-white">{percentage}%</span>
              <span className="text-slate-400 text-sm">Accuracy</span>
            </LuminaPanel>
            <LuminaPanel className="p-6 rounded-2xl flex flex-col items-center">
              <Check className="text-emerald-400 mb-2" size={32} />
              <span className="text-3xl font-bold text-white">{stats.correct}/{total}</span>
              <span className="text-slate-400 text-sm">Correct Cards</span>
            </LuminaPanel>
          </div>

          <div className="flex flex-col gap-3 w-full">
            <LuminaButton
              onClick={handleShuffle}
              tone="primary"
              className="w-full py-4 h-auto rounded-xl font-bold text-lg flex items-center justify-center gap-2"
            >
              <Shuffle size={20} />
              Shuffle & Review Again
            </LuminaButton>
            <LuminaButton
              onClick={() => setPhase('ready')}
              tone="subtle"
              className="w-full py-4 h-auto rounded-xl font-bold text-lg"
            >
              Back to Start
            </LuminaButton>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default FlashcardDeck;
