'use client';

/**
 * The play note on screen, for the grown-up: one line for the session, one for each game, and one tap for how the child
 * found it. It is shown when a session ends, on the home screen for the last session, and on My Progress.
 */
import React, { useEffect, useState } from 'react';
import { LuminaBadge, LuminaButton, LuminaCard, LuminaCardContent, LuminaSectionLabel, type LuminaAccent } from '../ui';
import { PLAY_CANVASES } from '../service/manifest/preschool-play/playCanvases';
import {
  currentPlayNote, gameLine, gameWent, loadPlayNotes, noteHeadline, reactToPlay, type GameWent, type PlayNote, type PlayReaction,
} from '../service/manifest/preschool-play/playNotes';

const REACTIONS: Array<{ reaction: PlayReaction; emoji: string; label: string }> = [
  { reaction: 'loved', emoji: '❤️', label: 'Loved it' },
  { reaction: 'too-easy', emoji: '🥱', label: 'Too easy' },
  { reaction: 'too-hard', emoji: '😣', label: 'Too hard' },
];
const WENT: Record<GameWent, { label: string; accent: LuminaAccent } | null> = {
  easy: { label: 'Easy', accent: 'emerald' },
  fine: { label: 'Fine', accent: 'cyan' },
  hard: { label: 'Hard', accent: 'rose' },
  stopped: { label: 'Stopped here', accent: 'amber' },
  played: null,
  'not-reached': null,
};

const dayWords = (on: string) => new Date(`${on}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

/** What Pip was told about a game: what to watch for, where that comes from, and the lines he had ready after a miss. */
const CardLines: React.FC<{ card: NonNullable<PlayNote['games'][number]['card']> }> = ({ card }) => (
  <div className="basis-full space-y-1 border-l border-white/10 pl-3 text-slate-300" data-play-card="">
    {card.watch && <p>{card.watch} <span className="text-slate-400">{card.from === 'results' ? 'From the saved results.' : 'From the lesson plan; no results yet.'}</span></p>}
    {card.lines.filter(l => l.ready).map(l => <p key={l.problem} className="text-slate-400">After a miss, Pip had this to say: “{l.say}”</p>)}
  </div>
);

export const PlayNoteCard: React.FC<{ note: PlayNote; studentId: string; heading?: string }> = ({ note: given, studentId, heading }) => {
  const [note, setNote] = useState(given);
  useEffect(() => setNote(given), [given]);
  return (
    <LuminaCard topAccent="amber" className="text-left" data-play-note={note.id}>
      <LuminaCardContent className="space-y-4 pt-6">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          {heading && <LuminaSectionLabel accent="amber">{heading}</LuminaSectionLabel>}
          <h3 className="font-semibold text-slate-100">{note.title}</h3>
          <span className="text-sm text-slate-400">{dayWords(note.on)} · {noteHeadline(note)}</span>
        </div>
        <ul className="space-y-2">
          {note.games.map(g => {
            const went = WENT[gameWent(g)];
            return (
              <li key={g.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
                <span className="font-medium text-slate-100">{PLAY_CANVASES[g.id]?.title ?? g.id}</span>
                {went && <LuminaBadge accent={went.accent}>{went.label}</LuminaBadge>}
                <span className="text-slate-400">{gameLine(g)}</span>
                {g.card && <CardLines card={g.card} />}
              </li>
            );
          })}
        </ul>
        {note.ahead && <p className="text-sm text-slate-300">{note.ahead}</p>}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="How did they find it?">
          {REACTIONS.map(r => {
            const on = note.reaction === r.reaction;
            return (
              <LuminaButton key={r.reaction} tone={on ? 'primary' : 'ghost'} aria-pressed={on}
                onClick={() => setNote(reactToPlay(studentId, note, on ? null : r.reaction))}>
                <span aria-hidden="true" className="mr-2">{r.emoji}</span>{r.label}
              </LuminaButton>
            );
          })}
        </div>
      </LuminaCardContent>
    </LuminaCard>
  );
};

/** The session that just ended. Nothing after a lesson that was not a play session. */
export const EndOfPlayNote: React.FC<{ studentId: string }> = ({ studentId }) => {
  const [note] = useState(currentPlayNote);
  return note ? <div className="mx-auto mt-8 max-w-3xl"><PlayNoteCard note={note} studentId={studentId} heading="How it went" /></div> : null;
};

/** The child's latest notes. Nothing for a child who has none. */
export const PlayNotes: React.FC<{ studentId: string; show: number; heading: string }> = ({ studentId, show, heading }) => {
  const [notes, setNotes] = useState<PlayNote[]>([]);
  useEffect(() => {
    let cancelled = false;
    setNotes([]);
    void loadPlayNotes(studentId).then(n => { if (!cancelled) setNotes(n); });
    return () => { cancelled = true; };
  }, [studentId]);
  return <>{notes.slice(0, show).map((n, i) => <PlayNoteCard key={n.id} note={n} studentId={studentId} heading={i === 0 ? heading : undefined} />)}</>;
};
