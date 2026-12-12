'use client';

/**
 * PlayPanel: the preschool play library on the home screen. Every play day by level, with a tick on the ones the child
 * has finished, and every canvas by strand to play on its own. A tap is the whole launch.
 * PlayedDays: the same log on My Progress.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { LuminaBadge, LuminaButton, LuminaCard, LuminaCardContent, LuminaModeTabs, LuminaSectionLabel, type LuminaAccent } from '../ui';
import { PLAY_CANVASES, type PlayTier } from '../service/manifest/preschool-play/playCanvases';
import { PLAY_DAYS, oneCanvasPlayId } from '../service/manifest/preschool-play/playDays';
import { finishedPlayDays, loadPlayLog, type PlayLog } from '../service/manifest/preschool-play/playDayProgress';

const TIERS: Array<{ tier: PlayTier; label: string; accent: LuminaAccent }> = [
  { tier: 'age-3', label: 'Age 3', accent: 'amber' },
  { tier: 'age-4', label: 'Age 4', accent: 'cyan' },
  { tier: 'ready-for-k', label: 'Ready for kindergarten', accent: 'purple' },
];
const tierOf = (tier: PlayTier) => TIERS.find(t => t.tier === tier)!;

const byStrand = Object.entries(PLAY_CANVASES).reduce<Record<string, string[]>>((rows, [id, c]) => {
  (rows[c.strand] ??= []).push(id);
  return rows;
}, {});

export const PlayPanel: React.FC<{ log: PlayLog; todayId: string; onPlay: (playDayId: string) => void }> = ({ log, todayId, onPlay }) => {
  const [tab, setTab] = useState('days');
  const done = PLAY_DAYS.filter(d => log[d.id]?.finished_on).length;

  return (
    <LuminaCard topAccent="amber" data-play-panel="">
      <LuminaCardContent className="space-y-6 pt-6">
        <div className="flex flex-wrap items-center gap-3">
          <LuminaSectionLabel accent="amber">Play</LuminaSectionLabel>
          <LuminaBadge accent="emerald">{done} of {PLAY_DAYS.length} days played</LuminaBadge>
          <LuminaModeTabs className="sm:ml-auto" accent="amber" active={tab} onSelect={setTab}
            tabs={[{ value: 'days', label: 'Play days' }, { value: 'canvases', label: 'Pick one canvas' }]} />
        </div>

        {tab === 'days' ? TIERS.map(({ tier, label, accent }) => (
          <section key={tier} className="space-y-3">
            <LuminaSectionLabel accent={accent}>{label}</LuminaSectionLabel>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {PLAY_DAYS.map((day, i) => day.tier !== tier ? null : (
                <LuminaButton key={day.id} tone={day.id === todayId ? 'primary' : 'ghost'} onClick={() => onPlay(day.id)}
                  aria-current={day.id === todayId ? 'date' : undefined}
                  className="h-auto min-h-[96px] w-full justify-start gap-3 whitespace-normal px-4 py-3 text-left">
                  <span aria-hidden="true" className="text-3xl leading-none">{day.emoji}</span>
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="block text-sm font-semibold">{i + 1}. {day.title}</span>
                    <span className="block text-xs font-normal opacity-70">{day.canvases.map(id => PLAY_CANVASES[id].title).join(' · ')}</span>
                  </span>
                  {day.id === todayId && <LuminaBadge accent="amber">Today</LuminaBadge>}
                  {log[day.id]?.finished_on && <span role="img" aria-label="Played" className="text-lg text-emerald-300">✓</span>}
                </LuminaButton>
              ))}
            </div>
          </section>
        )) : Object.entries(byStrand).map(([strand, ids]) => (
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
              <span className="text-xs text-slate-400">{day.canvases.map(id => PLAY_CANVASES[id].title).join(' · ')}</span>
              <span className="text-xs text-slate-400 sm:ml-auto">{new Date(`${on}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
            </li>
          ))}
        </ul>
      </LuminaCardContent>
    </LuminaCard>
  );
};
