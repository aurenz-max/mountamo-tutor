'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { LuminaAIOverride, LuminaAIProvider } from '@/contexts/LuminaAIContext';
import { EvaluationProvider } from '../evaluation/contexts/EvaluationContext';
import { ExhibitProvider } from '../contexts/ExhibitContext';
import { LessonWorkspaceProvider } from '../components/live-activity/LessonWorkspace';
import { TutorSession } from '../components/director/TutorSession';
import type { ExhibitData } from '../types';

/**
 * Dev-only lab for the tutor session: a saved lesson in the real session screen, with the real lesson director and
 * picture finder, and a stand-in for Pip's voice. Her lines show as captions and "play" for as long as she would take
 * to say them; nothing reaches the voice model. A box stands in for the child's voice.
 * `?lesson=excavator` loads qa/director/excavator-package.json through /api/lumina/lab/lesson.
 */
export default function TutorSessionLab() {
  const [exhibit, setExhibit] = useState<ExhibitData | null>(null);
  const [status, setStatus] = useState('');
  React.useEffect(() => {
    const name = new URLSearchParams(window.location.search).get('lesson') || 'excavator';
    fetch(`/api/lumina/lab/lesson?name=${encodeURIComponent(name)}`).then(r => r.json()).then(r => {
      if (r.exhibit) setExhibit(r.exhibit); else setStatus(r.error ?? 'No lesson');
    }, e => setStatus(String(e)));
  }, []);
  if (!exhibit) return <p className="p-8 text-slate-300">{status || 'Loading the lesson…'}</p>;
  return (
    <LuminaAIProvider>
      <EvaluationProvider sessionId="lab" exhibitId={exhibit.topic} topic={exhibit.topic} gradeLevel="kindergarten" localOnly>
        <ExhibitProvider objectives={exhibit.introBriefing?.objectives || []} manifestItems={exhibit.manifest?.layout || []} sections={exhibit.orderedComponents}>
          <LessonWorkspaceProvider exhibit={exhibit}>
            <StandInVoice>
              <TutorSession sections={exhibit.orderedComponents || []} topic={exhibit.topic} gradeLevel="kindergarten" />
            </StandInVoice>
          </LessonWorkspaceProvider>
        </ExhibitProvider>
      </EvaluationProvider>
    </LuminaAIProvider>
  );
}

/** Pip's voice, stood in: each line shows as a caption and plays for about a third of a second a word. */
export function StandInVoice({ children }: { children: React.ReactNode }) {
  const [playing, setPlaying] = useState(false);
  const [captions, setCaptions] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const queue = useRef<string[]>([]);
  const busy = useRef(false);
  const listeners = useRef(new Set<(t: string) => void>());
  const [typed, setTyped] = useState('');

  const playNext = useCallback(() => {
    const line = queue.current.shift();
    if (!line) { busy.current = false; return; }
    busy.current = true;
    setTimeout(() => {
      setPlaying(true);
      setCaptions(c => [...c, line].slice(-12));
      const ms = Math.max(1200, line.split(/\s+/).length * 330);
      setTimeout(() => { setPlaying(false); setTimeout(playNext, 300); }, ms);
    }, 400);
  }, []);

  const value = useMemo(() => ({
    isConnected: true,
    // The lab stands in for a directed session: activities show their tutor frames.
    directed: true,
    sessionMode: 'lesson' as const,
    isAudioPlaying: playing,
    sendText: (_text: string, options?: { say?: string }) => {
      if (!options?.say) return;
      queue.current.push(options.say);
      if (!busy.current) playNext();
    },
    sendActivityMessage: (m: Record<string, unknown>) => { if (m.type === 'director_event') console.log('[director]', JSON.stringify(m)); },
    subscribeLearnerWords: (l: (t: string) => void) => { listeners.current.add(l); return () => { listeners.current.delete(l); }; },
    switchPrimitive: (ctx: { instance_id?: string }) => setActive(ctx?.instance_id ?? null),
    activePrimitiveId: active,
  }), [playing, playNext, active]);

  return (
    <LuminaAIOverride value={value as never}>
      {children}
      <div className="fixed bottom-4 left-4 z-[70] w-80 rounded-2xl border border-white/10 bg-slate-900/90 p-3 text-sm text-slate-200" data-lab-captions>
        <p className="mb-1 text-xs uppercase tracking-widest text-slate-500">Pip (stand-in voice) {playing ? '· talking' : ''}</p>
        {captions.slice(-4).map((c, i) => <p key={i} className={i === Math.min(3, captions.length - 1) ? 'text-cyan-100' : 'text-slate-400'}>{c}</p>)}
        <form className="mt-2 flex gap-2" onSubmit={e => { e.preventDefault(); if (typed.trim()) { listeners.current.forEach(l => l(typed.trim())); setTyped(''); } }}>
          <input value={typed} onChange={e => setTyped(e.target.value)} placeholder="The child says…" data-lab-say
            className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950 px-2 py-1 text-slate-100" />
        </form>
      </div>
    </LuminaAIOverride>
  );
}
