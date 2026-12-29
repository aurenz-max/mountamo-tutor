'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LuminaAIOverride, LuminaAIProvider, type ActivityNote } from '@/contexts/LuminaAIContext';
import { EvaluationProvider } from '../evaluation/contexts/EvaluationContext';
import { ExhibitProvider } from '../contexts/ExhibitContext';
import { LessonWorkspaceProvider } from '../components/live-activity/LessonWorkspace';
import { sayableSounds } from '../primitives/visual-primitives/literacy/letterSoundLinkDomain';
import { hearLine } from '../service/director/praise';
import { TutorSession } from '../components/director/TutorSession';
import type { ExhibitData } from '../types';
import { buildCompleteExhibitFromManifestStreaming } from '../service/lessonApi';
import { buildPlayDayBrief, buildPlayDayManifest } from '../service/manifest/preschool-play/play-day-manifest';
import { getPlayDay } from '../service/manifest/preschool-play/playDays';

/**
 * Dev-only lab for the tutor session: a saved lesson in the real session screen, with the real lesson director and
 * picture finder, and a stand-in for Pip's voice. Her lines show as captions and "play" for as long as she would take
 * to say them; nothing reaches the voice model. A box stands in for the child's voice.
 * `?lesson=excavator` loads qa/director/excavator-package.json through /api/lumina/lab/lesson. `?day=play-lost-hat` builds that
 * preschool play day as the app does (its canvases are written already, so no model is called for them).
 */
export default function TutorSessionLab() {
  const [exhibit, setExhibit] = useState<ExhibitData | null>(null);
  const [status, setStatus] = useState('');
  const [grade, setGrade] = useState('kindergarten');
  React.useEffect(() => {
    const day = getPlayDay(new URLSearchParams(window.location.search).get('day') ?? undefined);
    if (day) {
      setGrade('preschool');
      const brief = buildPlayDayBrief(day, []);
      buildCompleteExhibitFromManifestStreaming(buildPlayDayManifest(day, { held: [] }), brief).then(setExhibit, e => setStatus(String(e)));
      return;
    }
    const name = new URLSearchParams(window.location.search).get('lesson') || 'excavator';
    fetch(`/api/lumina/lab/lesson?name=${encodeURIComponent(name)}`).then(r => r.json()).then(r => {
      if (r.exhibit) setExhibit(r.exhibit); else setStatus(r.error ?? 'No lesson');
    }, e => setStatus(String(e)));
  }, []);
  if (!exhibit) return <p className="p-8 text-slate-300">{status || 'Loading the lesson…'}</p>;
  return (
    <LuminaAIProvider>
      <EvaluationProvider sessionId="lab" exhibitId={exhibit.topic} topic={exhibit.topic} gradeLevel={grade} localOnly>
        <ExhibitProvider topic={exhibit.topic} objectives={exhibit.introBriefing?.objectives || []} manifestItems={exhibit.manifest?.layout || []} sections={exhibit.orderedComponents}>
          <LessonWorkspaceProvider exhibit={exhibit} voice={StandInVoice}>
            <TutorSession sections={exhibit.orderedComponents || []} topic={exhibit.topic} gradeLevel={grade} />
          </LessonWorkspaceProvider>
        </ExhibitProvider>
      </EvaluationProvider>
    </LuminaAIProvider>
  );
}

/** Pip's voice, stood in: each line shows as a caption and plays for about a third of a second a word. */
export function StandInVoice({ onActivityEvent, children }: { onActivityEvent?: (event: Record<string, unknown>) => void; children: React.ReactNode }) {
  // The runtime's transport hears a line begin and end, as it does from the Live session.
  const heard = useRef(onActivityEvent); heard.current = onActivityEvent;
  useEffect(() => { heard.current?.({ type: 'session_ready' }); }, []);
  const [playing, setPlaying] = useState(false);
  const [captions, setCaptions] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const queue = useRef<string[]>([]);
  const busy = useRef(false);
  const cut = useRef<(() => void) | null>(null);
  const listeners = useRef(new Set<(t: string) => void>());
  // Activities' notes reach the session as in the app: a line with its own words is said, anything else is a note.
  const noteListeners = useRef(new Set<(n: ActivityNote) => void>());
  const subscribeActivityNotes = useCallback((l: (n: ActivityNote) => void) => { noteListeners.current.add(l); return () => { noteListeners.current.delete(l); }; }, []);
  const passNote = useCallback((n: ActivityNote) => noteListeners.current.forEach(l => l(n)), []);
  const [typed, setTyped] = useState('');
  // The whole conversation as the real session keeps it: her words, the child's, and what the app sent (`host`). Without the last two the
  // lab could not show the app answering its own lines (Chris's run, 2026-12-29).
  const [conversation, setConversation] = useState<{ role: 'user' | 'assistant'; content: string; timestamp: number; streamId?: number; isAudio?: boolean; transcriptFinished?: boolean; host?: boolean }[]>([]);
  const stream = useRef(0);
  const childSays = (text: string) => {
    heard.current?.({ type: 'runtime_learner_text', text, finished: true });
    listeners.current.forEach(l => l(text));
    setConversation(c => [...c, { role: 'user', content: text, timestamp: Date.now(), isAudio: true, streamId: ++stream.current, transcriptFinished: true }]);
  };

  const playNext = useCallback(() => {
    const next = queue.current.shift();
    if (!next) { busy.current = false; return; }
    const line = sayableSounds(next);
    busy.current = true;
    setTimeout(() => {
      setPlaying(true);
      heard.current?.({ type: 'runtime_turn_output', text: line });
      setCaptions(c => [...c, line].slice(-12));
      setConversation(c => [...c, { role: 'assistant', content: line, timestamp: Date.now() }]);
      const ms = Math.max(1200, line.split(/\s+/).length * 330);
      let ended = false;
      const end = () => { if (ended) return; ended = true; cut.current = null; setPlaying(false); heard.current?.({ type: 'runtime_turn_end', audioPending: false }); setTimeout(playNext, 300); };
      cut.current = end;
      setTimeout(end, ms);
    }, 400);
  }, []);

  const value = useMemo(() => ({
    isConnected: true,
    // The lab stands in for a directed session: activities show their tutor frames.
    directed: true,
    sessionMode: 'lesson' as const,
    isAudioPlaying: playing,
    // Her lines, so what shows them (the panel beside Pip) shows them here too.
    conversation,
    subscribeActivityNotes,
    updateContext: () => {},
    sendText: (text: string, options?: { say?: string; from?: string; interrupt?: boolean; silent?: boolean }) => {
      if (!options?.silent) setConversation(c => [...c, { role: 'user', content: text, timestamp: Date.now(), host: true }]);
      const line = options?.say ?? hearLine(text);
      if (!line) { passNote({ text, from: options?.from }); return; }
      if (options?.from) passNote({ text: line, from: options.from, said: true });
      // A line that cuts in drops what is waiting and ends the one being said.
      if (options?.interrupt) { queue.current = []; cut.current?.(); }
      queue.current.push(line);
      if (!busy.current) playNext();
    },
    sendActivityMessage: (m: Record<string, unknown>) => {
      if (m.type === 'text' && typeof m.content === 'string') { if (typeof m.say === 'string') { if (m.interrupt) { queue.current = []; cut.current?.(); } console.log('[director]', JSON.stringify({ event: 'beta-say', line: m.say, from: 'runtime' })); queue.current.push(m.say); if (!busy.current) playNext(); } else if (m.source !== 'dialogue_open_assignment') passNote({ text: m.content }); }
      if (m.type === 'dialogue_observation' && m.status !== 'observing') console.log('[director]', JSON.stringify({ event: 'judge', status: m.status, verdict: m.verdict, transition: m.transition, reason: m.reason, why: m.runtimeReason }));
      if (m.type === 'director_event') console.log('[director]', JSON.stringify(m));
    },
    subscribeLearnerWords: (l: (t: string) => void) => { listeners.current.add(l); return () => { listeners.current.delete(l); }; },
    switchPrimitive: (ctx: { instance_id?: string }) => setActive(ctx?.instance_id ?? null),
    activePrimitiveId: active,
  }), [playing, conversation, playNext, active, passNote, subscribeActivityNotes]);

  return (
    <LuminaAIOverride value={value as never}>
      {children}
      <div className="fixed bottom-4 left-4 z-[70] w-80 rounded-2xl border border-white/10 bg-slate-900/90 p-3 text-sm text-slate-200" data-lab-captions>
        <p className="mb-1 text-xs uppercase tracking-widest text-slate-500">Pip (stand-in voice) {playing ? '· talking' : ''}</p>
        {captions.slice(-4).map((c, i) => <p key={i} className={i === Math.min(3, captions.length - 1) ? 'text-cyan-100' : 'text-slate-400'}>{c}</p>)}
        <form className="mt-2 flex gap-2" onSubmit={e => { e.preventDefault(); if (typed.trim()) { childSays(typed.trim()); setTyped(''); } }}>
          <input value={typed} onChange={e => setTyped(e.target.value)} placeholder="The child says…" data-lab-say
            className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950 px-2 py-1 text-slate-100" />
        </form>
      </div>
    </LuminaAIOverride>
  );
}
