import React, { useState, useEffect, useRef, MouseEvent } from 'react';
import { ConceptCardData } from '../types';
import { drawPicture } from '../service/lessonApi';
import { SoundManager } from '../utils/SoundManager';
import { isPreReaderGrade } from '../utils/kindergartenMode';
import { LuminaPanel, LuminaBadge, LuminaCallout, LuminaReadAloud, LuminaDrawn, LuminaPartInPlace } from '../ui';
import { partOfName } from '../things/partPictures';
import { drawnSet } from '../things/things';

interface ConceptCardProps {
  data: ConceptCardData;
  /** Optional so the props type stays assignable to the registry's platform
   *  prop contract (`{ data, index? }`); the grid renderer always passes it. */
  index?: number;
  totalCards?: number;
  /** The grid's tutor line (`ConceptCardGrid` owns the one `useLuminaAI` of the block). Absent: the card is silent. */
  sendText?: (message: string, options?: { silent?: boolean }) => void;
  /** Told each time the card turns over or back, so the grid knows which cards the child has opened. */
  onFlip?: (flipped: boolean) => void;
  /** The workspace target on the part a tap turns over (`data-pip-object`), so a pointer and the harness touch the same thing. */
  pipObject?: string;
}

/** One card of the concept card grid. The grid (`ConceptCardGrid.tsx`) owns the tutor, the round and the record. */
export const ConceptCard: React.FC<ConceptCardProps> = ({ data, index = 0, totalCards, sendText: send, onFlip, pipObject }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);

  const cardRef = useRef<HTMLDivElement>(null);

  // AI trigger guards (prevent double-firing)
  const hasTriggeredFlipRef = useRef(false);
  const hasTriggeredReturnRef = useRef(false);

  // Pre-reader (kindergarten / PRE band): the card FACE is a big emoji (the child
  // cannot read the title), the tutor reads the back aloud on flip, and adult chrome
  // ("Exhibit 0N", "Flip to Analyze", section-header labels, the el.type badge,
  // "Return to Artifact") is hidden. Driven by the generator-stamped gradeLevel.
  const preReader = isPreReaderGrade(data.gradeLevel);
  const cardEmoji = data.cardEmoji || '⭐';
  // A part of something we have drawn: the piece itself on the front, and where it belongs on the back.
  const part = partOfName(cardEmoji);

  const sendText = (message: string, options?: { silent?: boolean }) => send?.(message, options);

  // The read-aloud script for this card (name → definition → curiosity note).
  // Answer-free (a concept card has no answer); the durable carrier is the catalog
  // PRE-READER READ-ALOUD directive, which overrides the lesson one-sentence cap.
  const cardReadAloudMsg =
    `[CARD_READ_ALOUD] Read this picture card aloud to the child, word for word, warmly and simply. `
    + `Name: "${data.title}". Definition: "${data.definition}". `
    + `Something fun: "${data.curiosityNote}".`;

  // AI trigger: Card flipped to back (student starts exploring)
  useEffect(() => {
    if (isFlipped && !hasTriggeredFlipRef.current) {
      hasTriggeredFlipRef.current = true;
      hasTriggeredReturnRef.current = false; // Reset return guard for next flip
      if (preReader) {
        // Silent background trigger — must not claim mic focus, but the tutor still
        // SPEAKS the read-aloud in response to the catalog PRE-READER directive.
        sendText(cardReadAloudMsg, { silent: true });
      } else {
        const elementsList = data.conceptElements?.map(el => el.label).join(', ') || 'the key details';
        sendText(
          `[CARD_FLIPPED] The student flipped concept card ${index + 1} of ${totalCards || '?'}: "${data.title}". ` +
          `Definition: "${data.definition}". Components: ${elementsList}. ` +
          `Briefly introduce this concept and highlight what to look for.`,
          { silent: true }
        );
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFlipped]);

  // AI trigger: Card flipped back to front (student finished reading) — reader mode
  // only (at PRE closing the card is silent; the tutor already read it on open).
  useEffect(() => {
    if (!preReader && !isFlipped && hasTriggeredFlipRef.current && !hasTriggeredReturnRef.current) {
      hasTriggeredReturnRef.current = true;
      hasTriggeredFlipRef.current = false; // Reset flip guard for next flip
      sendText(
        `[CARD_RETURNED] The student flipped card "${data.title}" back to the front. ` +
        `They've finished reading this concept. Briefly ask what they found interesting ` +
        `and encourage them to explore another card if there are more.`,
        { silent: true }
      );
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFlipped]);

  // Image Generation Logic — skipped for pre-readers (the face is the emoji).
  useEffect(() => {
    if (preReader || part) return;
    let mounted = true;
    const fetchImage = async () => {
      if (imageUrl || imageLoading) return;
      setImageLoading(true);
      const url = await drawPicture({ show: data.visualPrompt, aspectRatio: '1:1' });
      if (mounted && url) {
        setImageUrl(url);
      }
      if (mounted) setImageLoading(false);
    };

    if (index === 0) {
      fetchImage();
    } else if (isFlipped) {
      fetchImage();
    }
    return () => { mounted = false; };
  }, [data.visualPrompt, index, isFlipped, preReader]);

  // Tilt Effect Logic
  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current || isFlipped) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateXValue = ((y - centerY) / centerY) * -10; // Max 10deg
    const rotateYValue = ((x - centerX) / centerX) * 10; // Max 10deg

    setRotateX(rotateXValue);
    setRotateY(rotateYValue);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
  };

  return (
    <div
      className="relative w-full max-w-sm h-[550px] perspective-1000 cursor-pointer group"
      data-pip-object={pipObject}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={() => {
        const next = !isFlipped;
        SoundManager.toggle(next); // flip = toggle: rising to back, falling to front
        setIsFlipped(next);
        onFlip?.(next);
      }}
    >
      <div
        ref={cardRef}
        className={`relative w-full h-full transition-all duration-700 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`}
        style={{
          transform: isFlipped
            ? 'rotateY(180deg)'
            : `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`
        }}
      >

        {/* FRONT OF CARD */}
        <div className="absolute inset-0 w-full h-full backface-hidden">
          <div className="h-full glass-panel rounded-3xl border border-white/10 p-8 flex flex-col justify-between overflow-hidden relative group-hover:border-white/30 transition-colors shadow-2xl">
            {/* Ambient Background Glow */}
            <div
              className="absolute top-0 right-0 w-64 h-64 rounded-full blur-[80px] opacity-20 transition-opacity duration-500"
              style={{ backgroundColor: data.themeColor }}
            />

            {/* Exhibit badge (adult chrome — hidden for pre-readers) */}
            {!preReader && (
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-6">
                  <span className="text-xs font-mono text-slate-400 uppercase tracking-widest border border-white/10 px-2 py-1 rounded">Exhibit 0{index + 1}</span>
                  <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: data.themeColor }} />
                </div>
              </div>
            )}

            {preReader ? (
              /* Pre-reader FACE: a big emoji + the title (voiced by the tutor). */
              <div className="relative z-10 flex-grow my-6 flex flex-col items-center justify-center gap-6 text-center">
                <span className="text-[7rem] leading-none" aria-hidden><LuminaDrawn set={drawnSet([cardEmoji])} emoji={cardEmoji} grow={part ? 1.5 : 1.2} moves={!isFlipped && 'by-itself'} /></span>
                <h3 className="text-3xl font-bold text-white">{data.title}</h3>
                <span className="text-3xl animate-bounce" aria-hidden title="Tap the card">👆</span>
              </div>
            ) : (
              /* Generative Image Frame */
              <div className="relative flex-grow my-6 rounded-xl overflow-hidden bg-black/40 border border-white/5 flex items-center justify-center group-hover:scale-[1.02] transition-transform duration-500 shadow-inner">
                {part ? (
                    <span className="text-[10rem] leading-none"><LuminaDrawn set={null} emoji={cardEmoji} /></span>
                ) : imageUrl ? (
                    <>
                        <img src={imageUrl} alt={data.title} className="w-full h-full object-cover opacity-90" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    </>
                ) : (
                    <div className="text-center p-4">
                       {imageLoading ? (
                           <div className="flex flex-col items-center gap-3">
                               <div className="relative w-12 h-12">
                                   <div className="absolute inset-0 border-2 border-slate-700 rounded-full"></div>
                                   <div className="absolute inset-0 border-t-2 border-white rounded-full animate-spin"></div>
                               </div>
                               <span className="text-xs text-slate-500 font-mono animate-pulse">Synthesizing Visual...</span>
                           </div>
                       ) : (
                           <div className="flex flex-col items-center text-white/20">
                               <svg className="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                               <span className="text-xs uppercase tracking-widest">Generative Asset</span>
                           </div>
                       )}
                    </div>
                )}
              </div>
            )}

            {/* Context + "Flip to Analyze" (adult chrome — hidden for pre-readers) */}
            {!preReader && (
              <div className="relative z-10 flex justify-between items-end">
                <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500 uppercase tracking-widest">Context</span>
                    <span className="text-sm text-slate-300 font-mono">{data.timelineContext}</span>
                </div>
                <p className="text-xs text-slate-400 font-medium bg-white/5 py-2 px-4 rounded-full border border-white/5 hover:bg-white/10 transition-colors">
                  Flip to Analyze →
                </p>
              </div>
            )}
          </div>
        </div>

        {/* BACK OF CARD */}
        <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180">
          <div className="h-full bg-slate-900/95 backdrop-blur-xl rounded-3xl border border-white/20 p-8 flex flex-col relative overflow-hidden shadow-2xl">

            {/* Decorative Header Line */}
            <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: data.themeColor }} />

            {preReader ? (
              /* Pre-reader BACK: emoji + name + a 🔊 replay, then the definition and
                 curiosity note big (the tutor voices them; no section-label chrome). */
              <div className={`flex-grow flex flex-col ${part ? 'gap-4' : 'gap-5'} overflow-y-auto custom-scrollbar pr-2`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-4xl" aria-hidden><LuminaDrawn set={drawnSet([cardEmoji])} emoji={cardEmoji} grow={1.2} /></span>
                    <h3 className="text-2xl font-bold text-white">{data.title}</h3>
                  </div>
                  <LuminaReadAloud
                    iconOnly
                    size="md"
                    accent="cyan"
                    aria-label="Hear this card again"
                    className="flex-shrink-0"
                    onClick={(e?: React.MouseEvent) => {
                      e?.stopPropagation();
                      SoundManager.tap();
                      sendText(cardReadAloudMsg, { silent: true });
                    }}
                  />
                </div>
                {part && <LuminaPartInPlace {...part} className="mx-auto h-40 shrink-0" />}
                <p className="text-xl text-white leading-relaxed font-light">{data.definition}</p>
                {/* The picture takes the callout's room, so both sentences still fit on the card. */}
                {part ? <p className="text-lg leading-snug text-emerald-200">✨ {data.curiosityNote}</p> : (
                  <LuminaCallout accent="emerald" label="✨">
                    <span className="text-lg">{data.curiosityNote}</span>
                  </LuminaCallout>
                )}
              </div>
            ) : (
              <div className="space-y-6 overflow-y-auto custom-scrollbar pr-2">

                {part && <LuminaPartInPlace {...part} className="mx-auto block h-44" />}
                {/* Definition Block */}
                <div>
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                      <span className="w-1 h-4 bg-slate-700 rounded-full"></span>
                      Overview
                  </h3>
                  <p className="text-lg text-white leading-relaxed font-light">{data.definition}</p>
                </div>

                {/* Concept Elements Breakdown */}
                {data.conceptElements && data.conceptElements.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                      <span className="w-1 h-4 bg-slate-700 rounded-full"></span>
                      Component Breakdown
                    </h3>
                    <div className="space-y-3">
                      {data.conceptElements.map((el, i) => (
                        <LuminaPanel key={i} className="p-3">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-base font-bold text-white">{el.label}</span>
                            <LuminaBadge
                              accent={el.type === 'primary' ? 'blue' : el.type === 'highlight' ? 'purple' : undefined}
                              className="text-[10px] uppercase tracking-wider"
                            >
                              {el.type}
                            </LuminaBadge>
                          </div>
                          <p className="text-sm text-slate-300 leading-relaxed">{el.detail}</p>
                        </LuminaPanel>
                      ))}
                    </div>
                  </div>
                )}

                {/* Curiosity Note */}
                <LuminaCallout accent="emerald" label="Curiosity Note">
                  {data.curiosityNote}
                </LuminaCallout>
              </div>
            )}

            {!preReader && (
              <div className="mt-auto pt-4 text-center border-t border-white/5">
                <button className="text-xs text-slate-500 hover:text-white transition-colors flex items-center justify-center gap-2 w-full">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
                  Return to Artifact
                </button>
              </div>
            )}

          </div>
        </div>

      </div>
    </div>
  );
};
