'use client';

/**
 * CuratorCompanion — the K-5-native face of the Curator.
 *
 * Same brain as {@link CuratorConsole} (it reads the live primitive state via
 * LuminaAIContext and surfaces grounded, tappable next-steps from each
 * primitive's authored `studentPrompts`), but a *body* instead of a chat panel.
 *
 * For a 5-to-10-year-old a docked message box reads as "the thing grown-ups
 * type into". So here the helper is an embodied character — "Pip" (see
 * {@link PipCharacter}) — who lives IN the lesson, emotes, speaks in a large
 * read-aloud bubble, and offers a *small* number of huge emoji-forward choice
 * bubbles. Voice-first: the lesson mic stays open; typing/transcript hide behind
 * an "advanced" toggle for older grades and accessibility.
 *
 * ── Two placements ────────────────────────────────────────────────────────
 * PERCHED (default in a lesson): Pip sits on the top-right rim of whatever
 * primitive the student is working on, its shadow falling on the card, and hops
 * across when they move to the next one — see {@link usePerchAnchor}. Speech
 * appears beside it, in the empty band above the card, so the character and its
 * voice stay together. This is the cheap half of deixis: not "Pip points at the
 * bucket", but at least "Pip is HERE, at this thing, with you".
 *
 * DOCKED (fallback): the bottom-right stack, used whenever perching would be
 * worse than a corner — no active card, viewport too narrow, session asleep.
 *
 * The dock also holds the section tracker ("We are working on", part n of N,
 * a rail of the lesson's sections), the mic bar (mic switch, what Pip is doing
 * in words, a meter on the real mic level) and a settings sheet of switches —
 * see CuratorDockParts. In a window with no room beside the picture the dock is
 * a slim column (mic, settings), and the tracker moves into the settings sheet.
 *
 * The choice tray stays docked in BOTH placements. It is three big targets that
 * would otherwise cover the card the student is reading, and unlike speech it
 * is persistent — a menu, not an utterance.
 *
 * ── The three signals that drive the face ─────────────────────────────────
 *   isAudioPlaying → Pip's mouth. NOT isAIResponding: that flag falls when the
 *     model finishes generating, while the audio tail keeps playing for seconds
 *     afterward. Driving the mouth from it left Pip stone-faced mid-sentence.
 *   micLevel       → Pip's halo. The lesson mic is always open, so the only
 *     honest "I can hear you" signal is the character reacting to the child's
 *     actual voice. Debounced (see useHeardVoice) or it strobes between words.
 *   isAIResponding → the thinking pose, only until audio starts.
 *
 * Must be rendered inside <LuminaAIProvider> (lesson or primitive helper).
 *
 * SHARED SURFACE: opted-in primitives publish visible objects and a safe dock.
 * Pip's one body moves into that dock, looks at the actual objects and points
 * through PipSurfaceActor. The primitive's phases and student events own every
 * pose; speech and model output never select targets or execute animations.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useLuminaAIContext, useMicLevel } from '@/contexts/LuminaAIContext';
import { TUTOR_OFF_LINE } from '../utils/helpAvailability';
import { useHelpOff } from '../utils/useHelpOff';
import { getComponentById } from '../service/manifest/catalog';
import { getPrimitive } from '../config/primitiveRegistry';
import { interpolateTemplate } from '../utils/interpolateTemplate';
import { usePerchAnchor } from '../hooks/usePerchAnchor';
import { PipCharacter, type PipCharacterProps, type PipMood } from './PipCharacter';
import { usePipScene } from '../pip/PipSurfaceContext';
import { PipSurfaceActor } from '../pip/PipSurfaceActor';
import type { ComponentId, StudentPrompt, StudentPromptKind } from '../types';
import { Mic, MicOff, Send, RefreshCw, Loader2, SlidersHorizontal, X } from 'lucide-react';
import { DockSwitch, MicMeter, SectionTracker, useSlimDock } from './CuratorDockParts';
import { latestTutorLine } from './live-activity/ConversationTranscript';

/** Human-facing name for the active primitive (registry title → title-cased id). */
function friendlyPrimitiveName(type: string | null): string | null {
  if (!type) return null;
  const title = getPrimitive(type as ComponentId)?.sectionTitle;
  if (title) return title;
  return type
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

// ── Kind → kid-facing presentation ──────────────────────────────────────────
// Big single emoji reads pre-literate; the gradient encodes intent by color.
const KIND_EMOJI: Record<StudentPromptKind, string> = {
  hint: '💡',
  explain: '👀',
  check: '✅',
  advance: '⭐',
};
const KIND_GRADIENT: Record<StudentPromptKind, string> = {
  hint: 'from-amber-400/25 to-amber-500/10 border-amber-300/40 hover:border-amber-200/70',
  explain: 'from-sky-400/25 to-sky-500/10 border-sky-300/40 hover:border-sky-200/70',
  check: 'from-emerald-400/25 to-emerald-500/10 border-emerald-300/40 hover:border-emerald-200/70',
  advance: 'from-violet-400/25 to-violet-500/10 border-violet-300/40 hover:border-violet-200/70',
};

/** Mic RMS above which we call it "the student is talking" (noise floor is ~0.005). */
const VOICE_FLOOR = 0.015;
/** How long the listening pose survives a gap between words. */
const VOICE_TAIL_MS = 700;
/** How long a finished utterance stays readable in the perched bubble. */
const SPEECH_LINGER_MS = 6000;

interface ConsolePrompt {
  label: string;
  prompt?: string;
  kind: StudentPromptKind;
  hintLevel?: 1 | 2 | 3;
}

/** A button shows unless its `showWhen` gate fails against live primitive_data. */
function passesShowWhen(p: StudentPrompt, data: Record<string, unknown>): boolean {
  const sw = p.showWhen;
  if (!sw) return true;
  const v = data[sw.key];
  return sw.equals !== undefined ? v === sw.equals : Boolean(v);
}

/**
 * Debounced "the student is actually speaking". The mic level is a per-audio-
 * frame RMS, so raw thresholding flips several times per word and Pip's face
 * strobes. The tail keeps the listening pose alive across the gaps inside a
 * sentence.
 *
 * It SUBSCRIBES to the level rather than taking it as an argument (DI BACKLOG
 * 19b, 2026-08-14) — the whole value of the debounce is that the companion
 * re-renders a few times per utterance, and a per-frame argument would have
 * made it re-render 30-100×/sec to compute exactly that. `setSpeaking(true)`
 * on an already-true state is a React bail-out, so the frames cost nothing.
 */
function useHeardVoice(active: boolean): boolean {
  const { subscribeMicLevel } = useLuminaAIContext();
  const [speaking, setSpeaking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!active) {
      setSpeaking(false);
      return;
    }
    return subscribeMicLevel((level) => {
      if (level <= VOICE_FLOOR) return;
      setSpeaking(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setSpeaking(false), VOICE_TAIL_MS);
    });
  }, [active, subscribeMicLevel]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return speaking;
}

/**
 * Pip with a live halo. The level is subscribed HERE, in the leaf that paints
 * it, so the companion panel around it — transcript, prompt buttons, composer —
 * re-renders on conversation and mood rather than on audio frames.
 */
const LivePipCharacter: React.FC<Omit<PipCharacterProps, 'level'>> = (props) => {
  const level = useMicLevel();
  return <PipCharacter {...props} level={level} />;
};

const LiveSurfaceActor: React.FC<React.ComponentProps<typeof PipSurfaceActor>> = (props) => {
  const level = useMicLevel();
  return <PipSurfaceActor {...props} level={level} />;
};

/** The pause/resume button's level-reactive ring — same discipline as the halo. */
const MicLevelRing: React.FC = () => {
  const micLevel = useMicLevel();
  return (
    <motion.span
      className="absolute inset-0 rounded-full bg-cyan-300"
      animate={{
        scale: 1 + Math.min(1, micLevel / 0.12) * 0.45,
        opacity: 0.18 + Math.min(1, micLevel / 0.12) * 0.45,
      }}
      transition={{ duration: 0.12, ease: 'linear' }}
    />
  );
};

interface CuratorCompanionProps {
  defaultExpanded?: boolean;
  /**
   * Only the mic, the settings and "Wake Pip up". A tutor session has its own Pip beside the board, so a second one here,
   * with a "We are working on: Curator Brief" card over it, was two Pips on one screen (Chris, 2026-12-28).
   */
  barOnly?: boolean;
}

export const CuratorCompanion: React.FC<CuratorCompanionProps> = ({ defaultExpanded = true, barOnly = false }) => {
  const {
    isConnected,
    isAIResponding,
    isAudioPlaying,
    conversation,
    activePrimitiveId,
    activePrimitiveType,
    activePrimitiveData,
    sendText,
    requestHint,
    startListening,
    stopListening,
    isListening,
    sessionEnded,
    reconnect,
  } = useLuminaAIContext();

  const { tutor: tutorOff } = useHelpOff();
  const reduced = useReducedMotion();
  const slim = useSlimDock();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [text, setText] = useState('');
  const [reconnecting, setReconnecting] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);

  const focusName = useMemo(() => friendlyPrimitiveName(activePrimitiveType), [activePrimitiveType]);
  const studentTalking = useHeardVoice(isConnected && isListening);
  // A primitive surface is shown from its own events; no session is required.
  const { surface } = usePipScene();

  // Where Pip is standing. Null ⇒ nothing worth sitting on; use the corner dock.
  const perch = usePerchAnchor(activePrimitiveId, expanded && isConnected && !surface && !barOnly);
  const perched = perch !== null;
  const inScene = surface !== null;

  // Transient celebration — fired when Pip finishes speaking, and on a poke.
  const [reacting, setReacting] = useState(false);
  const reactTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const celebrate = useCallback((ms = 2000) => {
    setReacting(true);
    if (reactTimer.current) clearTimeout(reactTimer.current);
    reactTimer.current = setTimeout(() => setReacting(false), ms);
  }, []);
  useEffect(() => () => { if (reactTimer.current) clearTimeout(reactTimer.current); }, []);

  const prevConvoLen = useRef(conversation.length);
  useEffect(() => {
    const grew = conversation.length > prevConvoLen.current;
    const last = conversation[conversation.length - 1];
    prevConvoLen.current = conversation.length;
    if (grew && last?.role === 'assistant') {
      if (!expanded) setHasUnread(true);
      if (!isAIResponding) celebrate(2000);
    }
  }, [conversation, isAIResponding, expanded, celebrate]);

  // Perched speech is transient: a bubble parked over the card's header forever
  // would just be occlusion. It opens while Pip works, then lingers long enough
  // to be read. The dock and a picture's own panel for Pip have room, so her last line stays up there: an empty panel
  // left the child with nothing between her lines (Chris, 2026-12-28).
  const [speechLive, setSpeechLive] = useState(false);
  useEffect(() => {
    if (isAIResponding || isAudioPlaying || studentTalking) {
      setSpeechLive(true);
      return;
    }
    if (!speechLive) return;
    const t = setTimeout(() => setSpeechLive(false), SPEECH_LINGER_MS);
    return () => clearTimeout(t);
  }, [isAIResponding, isAudioPlaying, studentTalking, speechLive]);

  // Mood priority: asleep → speaking → thinking → celebrating → hearing you → idle.
  // Speaking must outrank thinking; isAIResponding stays true across the whole
  // audio tail, and a "thinking" face while Pip audibly talks reads as broken.
  const mood: PipMood = tutorOff
    ? (reacting ? 'excited' : 'happy')
    : !isConnected
    ? 'sleeping'
    : isAudioPlaying
      ? 'speaking'
      : isAIResponding
        ? 'thinking'
        : reacting
          ? 'excited'
          : studentTalking
            ? 'listening'
            : 'happy';

  // The same state in words, beside the mic. Follows the mood order above.
  const [stateLabel, stateTone] =
    mood === 'speaking' ? ['Pip is talking', 'text-violet-300']
    : mood === 'thinking' ? ['Pip is thinking', 'text-amber-300']
    : !isListening ? ['Mic is off. Tap to talk.', 'text-slate-300']
    : studentTalking ? ['I hear you', 'text-cyan-300']
    : ['Mic is on. Just talk.', 'text-cyan-300'];

  // Most recent thing Pip said — shown big in the bubble + read aloud via audio.
  const lastAssistant = useMemo(() => latestTutorLine(conversation), [conversation]);

  // ── Derive live next-step choices from the active primitive's scaffold ──
  const prompts = useMemo<ConsolePrompt[]>(() => {
    const data = (activePrimitiveData ?? {}) as Record<string, unknown>;
    const scaffold = activePrimitiveType ? getComponentById(activePrimitiveType)?.tutoring : undefined;

    const authored = (scaffold?.studentPrompts ?? [])
      .filter((p) => passesShowWhen(p, data))
      .map<ConsolePrompt>((p) => ({
        kind: p.kind,
        hintLevel: p.hintLevel,
        label: interpolateTemplate(p.label, data),
        prompt: p.prompt ? interpolateTemplate(p.prompt, data) : undefined,
      }))
      .filter((p) => !p.label.includes('(not set)'));

    if (authored.length > 0) return authored.slice(0, 3); // K-5: never more than 3 choices

    if (scaffold) {
      const hints: ConsolePrompt[] = scaffold.scaffoldingLevels
        ? [{ label: 'Give me a hint', kind: 'hint', hintLevel: 1 }]
        : [];
      return [
        ...hints,
        { label: 'Show me how', kind: 'explain', prompt: 'Can you explain what I should be doing here?' },
      ];
    }
    return [];
  }, [activePrimitiveType, activePrimitiveData]);

  const onTap = (p: ConsolePrompt) => {
    if (isAIResponding) return;
    if (p.kind === 'hint') requestHint(p.hintLevel ?? 1);
    else sendText(p.prompt ?? p.label, { silent: false });
  };

  const handleSendText = () => {
    const trimmed = text.trim();
    if (!trimmed || isAIResponding) return;
    sendText(trimmed, { silent: false });
    setText('');
  };

  const handleReconnect = useCallback(async () => {
    if (reconnecting) return;
    setReconnecting(true);
    try {
      await reconnect();
    } finally {
      setReconnecting(false);
    }
  }, [reconnecting, reconnect]);

  const openPanel = () => {
    setExpanded(true);
    setHasUnread(false);
  };

  /**
   * Tapping the character. Asleep it wakes the session — the affordance a
   * 5-year-old reaches for before they read the button. Awake it is deliberately
   * a LOCAL delight only: no turn is sent, so poking Pip costs nothing and can
   * never interrupt a lesson.
   */
  const handlePoke = () => {
    if (!isConnected && !tutorOff) {
      if (sessionEnded) void handleReconnect();
      return;
    }
    celebrate(1400);
  };

  // What Pip is "saying" right now.
  const bubbleText: string | null = tutorOff ? TUTOR_OFF_LINE : !isConnected
    ? sessionEnded
      ? "Let's keep going!"
      : 'Waking up…'
    : isAIResponding && !isAudioPlaying && !lastAssistant
      ? null // animated dots instead
      : studentTalking
        ? "I'm listening…"
        // Before Pip's first words on an activity, thinking dots: a filler line ("Let's look at the How It Works!") read as Pip
        // naming the activity and then going quiet (Chris, 2026-12-27).
        : lastAssistant ?? (focusName || barOnly ? null : 'Tap a bubble and I can help!');

  const thinkingDots = (
    <div className="flex items-center gap-1.5 py-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-2.5 w-2.5 rounded-full bg-cyan-300"
          animate={{ y: [0, -6, 0], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );

  // ── Collapsed: Pip peeks from the corner ──
  if (!expanded) {
    return (
      <div className="fixed bottom-5 right-5 z-40">
        <button
          onClick={openPanel}
          aria-label={hasUnread ? 'Open Pip, your helper — Pip said something' : 'Open Pip, your helper'}
          className="relative rounded-full transition-transform hover:scale-105 active:scale-95"
        >
          <LivePipCharacter mood={mood} size={76} trackPointer={false} />
          {hasUnread && (
            <motion.span
              className="absolute right-1 top-1 h-4 w-4 rounded-full border-2 border-slate-900 bg-amber-400"
              animate={{ scale: [1, 1.25, 1] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
        </button>
      </div>
    );
  }

  return (
    <>
      {surface && <LiveSurfaceActor surface={surface} mood={mood}
        onPoke={handlePoke} speech={speechLive ? bubbleText : isConnected ? lastAssistant ?? null : null} />}
      {/* ── PERCHED: Pip rides the active card's rim ───────────────────────
          The wrapper is anchored at the rim point and its contents grow up and
          to the LEFT (-translate-*-full), so speech fills the empty band above
          the card instead of covering it. Pip is nudged back down so its lower
          third — and its ground shadow — land on the card itself. */}
      {perched && (
        <motion.div
          className="pointer-events-none fixed left-0 top-0 z-40"
          initial={false}
          animate={{ x: perch.x, y: perch.y }}
          transition={
            reduced
              ? { duration: 0 }
              : { type: 'spring', stiffness: 170, damping: 20, mass: 0.9 }
          }
        >
          <div className="flex -translate-x-full -translate-y-full items-end gap-2">
            <AnimatePresence mode="wait">
              {speechLive && (
                <motion.div
                  key={bubbleText ?? 'thinking'}
                  initial={{ opacity: 0, y: 8, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.96 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="pointer-events-auto max-w-[17rem] rounded-3xl rounded-br-md border border-cyan-300/30 bg-slate-900/95 px-4 py-3 shadow-[0_8px_40px_rgba(0,0,0,0.5)] backdrop-blur-xl"
                >
                  {bubbleText === null ? (
                    thinkingDots
                  ) : (
                    <p className="max-h-28 overflow-y-auto whitespace-pre-wrap text-[15px] font-medium leading-snug text-slate-100">
                      {bubbleText}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="pointer-events-auto translate-y-[36%]">
              <LivePipCharacter mood={mood} size={108} onPoke={handlePoke} />
            </div>
          </div>
        </motion.div>
      )}

      {/* ── DOCKED: speech (when not perched), the choice tray, mic, typing ── */}
      {/* The column itself lets a tap through to the picture; only what is in it can be pressed. */}
      <div className={`pointer-events-none fixed bottom-5 ${slim ? 'right-1' : 'right-5'} z-40 flex w-[22rem] flex-col items-end gap-3 [&>*]:pointer-events-auto`}>
        {!barOnly && <button
          onClick={() => setExpanded(false)}
          aria-label="Hide Pip"
          className="rounded-full border border-white/10 bg-slate-800/80 p-1.5 text-slate-400 backdrop-blur-md transition-colors hover:text-slate-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>}

        {!slim && !barOnly && <SectionTracker activeId={activePrimitiveId} fallbackName={focusName} />}

        {!perched && (!(inScene || barOnly) || tutorOff || (sessionEnded && !isConnected)) && (
          <AnimatePresence mode="wait">
            <motion.div
              key={bubbleText ?? 'thinking'}
              initial={{ opacity: 0, y: 12, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.95 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="relative w-full rounded-3xl rounded-br-md border border-cyan-300/30 bg-slate-900/95 p-4 shadow-[0_8px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl"
            >
              {bubbleText === null ? (
                thinkingDots
              ) : (
                <p className="max-h-40 overflow-y-auto whitespace-pre-wrap text-[16px] font-medium leading-relaxed text-slate-100">
                  {bubbleText}
                </p>
              )}

              {sessionEnded && !isConnected && !tutorOff && (
                <button
                  onClick={handleReconnect}
                  disabled={reconnecting}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-cyan-300/40 bg-cyan-500/20 py-2.5 text-sm font-bold text-cyan-100 transition-colors hover:bg-cyan-500/30 disabled:opacity-50"
                >
                  {reconnecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  {reconnecting ? 'Waking up…' : 'Wake Pip up'}
                </button>
              )}
            </motion.div>
          </AnimatePresence>
        )}

        {/* Big emoji choice bubbles — the centerpiece. Docked in both placements:
            three targets this size would cover the card Pip is sitting on. */}
        {isConnected && !barOnly && (
          <div className="flex w-full flex-col gap-2">
            <AnimatePresence mode="popLayout">
              {prompts.map((p, i) => (
                <motion.button
                  key={`${p.kind}-${p.label}`}
                  layout
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 24 }}
                  transition={{ duration: 0.2, delay: i * 0.05, ease: 'easeOut' }}
                  disabled={isAIResponding}
                  onClick={() => onTap(p)}
                  className={`flex items-center gap-3 rounded-2xl border bg-gradient-to-r ${KIND_GRADIENT[p.kind]} px-4 py-3 text-left shadow-lg backdrop-blur-md transition-all hover:-translate-y-0.5 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  <span className="text-2xl leading-none" aria-hidden>
                    {KIND_EMOJI[p.kind]}
                  </span>
                  <span className="flex-1 text-[15px] font-bold text-slate-50">{p.label}</span>
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Pip, only when it has nowhere to perch */}
        {!perched && !inScene && !barOnly && (
          <div className="self-start">
            <LivePipCharacter mood={mood} size={!isConnected ? 152 : 124} onPoke={handlePoke} />
          </div>
        )}

        {/* Settings sheet: labelled switches. Opens above the mic bar. */}
        {isConnected && showSettings && (
          <div className="flex w-full flex-col gap-2 rounded-2xl border border-white/10 bg-slate-900/95 p-2 shadow-xl backdrop-blur-xl">
            {slim && !barOnly && <SectionTracker activeId={activePrimitiveId} fallbackName={focusName} />}
            <DockSwitch
              label="Microphone"
              detail="Pip can hear you talk"
              on={isListening}
              onChange={(next) => (next ? startListening() : stopListening())}
            />
            <DockSwitch
              label="Typing"
              detail="Type to Pip instead of talking"
              on={showAdvanced}
              onChange={setShowAdvanced}
            />
          </div>
        )}

        {/* Mic bar: the lesson-wide open mic, what Pip is doing, and settings. */}
        {isConnected && (
          <div data-dock={slim ? 'slim' : 'bar'}
            className={`flex items-center border border-white/10 bg-slate-900/90 p-2 shadow-xl backdrop-blur-xl ${slim ? 'flex-col gap-2 rounded-full' : 'w-full gap-3 rounded-3xl'}`}>
            <button
              onClick={() => (isListening ? stopListening() : startListening())}
              aria-label={isListening ? 'Turn the microphone off' : 'Turn the microphone on'}
              aria-pressed={isListening}
              className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 transition-all active:scale-95 ${
                isListening
                  ? 'border-cyan-200 bg-cyan-400 text-slate-950'
                  : 'border-slate-500 bg-slate-800 text-slate-200 hover:scale-105'
              }`}
            >
              {/* Level-reactive ring rather than a constant ping: it agrees with
                  Pip's halo, so both surfaces answer "can it hear me?" the same way. */}
              {isListening && <MicLevelRing />}
              {isListening ? <Mic className="relative h-6 w-6" /> : <MicOff className="relative h-6 w-6" />}
            </button>
            <div className={slim ? 'sr-only' : 'flex min-w-0 flex-1 flex-col gap-1'}>
              <span className={`truncate text-sm font-bold ${stateTone}`} aria-live="polite">{stateLabel}</span>
              {!slim && <MicMeter live={isListening} />}
            </div>
            <button
              onClick={() => setShowSettings((s) => !s)}
              aria-label="Settings"
              aria-expanded={showSettings}
              className={`flex h-11 w-11 shrink-0 items-center justify-center ${slim ? 'rounded-full' : 'rounded-2xl'} border border-white/10 text-slate-200 transition-colors hover:bg-white/10 ${
                showSettings ? 'bg-white/10' : ''
              }`}
            >
              <SlidersHorizontal className="h-5 w-5" />
            </button>
          </div>
        )}

        {/* Typing (older grades / accessibility), turned on from the settings sheet */}
        {isConnected && showAdvanced && (
          <div className="flex w-full items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/90 p-2 backdrop-blur-md">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendText()}
              placeholder="Ask Pip…"
              aria-label="Type to Pip"
              disabled={isAIResponding}
              className="flex-1 bg-transparent px-2 py-1 text-sm text-slate-100 placeholder-slate-400 focus:outline-none disabled:opacity-50"
            />
            <button
              onClick={handleSendText}
              disabled={!text.trim() || isAIResponding}
              className="rounded-xl bg-cyan-600/80 p-2 transition-colors hover:bg-cyan-600 disabled:opacity-40"
              aria-label="Send"
            >
              <Send className="h-4 w-4 text-white" />
            </button>
          </div>
        )}
      </div>
    </>
  );
};
