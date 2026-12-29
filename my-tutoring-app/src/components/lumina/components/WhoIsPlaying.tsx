'use client';

/**
 * Who is playing? One login, several children: a tap switches to that child's own record, so their next play day, their
 * results and their notes are never the other's. A child is a name and the level their play days start from; the order
 * of the days after that is the same for everyone.
 */
import React, { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { LuminaButton, LuminaCard, LuminaCardContent, LuminaInput } from '../ui';
import { useStudent } from '../contexts/StudentContext';
import type { Child, ChildDetails } from '../service/children';
import type { PlayTier } from '../service/manifest/preschool-play/playCanvases';
import { PLAY_DAYS } from '../service/manifest/preschool-play/playDays';
import type { Reads } from '../service/learner/profile';

const STARTS: Array<{ start: PlayTier; label: string }> = [
  { start: 'age-3', label: 'Age 3' },
  { start: 'age-4', label: 'Age 4' },
  { start: 'ready-for-k', label: 'Age 5' },
  { start: 'kindergarten', label: 'Kindergarten reading' },
];
// What print the child reads. A grown-up's pick wins over the grade and over what the records say; "Let Lumina tell" leaves it
// to those. Lessons print nothing a child below "Reads" cannot read (`service/learner/`).
const READING: Array<{ reads: Reads | null; label: string }> = [
  { reads: null, label: 'Let Lumina tell' },
  { reads: 'not yet', label: 'Not yet' },
  { reads: 'letters', label: 'Some letters' },
  { reads: 'some words', label: 'Some short words' },
  { reads: 'reads', label: 'Reads' },
];

const firstDayOf = (start: PlayTier) => PLAY_DAYS.findIndex(d => d.tier === start) + 1;

export const childName = (child: Child): string => child.name ?? 'My first child';

const ChildForm: React.FC<{ child?: Child; onSave: (details: ChildDetails) => Promise<void>; onClose: () => void }> = ({ child, onSave, onClose }) => {
  const [name, setName] = useState(child?.name ?? '');
  const [start, setStart] = useState<PlayTier>(child?.play_start ?? 'age-3');
  const [reads, setReads] = useState<Reads | null>(child?.reads ?? null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    setFailed(false);
    try {
      await onSave({ name: name.trim(), play_start: start, reads });
      onClose();
    } catch {
      setFailed(true);
      setSaving(false);
    }
  };
  return (
    <LuminaCard className="mx-auto max-w-md text-left">
      <LuminaCardContent className="pt-6">
        <form onSubmit={submit} className="space-y-4">
          <label className="block space-y-1 text-sm text-slate-300">
            <span>First name</span>
            <LuminaInput value={name} onChange={e => setName(e.target.value)} maxLength={40} autoFocus className="w-full" />
          </label>
          <fieldset className="space-y-2">
            <legend className="text-sm text-slate-300">Play days start at</legend>
            <div className="flex flex-wrap gap-2">
              {STARTS.map(s => (
                <LuminaButton key={s.start} type="button" tone={start === s.start ? 'primary' : 'ghost'} aria-pressed={start === s.start} onClick={() => setStart(s.start)}>
                  {s.label} <span className="text-xs opacity-70">day {firstDayOf(s.start)}</span>
                </LuminaButton>
              ))}
            </div>
          </fieldset>
          <fieldset className="space-y-2" data-child-reads="">
            <legend className="text-sm text-slate-300">Reads print</legend>
            <div className="flex flex-wrap gap-2">
              {READING.map(r => (
                <LuminaButton key={r.label} type="button" tone={reads === r.reads ? 'primary' : 'ghost'} aria-pressed={reads === r.reads} onClick={() => setReads(r.reads)}>
                  {r.label}
                </LuminaButton>
              ))}
            </div>
          </fieldset>
          {failed && <p role="alert" className="text-sm text-rose-300">That did not save. Check that Lumina is running, then try again.</p>}
          <div className="flex gap-2">
            <LuminaButton type="submit" tone="primary" disabled={!name.trim() || saving}>{saving ? 'Saving…' : 'Save'}</LuminaButton>
            <LuminaButton type="button" tone="subtle" onClick={onClose}>Cancel</LuminaButton>
          </div>
        </form>
      </LuminaCardContent>
    </LuminaCard>
  );
};

/** The picker. Nothing when signed out, dev-pinned, or when the children could not be loaded. */
export const WhoIsPlaying: React.FC = () => {
  const { child, children, choose, add, update } = useStudent();
  const [form, setForm] = useState<'add' | 'edit' | null>(null);
  if (!children.length) return null;
  if (form) {
    const editing = form === 'edit' && child ? child : undefined;
    return <ChildForm child={editing} onSave={details => (editing ? update(editing, details) : add(details))} onClose={() => setForm(null)} />;
  }
  return (
    <div className="space-y-2" data-who-is-playing="">
      <p className="text-sm text-slate-400">Who&apos;s playing?</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {children.map(c => {
          const on = c.student_id === child?.student_id;
          return (
            <LuminaButton key={c.student_id} tone={on ? 'primary' : 'ghost'} aria-pressed={on} onClick={() => choose(c)} className="h-auto rounded-full px-5 py-2.5 text-base">
              {childName(c)}
            </LuminaButton>
          );
        })}
        {child && <LuminaButton tone="subtle" onClick={() => setForm('edit')} aria-label={`Change ${childName(child)}`} className="rounded-full px-3"><Pencil className="h-4 w-4" /></LuminaButton>}
        <LuminaButton tone="subtle" onClick={() => setForm('add')} className="rounded-full"><Plus className="mr-1 h-4 w-4" />Add a child</LuminaButton>
      </div>
    </div>
  );
};
