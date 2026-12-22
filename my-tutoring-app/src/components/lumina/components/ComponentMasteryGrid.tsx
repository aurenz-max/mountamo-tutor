'use client';

/**
 * ComponentMasteryGrid: one kind of component mastery as a grid (`service/componentMastery/contract.ts`).
 * For `letter_sound`, one cell per letter-sound pair in teaching order, coloured by how often the child read it
 * correctly. Two reads: the kind's components from `/api/lumina/component-evidence` (what the ids mean and their
 * order) and the child's tallies from the backend. It shows what was observed; it selects nothing.
 *
 * Renders nothing until the child has at least one observation of the kind, and fails quietly like the other
 * profile cards.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { LuminaBadge, LuminaCard, LuminaCardContent, LuminaSectionLabel } from '../ui';
import { analyticsApi, type ComponentMasteryResponse } from '@/lib/studentAnalyticsAPI';
import type { ComponentInfo } from '../service/componentMastery/contract';

export interface ComponentMasteryGridProps {
  studentId: number;
  kind: string;
}

/** Below this many observations a cell says "seen", not how well. */
export const MIN_OBSERVATIONS = 3;

export type CellState = 'none' | 'seen' | 'secure' | 'growing' | 'shaky';

export function cellState(tally: { attempts: number; correct: number } | undefined): CellState {
  if (!tally || tally.attempts <= 0) return 'none';
  if (tally.attempts < MIN_OBSERVATIONS) return 'seen';
  const rate = tally.correct / tally.attempts;
  return rate >= 0.9 ? 'secure' : rate >= 0.7 ? 'growing' : 'shaky';
}

const CELL_CLASS: Record<CellState, string> = {
  none: 'border-white/5 bg-slate-900/20 text-slate-600',
  seen: 'border-white/15 bg-slate-800/40 text-slate-300',
  secure: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100',
  growing: 'border-amber-400/40 bg-amber-500/15 text-amber-100',
  shaky: 'border-rose-400/40 bg-rose-500/15 text-rose-100',
};

const LEGEND: Array<[CellState, string]> = [
  ['secure', '9 in 10 or better'], ['growing', '7 in 10 or better'], ['shaky', 'under 7 in 10'], ['seen', 'fewer than 3 counted'],
];

/** A cell's tally: its own id plus every id shown with it (`also`). */
export function cellTally(c: ComponentInfo, tallies: ComponentMasteryResponse['components']): { attempts: number; correct: number } | undefined {
  const found = [c.id, ...(c.also ?? [])].map(id => tallies[id]).filter((t): t is NonNullable<typeof t> => !!t && t.attempts > 0);
  return found.length ? { attempts: found.reduce((n, t) => n + t.attempts, 0), correct: found.reduce((n, t) => n + t.correct, 0) } : undefined;
}

/** The rows the grid draws: every group in order, without unobserved cells of the catch-all last group. */
export function gridRows(components: readonly ComponentInfo[], tallies: ComponentMasteryResponse['components'],
  catchAll: string | undefined): Array<{ group: string; cells: ComponentInfo[] }> {
  const rows: Array<{ group: string; cells: ComponentInfo[] }> = [];
  for (const c of components) {
    if (c.group === catchAll && !cellTally(c, tallies)) continue;
    const row = rows.find(r => r.group === c.group) ?? rows[rows.push({ group: c.group, cells: [] }) - 1];
    row.cells.push(c);
  }
  return rows;
}

/** The group whose unobserved cells are not drawn: spellings no lesson teaches in order. */
const CATCH_ALL = 'Other spellings';

/** Mix-ups seen at least twice, the most common first: "p with t, 3 times". Once can be a slip. */
export function mixUps(components: readonly ComponentInfo[], tallies: ComponentMasteryResponse['components']): string[] {
  return components.flatMap(c => Object.entries(tallies[c.id]?.mixed ?? {}).map(([other, n]) => ({ label: c.label, other, n })))
    .filter(m => m.n >= 2).sort((a, b) => b.n - a.n).slice(0, 6)
    .map(({ label, other, n }) => {
      const [says, letter] = other.split(' ');
      const what = !letter ? other : letter === label.toLowerCase() ? `its ${says}` : `the ${says} of ${letter}`;
      return `${label} with ${what}, ${n} times`;
    });
}

export default function ComponentMasteryGrid({ studentId, kind }: ComponentMasteryGridProps) {
  const [catalog, setCatalog] = useState<{ title: string; counted: string; outcome: string; components: ComponentInfo[] } | null>(null);
  const [mastery, setMastery] = useState<ComponentMasteryResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    setCatalog(null); setMastery(null);
    Promise.all([
      fetch(`/api/lumina/component-evidence?kind=${encodeURIComponent(kind)}`).then(r => (r.ok ? r.json() : null)),
      analyticsApi.getComponentMastery(studentId, kind),
    ]).then(([c, m]) => {
      if (cancelled || !c || !Array.isArray(c.components)) return;
      setCatalog({ title: c.title, counted: c.counted ?? 'counted', outcome: c.outcome ?? 'correct', components: c.components });
      setMastery(m);
    }).catch(() => { /* quiet: the rest of the profile works without this card */ });
    return () => { cancelled = true; };
  }, [studentId, kind]);

  const rows = useMemo(() => {
    if (!catalog || !mastery) return [];
    return gridRows(catalog.components, mastery.components, CATCH_ALL);
  }, [catalog, mastery]);

  if (!catalog || !mastery) return null;
  const observed = catalog.components.map(c => cellTally(c, mastery.components)).filter((t): t is NonNullable<typeof t> => !!t);
  if (!observed.length) return null;
  const mixed = mixUps(catalog.components, mastery.components);
  const total = observed.reduce((n, t) => n + t.attempts, 0);

  return (
    <LuminaCard topAccent="emerald">
      <LuminaCardContent className="pt-6 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <LuminaSectionLabel accent="emerald">{catalog.title}</LuminaSectionLabel>
          <LuminaBadge accent="emerald">{observed.length} seen</LuminaBadge>
          <span className="text-xs text-slate-400">{total.toLocaleString()} {catalog.counted}</span>
        </div>
        <div className="space-y-3">
          {rows.map(row => (
            <div key={row.group} className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3">
              <span className="w-44 shrink-0 pt-2 text-xs uppercase tracking-wide text-slate-500">{row.group}</span>
              <div className="flex flex-wrap gap-1.5">
                {row.cells.map(c => {
                  const tally = cellTally(c, mastery.components);
                  const state = cellState(tally);
                  return (
                    <div key={c.id} data-component={c.id} data-state={state}
                      title={`${c.label}${c.detail ? ` as in ${c.detail}` : ''}: ${tally ? `${tally.correct} of ${tally.attempts} ${catalog.outcome}` : 'not seen yet'}`}
                      className={`flex h-12 min-w-12 flex-col items-center justify-center whitespace-nowrap rounded-lg border px-2 ${CELL_CLASS[state]}`}>
                      <span className="text-sm font-semibold leading-none">{c.label}</span>
                      <span className="mt-1 text-[10px] leading-none opacity-70">
                        {tally ? `${tally.correct}/${tally.attempts}` : c.detail}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        {mixed.length > 0 && <p className="text-sm text-slate-300" data-mix-ups="">Mixed up: {mixed.join('; ')}.</p>}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
          {LEGEND.map(([state, text]) => (
            <span key={state} className="flex items-center gap-1.5">
              <span className={`inline-block h-3 w-3 rounded border ${CELL_CLASS[state]}`} />{text}
            </span>
          ))}
        </div>
      </LuminaCardContent>
    </LuminaCard>
  );
}
