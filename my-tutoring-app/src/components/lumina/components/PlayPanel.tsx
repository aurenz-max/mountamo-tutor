'use client';

/**
 * PlayPanel: the play library on the home screen, one level at a time, opening on the level the child is at. Each day
 * is a row that names its canvases session by session, so the play and the literacy of a day are read together (USER
 * 2026-12-22), with a tick on each session played. A tap opens the day: its sessions (Hands and keys, Numbers and shapes, Letters and words),
 * the canvases of each with the new ones marked, and a Play button for each session. Every canvas can also be played
 * on its own. PlayedDays: the same log on My Progress.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { LuminaBadge, LuminaButton, LuminaCard, LuminaCardContent, LuminaModeTabs, LuminaSectionLabel, type LuminaAccent } from '../ui';
import { PLAY_CANVASES, type PlayTier } from '../service/manifest/preschool-play/playCanvases';
import { PLAY_DAYS, oneCanvasPlayId, playDayNumber, type PlayDay } from '../service/manifest/preschool-play/playDays';
import { PLAY_TRACKS, TRACK_ORDER, sessionsOf, type PlayTrack } from '../service/manifest/preschool-play/playSessions';
import { MOTOR_LADDER, CANVAS_MOTOR } from '../service/manifest/preschool-play/playMotor';
import { finishedPlayDays, loadPlayLog, nextSession, type PlayLog } from '../service/manifest/preschool-play/playDayProgress';

const TIERS: Array<{ tier: PlayTier; label: string; accent: LuminaAccent }> = [
  { tier: 'age-3', label: 'Age 3', accent: 'amber' },
  { tier: 'age-4', label: 'Age 4', accent: 'cyan' },
  { tier: 'ready-for-k', label: 'Ready for kindergarten', accent: 'purple' },
  { tier: 'kindergarten', label: 'Kindergarten reading', accent: 'emerald' },
];
const tierOf = (tier: PlayTier) => TIERS.find(t => t.tier === tier)!;
const TRACK_ACCENT: Record<PlayTrack, LuminaAccent> = { hands: 'orange', numbers: 'cyan', words: 'emerald' };

/** The day list's columns: the day, then its three sessions. One column on a phone. */
const DAY_GRID = 'grid grid-cols-1 items-center gap-x-4 gap-y-2 md:grid-cols-[minmax(0,1.1fr)_repeat(3,minmax(0,1fr))]';

const byStrand = Object.entries(PLAY_CANVASES).reduce<Record<string, string[]>>((rows, [id, c]) => {
  (rows[c.strand] ??= []).push(id);
  return rows;
}, {});

/** One day opened: its three sessions side by side, each with its canvases and a Play button. */
const DayPlan: React.FC<{ day: PlayDay; log: PlayLog; isToday: boolean; onPlay: (id: string) => void; onBack: () => void }> = ({ day, log, isToday, onPlay, onBack }) => {
  const sessions = sessionsOf(day);
  const next = nextSession(log, day);
  const played = sessions.filter(s => log[s.id]?.finished_on).length;
  return (
    <section className="space-y-4" data-play-day={day.id}>
      <div className="flex flex-wrap items-center gap-3">
        <LuminaButton tone="subtle" onClick={onBack} className="h-auto py-1.5">← All days</LuminaButton>
        <span aria-hidden="true" className="text-4xl leading-none">{day.emoji}</span>
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-slate-100">Day {playDayNumber(day)}: {day.title}</h3>
          <p className="text-xs text-slate-400">{sessions.length} session{sessions.length === 1 ? '' : 's'}, about ten minutes each. Play them together or at different times of the day.</p>
        </div>
        <span className="flex flex-wrap gap-2 sm:ml-auto">
          <LuminaBadge accent={tierOf(day.tier).accent}>{tierOf(day.tier).label}</LuminaBadge>
          {isToday && <LuminaBadge accent="amber">Today</LuminaBadge>}
          <LuminaBadge accent="emerald">{played} of {sessions.length} played</LuminaBadge>
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {sessions.map((s, i) => {
          const track = PLAY_TRACKS[s.track];
          const done = !!log[s.id]?.finished_on;
          return (
            <LuminaCard key={s.id} topAccent={TRACK_ACCENT[s.track]} data-play-session={s.id}>
              <LuminaCardContent className="flex h-full flex-col gap-3 pt-5">
                <div className="flex items-start gap-2">
                  <span aria-hidden="true" className="text-2xl leading-none">{track.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs uppercase tracking-wide text-slate-400">Session {i + 1}</p>
                    <h4 className="font-semibold text-slate-100">{track.label}</h4>
                    <p className="text-xs text-slate-400">{track.about}</p>
                  </div>
                  {done && <span role="img" aria-label="Played" className="text-lg text-emerald-300">✓</span>}
                </div>
                <ol className="flex-1 space-y-2">
                  {s.canvases.map(c => (
                    <li key={c.id} title={PLAY_CANVASES[c.id].skill} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-100">{PLAY_CANVASES[c.id].title}</span>
                        {c.isNew ? <LuminaBadge accent="amber">New</LuminaBadge> : <span className="text-xs text-slate-400">↻ again</span>}
                      </div>
                      <p className="text-xs text-slate-400">{PLAY_CANVASES[c.id].strand} · {MOTOR_LADDER[CANVAS_MOTOR[c.id]]?.does ?? ''}</p>
                    </li>
                  ))}
                </ol>
                <LuminaButton tone={isToday && next?.id === s.id ? 'primary' : 'ghost'} onClick={() => onPlay(s.id)}>
                  {done ? 'Play again' : `Play ${track.label.toLowerCase()}`}
                </LuminaButton>
              </LuminaCardContent>
            </LuminaCard>
          );
        })}
      </div>
    </section>
  );
};

/** One day in the list: its name, then the canvases of each session under that session's column. */
const DayRow: React.FC<{ day: PlayDay; log: PlayLog; isToday: boolean; onOpen: () => void }> = ({ day, log, isToday, onOpen }) => {
  const sessions = sessionsOf(day);
  return (
    <LuminaButton tone={isToday ? 'primary' : 'ghost'} onClick={onOpen} aria-current={isToday ? 'date' : undefined} data-play-day-row={day.id}
      className={`h-auto w-full justify-start whitespace-normal px-4 py-3 text-left font-normal ${DAY_GRID}`}>
      <span className="flex min-w-0 items-center gap-3">
        <span aria-hidden="true" className="text-3xl leading-none">{day.emoji}</span>
        <span className="min-w-0 flex-1 text-sm font-semibold">{playDayNumber(day)}. {day.title}</span>
        {isToday && <LuminaBadge accent="amber">Today</LuminaBadge>}
        {log[day.id]?.finished_on && <span role="img" aria-label="Played" className="text-lg text-emerald-300">✓</span>}
      </span>
      {TRACK_ORDER.map(track => {
        const s = sessions.find(x => x.track === track);
        if (!s) return <span key={track} className="hidden md:block" />;
        return (
          <span key={track} data-play-row-session={s.id} className="flex min-w-0 items-start gap-2 text-xs leading-relaxed">
            <span role="img" aria-label={PLAY_TRACKS[track].label}>{PLAY_TRACKS[track].emoji}</span>
            <span className="min-w-0 flex-1">
              {s.canvases.map((c, i) => (
                <React.Fragment key={c.id}>
                  {i > 0 && <span className="text-slate-500"> · </span>}
                  <span className={c.isNew ? 'font-semibold text-slate-100' : 'text-slate-400'}>{c.isNew && '★\u00a0'}{PLAY_CANVASES[c.id].title}</span>
                </React.Fragment>
              ))}
            </span>
            {log[s.id]?.finished_on && <span role="img" aria-label={`${PLAY_TRACKS[track].label} played`} className="text-emerald-300">✓</span>}
          </span>
        );
      })}
    </LuminaButton>
  );
};

export const PlayPanel: React.FC<{ log: PlayLog; todayId: string; onPlay: (playDayId: string) => void }> = ({ log, todayId, onPlay }) => {
  const [tab, setTab] = useState('days');
  const [openId, setOpenId] = useState<string | null>(null);
  // Until a level is picked the list follows the child who is playing, so switching child moves it too.
  const [picked, setPicked] = useState<PlayTier | null>(null);
  const done = PLAY_DAYS.filter(d => log[d.id]?.finished_on).length;
  const tier = picked ?? PLAY_DAYS.find(d => d.id === todayId)?.tier ?? 'age-3';
  const level = PLAY_DAYS.filter(d => d.tier === tier);
  const open = openId ? PLAY_DAYS.find(d => d.id === openId) : undefined;

  return (
    <LuminaCard topAccent="amber" data-play-panel="">
      <LuminaCardContent className="space-y-6 pt-6">
        <div className="flex flex-wrap items-center gap-3">
          <LuminaSectionLabel accent="amber">Play</LuminaSectionLabel>
          <LuminaBadge accent="emerald">{done} of {PLAY_DAYS.length} days played</LuminaBadge>
          <LuminaModeTabs className="sm:ml-auto" accent="amber" active={tab} onSelect={t => { setTab(t); setOpenId(null); }}
            tabs={[{ value: 'days', label: 'Play days' }, { value: 'canvases', label: 'Pick one canvas' }]} />
        </div>

        {tab === 'days' && open ? (
          <DayPlan day={open} log={log} isToday={open.id === todayId} onPlay={onPlay} onBack={() => setOpenId(null)} />
        ) : tab === 'days' ? (
          <section className="space-y-3">
            <LuminaModeTabs accent={tierOf(tier).accent} active={tier} onSelect={t => setPicked(t as PlayTier)}
              tabs={TIERS.map(t => ({ value: t.tier, label: t.label }))} />
            <p className="text-xs text-slate-400">
              Days {playDayNumber(level[0])} to {playDayNumber(level[level.length - 1])}, {level.filter(d => log[d.id]?.finished_on).length} played. ★ is a canvas met for the first time. Tap a day to open it.
            </p>
            <div aria-hidden="true" className={`hidden px-4 text-xs font-semibold text-slate-300 md:grid ${DAY_GRID.replace('grid ', '')}`}>
              <span>Day</span>
              {TRACK_ORDER.map(t => <span key={t}>{PLAY_TRACKS[t].emoji} {PLAY_TRACKS[t].label}</span>)}
            </div>
            <div className="space-y-2">
              {level.map(day => <DayRow key={day.id} day={day} log={log} isToday={day.id === todayId} onOpen={() => setOpenId(day.id)} />)}
            </div>
          </section>
        ) : Object.entries(byStrand).map(([strand, ids]) => (
          <section key={strand} className="space-y-3">
            <LuminaSectionLabel>{strand}</LuminaSectionLabel>
            <div className="flex flex-wrap gap-2">
              {ids.map(id => (
                <LuminaButton key={id} tone="ghost" onClick={() => onPlay(oneCanvasPlayId(id))} title={PLAY_CANVASES[id].skill} className="h-auto gap-2 py-2">
                  {PLAY_CANVASES[id].title}
                  <LuminaBadge accent={tierOf(PLAY_CANVASES[id].tier).accent}>{tierOf(PLAY_CANVASES[id].tier).label}</LuminaBadge>
                </LuminaButton>
              ))}
            </div>
          </section>
        ))}
      </LuminaCardContent>
    </LuminaCard>
  );
};

const SHOWN = 8;

export const PlayedDays: React.FC<{ studentId: string }> = ({ studentId }) => {
  const [log, setLog] = useState<PlayLog>({});
  useEffect(() => {
    let cancelled = false;
    void loadPlayLog(studentId).then(l => { if (!cancelled) setLog(l); });
    return () => { cancelled = true; };
  }, [studentId]);
  const played = useMemo(() => finishedPlayDays(log), [log]);
  if (!played.length) return null;

  return (
    <LuminaCard topAccent="amber">
      <LuminaCardContent className="space-y-4 pt-6">
        <div className="flex flex-wrap items-center gap-3">
          <LuminaSectionLabel accent="amber">Play days</LuminaSectionLabel>
          <LuminaBadge accent="emerald">{played.length} of {PLAY_DAYS.length} played</LuminaBadge>
        </div>
        <ul className="space-y-2">
          {played.slice(0, SHOWN).map(({ day, on }) => (
            <li key={day.id} className="flex flex-wrap items-baseline gap-x-3 text-sm text-slate-100">
              <span aria-hidden="true">{day.emoji}</span>
              <span className="font-semibold">{day.title}</span>
              <span className="text-xs text-slate-400">{sessionsOf(day).map(s => PLAY_TRACKS[s.track].emoji).join(' ')}</span>
              <span className="text-xs text-slate-400 sm:ml-auto">{new Date(`${on}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
            </li>
          ))}
        </ul>
      </LuminaCardContent>
    </LuminaCard>
  );
};
