'use client';

/**
 * The lesson's opening screen (rebuilt 2026-10-11; contract docs/contracts/curator-brief.md).
 *
 * One screen, picture first: a generated picture of where the hook happens, three short captions
 * (the hook, the big idea, what the learner will do), a strip of the lesson steps, two or three
 * "I wonder" choices and a Start button. Nothing is graded.
 *
 * It runs only on the teaching workspace (its wiring is `curatorBrief.card.ts` + `curatorBrief.boss.ts`,
 * an ungraded card): the tutor receives the captions as scene facts and, because a bound surface owns
 * the lesson opening, the greeting and the hook are one turn. An unbound mount shows the shared
 * "needs the tutor" card (the legacy read-aloud channel was retired 2026-10-26).
 *
 * The picture sets the scene only. Image models get counts, orders and aligned rows wrong, so the
 * prompt forbids them (`hookPicture`), and the screen never waits on it.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ChevronRight, Lightbulb, Play, Sparkles, Target } from 'lucide-react';
import type { IntroBriefingData, IntroData } from '../types';
import { SoundManager } from '../utils/SoundManager';
import { resolveHookVisual } from '../utils/hookVisual';
import { drawPicture } from '../service/lessonApi';
import { hookPicture } from '../service/curator-brief/briefOpening';
import type { PictureRequest } from '../service/pictures/look';
import { PipDock, PipWorkspace, useRunnerPip } from '../pip/WorkspacePip';
import { withWorkspaceOnly } from '../components/live-activity/runtime/withTeachingWorkspace';
import { useTeachingSurface } from '../components/live-activity/runtime/useTeachingSurface';
import { BRIEF_START_EVENT, BRIEF_WONDER_EVENT, briefCaptions, briefSteps, briefWonders, isPreReaderGrade, teachingScene, WONDER_ACCENTS, type PictureState }
  from './curatorBriefWorkspace';
import {
  LuminaBadge, LuminaButton, LuminaCard, LuminaPanel,
  accentSoftBg, accentSoftBorder, accentText, type LuminaAccent,
  LuminaDrawn,
} from '../ui';
import { drawnSet } from '../things/things';

interface CuratorBriefProps {
  data: IntroBriefingData | IntroData;
  className?: string;
  runtimeEvalMode?: string;
  runtimePlanItemId?: string;
}

// Older payloads carry only a hook string and objective strings (contract R9).
const convertToIntroBriefing = (data: IntroData, topic: string = 'Learning Topic'): IntroBriefingData => ({
  primitive: 'intro_briefing',
  topic,
  subject: 'General',
  gradeLevel: 'Elementary',
  estimatedTime: '15-20 minutes',
  hook: { type: 'scenario', content: data.hook, visual: '📚' },
  bigIdea: {
    statement: 'Understanding this concept will help you grow as a learner.',
    whyItMatters: 'This topic connects to many areas of learning and helps build important skills.',
  },
  objectives: data.objectives.map((obj, idx) => ({ id: `obj${idx + 1}`, text: obj, verb: 'explain', icon: 'message' })),
  prerequisites: {
    shouldKnow: ['Basic concepts from previous lessons'],
    quickCheck: { question: 'Are you ready to learn something new?', answer: 'Yes!', hint: 'Think about what you already know.' },
  },
  roadmap: [
    { phase: 'Explore', description: 'Discover the basics', activities: ['Introduction'] },
    { phase: 'Learn', description: 'Understand the details', activities: ['Examples'] },
    { phase: 'Apply', description: 'Use what you learned', activities: ['Practice'] },
  ],
  connections: { buildingFrom: [], leadingTo: [], realWorld: [] },
  mindset: { encouragement: 'You can learn this!', growthTip: 'Ask questions as you go.' },
});

const isIntroBriefingData = (data: IntroBriefingData | IntroData): data is IntroBriefingData => 'mindset' in data;

const CAPTION_ROWS = [
  { id: 'hook', accent: 'amber', Icon: Sparkles },
  { id: 'bigIdea', accent: 'purple', Icon: Lightbulb },
  { id: 'today', accent: 'cyan', Icon: Target },
] as const;

const pictures = new Map<string, Promise<string | null>>();
const hookImage = (request: PictureRequest): Promise<string | null> => {
  const key = request.show;
  let drawn = pictures.get(key);
  if (!drawn) {
    drawn = drawPicture(request).then(url => url || null);
    // A failed draw may be retried by the next mount.
    drawn.then(url => { if (!url) pictures.delete(key); }, () => pictures.delete(key));
    pictures.set(key, drawn);
  }
  return drawn;
};

const CuratorBriefSurface: React.FC<CuratorBriefProps> = ({ data, className = '', runtimePlanItemId }) => {
  const brief = useMemo(() => (isIntroBriefingData(data) ? data : convertToIntroBriefing(data)), [data]);
  const raw = data as unknown as Record<string, unknown>;
  const instanceId = String(raw.instanceId || raw.__instanceId || 'curator-brief');
  const objectiveId = typeof raw.objectiveId === 'string' ? raw.objectiveId : undefined;
  const preReader = isPreReaderGrade(brief.gradeLevel);
  const captions = briefCaptions(brief);
  const wonders = briefWonders(brief);
  const steps = briefSteps(brief);
  const realWorld = brief.connections?.realWorld?.[0];

  const [image, setImage] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [started, setStarted] = useState(false);
  const [marked, setMarked] = useState<string[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);

  // What the runtime reads: refs, so a tutor action or a tap is in the packet as soon as it commits.
  const picture: PictureState = image ? 'drawn' : drawing ? 'drawing' : 'none';
  const pictureRef = useRef(picture); pictureRef.current = picture;
  const pickedRef = useRef(picked); pickedRef.current = picked;
  const startedRef = useRef(started); startedRef.current = started;
  const markedRef = useRef(marked); markedRef.current = marked;

  const surface = useTeachingSurface({
    instanceId, primitiveId: 'curator-brief', objectiveId, planItemId: runtimePlanItemId,
    scene: () => ({ ...teachingScene(brief, { picture: pictureRef.current, picked: pickedRef.current, started: startedRef.current }),
      marked: markedRef.current, finished: startedRef.current }),
    show: ids => { markedRef.current = ids; setMarked(ids); },
  });
  useLayoutEffect(() => { surface.publish(); });

  // The picture draws itself in the background; the screen never waits on it. Keyed on the prompt
  // text, not the brief object: a parent re-render hands a new `data` object, and keying on it
  // redrew a different picture each time. The cache keeps one picture per prompt across remounts.
  const hookRequest = useMemo(() => hookPicture(brief), [brief]);
  useEffect(() => {
    if (!hookRequest) return;
    let alive = true;
    setDrawing(true);
    hookImage(hookRequest)
      .then(url => { if (alive && url) setImage(url); })
      .catch(() => {})
      .finally(() => { if (alive) setDrawing(false); });
    return () => { alive = false; };
  }, [hookRequest]);

  const ringed = (id: string) => marked.includes(id)
    ? { 'data-tutor-ring': id, className: 'ring-2 ring-amber-300/70 ring-offset-2 ring-offset-slate-950' } : { className: '' };

  const pick = (i: number) => {
    if (startedRef.current || pickedRef.current === i) return;
    SoundManager.select();
    pickedRef.current = i;
    setPicked(i);
    // A pre-reader cannot read what they tapped: the tutor hears it as host facts.
    surface.learnerOpened(`"I wonder" choice ${i + 1}, which says: ${wonders[i].text}`);
    window.dispatchEvent(new CustomEvent(BRIEF_WONDER_EVENT, { detail: { instanceId, index: i, text: wonders[i].text } }));
  };

  const start = () => {
    if (startedRef.current) return;
    SoundManager.pop();
    startedRef.current = true;
    setStarted(true);
    surface.finish();
    window.dispatchEvent(new CustomEvent(BRIEF_START_EVENT, { detail: { instanceId } }));
    // Scroll layout: bring the first activity into view. The K stage advances on the event instead.
    const section = rootRef.current?.closest('[data-primitive-instance-id]');
    let next = section?.nextElementSibling ?? null;
    while (next && !next.matches('[data-primitive-instance-id]')) next = next.nextElementSibling;
    next?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };

  useRunnerPip({ instanceId, itemId: started ? null : 'brief', running: !started, solved: started });

  const pictureRing = ringed('picture');

  return (
    <div ref={rootRef} className={`w-full text-slate-100 ${className}`} data-brief-reader={preReader ? 'pre' : 'reader'}>
      <LuminaCard className="mx-auto max-w-4xl overflow-hidden p-0">
        {/* Picture first. A placeholder (the hook's glyph) holds the space until it arrives. */}
        <div data-pip-object="picture" data-picture={picture} {...pictureRing}
          className={`relative aspect-video w-full overflow-hidden bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 ${pictureRing.className}`}>
          {image ? (
            <img src={image} alt="" className="h-full w-full object-cover animate-fade-in" />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3">
              <span className="text-7xl leading-none" aria-hidden="true">{resolveHookVisual(brief.hook.visual, brief.hook.type)}</span>
              {drawing && <span className="h-1 w-24 animate-pulse rounded-full bg-white/20" aria-label="Drawing the picture" />}
            </div>
          )}
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          {!preReader && (
            <div className="flex flex-wrap items-center gap-2">
              <LuminaBadge accent="indigo">{brief.subject}</LuminaBadge>
              <LuminaBadge accent="blue">{brief.gradeLevel}</LuminaBadge>
              {brief.estimatedTime && <LuminaBadge accent="teal">{brief.estimatedTime}</LuminaBadge>}
              {brief.preparedFor && <LuminaBadge accent="purple">Prepared for {brief.preparedFor}</LuminaBadge>}
            </div>
          )}

          {/* Pip comes from the workspace runner (`pip/WorkspacePip.tsx`): the dock above, the captions and choices as its region. */}
          {!started && <PipDock />}

          <PipWorkspace className="space-y-5">
            {/* Three captions, the tutor's three beats. A pre-reader hears them; the text stays small. */}
            <div className="space-y-2">
              {CAPTION_ROWS.map(({ id, accent, Icon }) => {
                const ring = ringed(id);
                return (
                  <LuminaPanel key={id} accent={accent} data-pip-object={id} {...ring}
                    className={`flex items-start gap-3 ${ring.className}`}>
                    <Icon size={preReader ? 18 : 20} className={`mt-0.5 flex-shrink-0 ${accentText[accent]}`} aria-hidden="true" />
                    <p className={preReader ? 'text-sm text-slate-300' : 'text-base leading-relaxed text-slate-100'}>
                      {captions[id]}
                    </p>
                  </LuminaPanel>
                );
              })}
            </div>

            {steps.length > 0 && (() => {
              const ring = ringed('steps');
              return (
                <div data-pip-object="steps" {...ring} className={`flex flex-wrap items-center gap-1.5 rounded-lg ${ring.className}`}>
                  {steps.map((s, i) => (
                    <React.Fragment key={`${s.phase}-${i}`}>
                      {i > 0 && <ChevronRight size={14} className="text-slate-600" aria-hidden="true" />}
                      <LuminaBadge accent="cyan">{i + 1} {preReader ? '' : s.phase}</LuminaBadge>
                    </React.Fragment>
                  ))}
                </div>
              );
            })()}

            {wonders.length > 0 && (
              <div className="space-y-2">
                {!preReader && <p className="text-xs uppercase tracking-widest text-slate-400">I wonder...</p>}
                <div className={`grid gap-3 ${wonders.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
                  {wonders.map((w, i) => {
                    const accent: LuminaAccent = WONDER_ACCENTS[i];
                    const ring = ringed(`wonder-${i}`);
                    const selected = picked === i;
                    return (
                      <button key={i} type="button" data-pip-object={`wonder-${i}`} {...ring}
                        aria-pressed={selected} aria-label={w.text} disabled={started} onClick={() => pick(i)}
                        className={`flex flex-col items-center gap-2 rounded-xl border p-4 text-center transition-all ${
                          selected ? `${accentSoftBg[accent]} ${accentSoftBorder[accent]} scale-[1.02]`
                            : `bg-white/5 ${accentSoftBorder[accent]} hover:bg-white/10`} disabled:opacity-60 ${ring.className}`}>
                        <span className={preReader ? 'text-5xl leading-none' : 'text-3xl leading-none'} aria-hidden="true"><LuminaDrawn set={drawnSet(wonders.map(x => x.emoji))} emoji={w.emoji} grow={1.3} /></span>
                        <span className={preReader ? 'text-xs text-slate-400' : `text-sm ${selected ? accentText[accent] : 'text-slate-200'}`}>{w.text}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </PipWorkspace>

          {/* At most one line of the connections; the rest stays in the data. */}
          {!preReader && realWorld && (
            <p className="text-sm text-slate-400">In real life: {realWorld}</p>
          )}

          <div className="flex flex-col items-center gap-3 pt-1">
            {started ? (
              <LuminaBadge accent="emerald" className="gap-1.5 px-3 py-1.5 text-sm">
                <CheckCircle2 size={16} aria-hidden="true" /> Lesson started
              </LuminaBadge>
            ) : (
              <LuminaButton tone="primary" onClick={start} aria-label="Start"
                className={preReader ? 'h-20 w-20 rounded-full p-0' : 'gap-2 rounded-xl px-10 py-3 text-base'}>
                <Play size={preReader ? 34 : 18} aria-hidden="true" />
                {!preReader && 'Start'}
              </LuminaButton>
            )}
          </div>
        </div>
      </LuminaCard>
    </div>
  );
};

// Runs only on the teaching workspace; an unbound mount shows the "needs the tutor" card.
export const CuratorBrief = withWorkspaceOnly<CuratorBriefProps>('curator-brief', CuratorBriefSurface,
  props => ('topic' in props.data ? props.data.topic : undefined));

export default CuratorBrief;
