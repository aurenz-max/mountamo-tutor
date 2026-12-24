'use client';

/**
 * mission-planner at Kindergarten and Grade 1: the ungraded planning story (user ruling 10-16). Pick a place, pack, fly,
 * hear how long the trip takes in words. Nothing is scored or submitted, and it never mounts the graded workspace (the
 * boss's `validate` refuses a story grade), so it is not taught by the boss: its tutor voice is the scripted session's,
 * each message saying what to do. The graded planner (grades 2-5) is `MissionPlanner.tsx`, on its boss.
 */
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useLuminaAI } from '../../../hooks/useLuminaAI';
import { SoundManager } from '../../../utils/SoundManager';
import { useWorkspacePipSurface } from '../../../pip/useWorkspacePipSurface';
import { ReadMeButton } from '../../shared/ReadMeButton';
import {
  LuminaActionButton,
  LuminaAnswerChoice,
  LuminaCard,
  LuminaCardContent,
  LuminaCardHeader,
  LuminaCardTitle,
  LuminaFeedbackCard,
  LuminaPrompt,
  LuminaDrawn, LuminaDrawnSvg,
} from '../../../ui';
import { drawnSet } from '../../../things/things';
import { PLACE_COLOR, STORY_TRIP, storyPlaces, type Place, type StoryPlace } from './missionWorkspace';
import type { MissionPlannerData } from './MissionPlanner';

const BANDS = [[-0.62, 0.14], [-0.3, 0.2], [0.12, 0.12], [0.5, 0.2]];
const CRATERS = [[-0.4, -0.3, 0.22], [0.35, 0.3, 0.18], [0.1, -0.55, 0.12], [-0.2, 0.45, 0.14], [0.55, -0.2, 0.1]];
/** Half of Saturn's ring: the far half (1) goes behind the ball, the near half (0) in front. */
const ring = (c: number, r: number, far: 0 | 1) => `M${c - r * 1.36} ${c} A${r * 1.36} ${r * 0.36} 0 0 ${far} ${c + r * 1.36} ${c}`;

/** A place, always the same size (a bigger picture must not hint at a farther place). */
export function PlacePicture({ place, size = 56 }: { place: Place | StoryPlace; size?: number }) {
  const c = size / 2, r = size * 0.36, fill = PLACE_COLOR[place], id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" data-place={place}>
      {place === 'asteroids' ? (
        [[-10, -6, 5], [6, -9, 4], [9, 5, 6], [-6, 8, 4], [0, 0, 3], [-13, 4, 3]].map(([dx, dy, rr], i) => (
          <circle key={i} cx={c + dx} cy={c + dy} r={rr} fill={fill} stroke="#57534e" strokeWidth={0.8} />
        ))
      ) : (
        <>
          {/* A ball in sunlight from the upper left, so its far side falls into shade. */}
          <defs>
            <clipPath id={`${id}c`}><circle cx={c} cy={c} r={r} /></clipPath>
            <radialGradient id={`${id}s`} cx="0.34" cy="0.3" r="0.78">
              <stop offset="0" stopColor="#fff" stopOpacity={0.45} /><stop offset="0.4" stopColor="#fff" stopOpacity={0} />
              <stop offset="0.65" stopColor="#020617" stopOpacity={0.15} /><stop offset="1" stopColor="#020617" stopOpacity={0.75} />
            </radialGradient>
          </defs>
          {place === 'saturn' && <path d={ring(c, r, 1)} fill="none" stroke="#fde68a" strokeWidth={r * 0.2} opacity={0.75} />}
          <circle cx={c} cy={c} r={r} fill={fill} />
          <g clipPath={`url(#${id}c)`}>
            {place === 'saturn' && BANDS.map(([y, h]) => <rect key={y} x={c - r} y={c + y * r} width={2 * r} height={h * r} fill="#b08d3c" opacity={0.35} />)}
            {place === 'jupiter' && <>
              {BANDS.map(([y, h]) => <rect key={y} x={c - r} y={c + y * r} width={2 * r} height={h * r} fill="#8a4b22" opacity={0.6} />)}
              <ellipse cx={c + r * 0.35} cy={c + r * 0.36} rx={r * 0.24} ry={r * 0.14} fill="#c2410c" />
            </>}
            {place === 'mars' && <>
              <path d={`M${c - r} ${c + r * 0.1} q${r * 0.5} ${-r * 0.35} ${r} ${-r * 0.05} t${r} ${r * 0.05} v${r * 0.3} q${-r * 0.6} ${r * 0.2} ${-r} 0 t${-r} 0 z`} fill="#7f1d1d" opacity={0.5} />
              <ellipse cx={c} cy={c - r * 0.95} rx={r * 0.42} ry={r * 0.16} fill="#fff" opacity={0.85} />
            </>}
            {place === 'moon' && CRATERS.map(([x, y, s]) => <circle key={x} cx={c + x * r} cy={c + y * r} r={s * r} fill="#7c8799" opacity={0.7} />)}
          </g>
          <circle cx={c} cy={c} r={r} fill={`url(#${id}s)`} />
          {place === 'saturn' && <path d={ring(c, r, 0)} fill="none" stroke="#fde68a" strokeWidth={r * 0.2} />}
        </>
      )}
    </svg>
  );
}

type StoryStep = 'choose' | 'pack' | 'fly' | 'arrived';
/** Earth, where the ship starts. */
export function EarthPicture({ size }: { size: number }) {
  const c = size / 2, r = size * 0.36, id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <defs>
        <clipPath id={`${id}c`}><circle cx={c} cy={c} r={r} /></clipPath>
        <radialGradient id={`${id}s`} cx="0.34" cy="0.3" r="0.78"><stop offset="0.4" stopColor="#fff" stopOpacity={0.1} /><stop offset="1" stopColor="#020617" stopOpacity={0.7} /></radialGradient>
      </defs>
      <circle cx={c} cy={c} r={r} fill="#2563eb" stroke="#7dd3fc" strokeOpacity={0.6} />
      <g clipPath={`url(#${id}c)`}>
        <path d={`M${c - r * 0.8} ${c - r * 0.7} q${r * 0.7} ${-r * 0.3} ${r * 0.8} ${r * 0.15} q${-r * 0.1} ${r * 0.45} ${-r * 0.4} ${r * 0.5} q${r * 0.5} ${r * 0.3} ${r * 0.2} ${r * 0.9} q${-r * 0.5} ${-r * 0.2} ${-r * 0.45} ${-r * 0.8} z`} fill="#4d9a4a" />
        <path d={`M${c + r * 0.4} ${c - r * 0.5} q${r * 0.5} 0 ${r * 0.6} ${r * 0.4} v${r * 0.6} q${-r * 0.5} ${-r * 0.1} ${-r * 0.6} ${-r * 0.5} z`} fill="#4d9a4a" />
      </g>
      <circle cx={c} cy={c} r={r} fill={`url(#${id}s)`} />
    </svg>
  );
}
const STORY_PACK = [
  { id: 'food', icon: '🍎', name: 'Food' },
  { id: 'water', icon: '💧', name: 'Water' },
  { id: 'air', icon: '🫧', name: 'Air' },
] as const;
const STORY_SAY: Record<StoryStep, string> = {
  choose: 'Where shall our spaceship fly? Pick a place.',
  pack: 'Astronauts need food, water and air. Tap them to put them in the ship, then press Fly.',
  fly: 'Off we go!',
  arrived: 'We made it! Want to fly somewhere else?',
};
const packArt = drawnSet(STORY_PACK.map(s => s.icon));
const ship = drawnSet(['🚀']);
const STORY_NAME: Record<StoryPlace, string> = { moon: 'The Moon', mars: 'Mars', jupiter: 'Jupiter' };

export default function MissionStory({ data, className }: { data: MissionPlannerData; className?: string }) {
  const { title, gradeLevel, instanceId } = data;
  const places = useMemo<StoryPlace[]>(() => {
    const asked = (data.story?.places ?? []).filter((p): p is StoryPlace => p in STORY_TRIP);
    return asked.length >= 2 ? asked : storyPlaces(gradeLevel);
  }, [data.story?.places, gradeLevel]);
  const stableId = useRef(instanceId || `mission-planner-story-${Date.now()}`);
  const resolvedInstanceId = instanceId || stableId.current;
  const [step, setStep] = useState<StoryStep>('choose');
  const [place, setPlace] = useState<StoryPlace | null>(null);
  const [packed, setPacked] = useState<string[]>([]);
  const [flown, setFlown] = useState(false);

  const aiPrimitiveData = useMemo(() => ({
    title, gradeLevel: gradeLevel ?? 'K', mode: 'story (ungraded: nothing is right or wrong)',
    ask: `${STORY_SAY[step]} Places: ${places.map(p => STORY_NAME[p]).join(', ')}. Chosen: ${place ? STORY_NAME[place] : 'nothing yet'}.`,
  }), [title, gradeLevel, step, places, place]);
  const { sendText, isAudioPlaying, activePrimitiveId } = useLuminaAI({
    primitiveType: 'mission-planner', instanceId: resolvedInstanceId, primitiveData: aiPrimitiveData, gradeLevel: 'kindergarten',
  });
  const tell = (text: string) => sendText(text, { silent: true });

  const oriented = useRef(false);
  useEffect(() => {
    if (oriented.current) return;
    oriented.current = true;
    tell(`[MISSION_ORIENT] A pre-reader who cannot read any text opened a space-trip story: "${title}". They pick a place to `
      + `fly to (${places.map(p => STORY_NAME[p]).join(' or ')}). Nothing here is right or wrong and nothing is scored. Say what to do in child words.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The flight takes a moment on screen, then the arrival.
  useEffect(() => {
    if (step !== 'fly') return;
    const raf = requestAnimationFrame(() => setFlown(true));
    const t = setTimeout(() => {
      setStep('arrived');
      if (place) tell(`[MISSION_ARRIVED] The ship reached ${STORY_NAME[place]}. Say, without numbers: "${STORY_TRIP[place]}"`);
    }, 2600);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const choose = (p: StoryPlace) => {
    SoundManager.select();
    setPlace(p); setStep('pack');
    tell(`[MISSION_DESTINATION_SELECTED] The child picked ${STORY_NAME[p]}. Say its name and one thing about it they can picture. Any place is a fine choice.`);
  };
  const togglePack = (id: string) => { SoundManager.select(); setPacked(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id])); };
  const fly = () => { SoundManager.playCorrect(); setFlown(false); setStep('fly'); };
  const again = () => { setPlace(null); setPacked([]); setFlown(false); setStep('choose'); };

  const pip = useWorkspacePipSurface({
    instanceId: resolvedInstanceId,
    scopeId: 'story',
    label: 'The space trip story',
    solved: step === 'arrived',
    tutorSpeaking: isAudioPlaying && activePrimitiveId === resolvedInstanceId,
  });

  const farX = place === 'moon' ? 120 : place === 'mars' ? 220 : 290;
  return (
    <LuminaCard className={className}>
      <LuminaCardHeader>
        <LuminaCardTitle>{`🛸 ${title || 'Space Trip'}`}</LuminaCardTitle>
      </LuminaCardHeader>
      <LuminaCardContent className="space-y-4">
        <div className="flex items-center gap-3">
          <LuminaPrompt accent="cyan" className="flex-1">{STORY_SAY[step]}</LuminaPrompt>
          <ReadMeButton instruction={STORY_SAY[step]} ask="Then wait." speaking={isAudioPlaying}
            onAskTutor={m => sendText?.(m)} tag="[MISSION_READ_ALOUD]" className="flex-shrink-0" aria-label="Read it to me" />
        </div>
        {pip.store && <div {...pip.dock} />}
        <div {...pip.workspace} className="space-y-3" data-story-step={step}>
          {step === 'choose' && (
            <div className={`grid gap-2 ${places.length > 2 ? 'grid-cols-3' : 'grid-cols-2'}`}>
              {places.map(p => (
                <LuminaAnswerChoice key={p} aria-label={STORY_NAME[p]} state="idle" className="flex flex-col items-center gap-1 p-3" onClick={() => choose(p)}>
                  <PlacePicture place={p} size={64} />
                  <span className="text-sm font-semibold">{STORY_NAME[p]}</span>
                </LuminaAnswerChoice>
              ))}
            </div>
          )}
          {step === 'pack' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {STORY_PACK.map(s => (
                  <LuminaAnswerChoice key={s.id} aria-label={s.name} state={packed.includes(s.id) ? 'selected' : 'idle'}
                    className="flex flex-col items-center gap-1 p-3" onClick={() => togglePack(s.id)}>
                    <span aria-hidden="true" className="text-3xl"><LuminaDrawn set={packArt} emoji={s.icon} grow={1.4} /></span>
                    <span className="text-sm">{s.name}</span>
                  </LuminaAnswerChoice>
                ))}
              </div>
              <div className="flex justify-center">
                <LuminaActionButton action="next" onClick={fly}>🚀 Fly!</LuminaActionButton>
              </div>
            </div>
          )}
          {(step === 'fly' || step === 'arrived') && place && (
            <svg viewBox="0 0 320 120" className="block w-full rounded-xl bg-[#0b1026]" role="img" aria-label={`The ship flying to ${STORY_NAME[place]}`} data-story-flight>
              <g transform="translate(8 48)"><EarthPicture size={44} /></g>
              <g transform={`translate(${farX - 28} 42)`}><PlacePicture place={place} size={56} /></g>
              <path d={`M46 66 Q${(46 + farX) / 2} 18 ${farX - 22} 64`} fill="none" stroke="#94a3b8" strokeDasharray="4 4" />
              <g style={{ transition: 'transform 2.4s ease-in-out', transform: `translate(${flown ? farX - 28 : 52}px, ${flown ? 53 : 57}px)` }} data-ship>
                <LuminaDrawnSvg set={ship} emoji="🚀" x={0} y={0} size={20} grow={1.4} />
              </g>
              {STORY_PACK.filter(s => packed.includes(s.id)).map((s, i) => <LuminaDrawnSvg key={s.id} set={packArt} emoji={s.icon} x={14 + i * 18} y={108} size={11} grow={1.2} />)}
            </svg>
          )}
          {step === 'arrived' && place && (
            <div className="space-y-3">
              <LuminaFeedbackCard status="insight" label={`${STORY_NAME[place]}!`}>{STORY_TRIP[place]}</LuminaFeedbackCard>
              <div className="flex justify-center">
                <LuminaActionButton action="next" onClick={again}>Fly somewhere else</LuminaActionButton>
              </div>
            </div>
          )}
        </div>
      </LuminaCardContent>
    </LuminaCard>
  );
}
