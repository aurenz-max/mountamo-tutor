'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LuminaButton, LuminaFeedbackCard, LuminaPanel } from '../../../ui';
import { SoundManager } from '../../../utils/SoundManager';
import { isFairRampTest, measureRampTrial, type RampInvestigationChallenge, type RampInvestigationResult, type RampScenario, type RampTrial } from './rampChallenges';
import { pushBars, settingMarks, VARIABLE_NAME } from './rampLabLevers';

const surfaces = { none: 'Frictionless', low: 'Smooth', medium: 'Grippy', high: 'Rough' };

const WOOD = { light: '#d9a066', mid: '#a86b36', dark: '#3b2312' };

/** The bench at night: a plank ramp with its covering, and a wooden crate `travel` of the way up. Both sides look alike, so only the setup differs. */
function paintBench(ctx: CanvasRenderingContext2D, setup: RampScenario, angle: number, endX: number, endY: number, travel: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, 180);
  sky.addColorStop(0, '#0a1228'); sky.addColorStop(1, '#1b2f57');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 330, 180);
  ctx.fillStyle = 'rgba(226,240,255,0.5)';
  for (let i = 0; i < 16; i++) ctx.fillRect((i * 83 + 12) % 330, (i * 37 + 9) % 105, 1.5, 1.5);
  const bench = ctx.createLinearGradient(0, 180, 0, 220);
  bench.addColorStop(0, '#5a3a22'); bench.addColorStop(1, '#2c1b10');
  ctx.fillStyle = bench; ctx.fillRect(0, 180, 330, 40);

  // The side of the ramp: boards, darker toward the foot.
  const side = ctx.createLinearGradient(0, endY, 0, 180);
  side.addColorStop(0, WOOD.mid); side.addColorStop(1, '#6b4122');
  ctx.save(); ctx.beginPath(); ctx.moveTo(45, 180); ctx.lineTo(endX, endY); ctx.lineTo(endX, 180); ctx.closePath();
  ctx.fillStyle = side; ctx.fill(); ctx.clip();
  ctx.strokeStyle = 'rgba(59,35,18,0.55)'; ctx.lineWidth = 1.5;
  for (let y = 162; y > endY; y -= 18) { ctx.beginPath(); ctx.moveTo(45, y); ctx.lineTo(endX, y); ctx.stroke(); }
  ctx.restore();

  // The covering, along the slope: bare steel, smooth wood, rubber ribs, or rough grit.
  ctx.save(); ctx.translate(45, 180); ctx.rotate(-angle);
  const cover = { none: '#cbd5e1', low: '#f0c98f', medium: '#334155', high: '#8b7a5e' }[setup.frictionLevel];
  ctx.fillStyle = cover; ctx.fillRect(0, -2, 245, 6);
  if (setup.frictionLevel === 'medium') { ctx.fillStyle = '#94a3b8'; for (let x = 4; x < 245; x += 9) ctx.fillRect(x, -3, 3, 4); }
  if (setup.frictionLevel === 'high') { ctx.fillStyle = '#e8d3a5'; for (let x = 2; x < 245; x += 5) { ctx.beginPath(); ctx.arc(x, -1 - (x % 3), 1.7, 0, Math.PI * 2); ctx.fill(); } }

  ctx.translate(245 * travel, 0);
  ctx.fillStyle = WOOD.light; ctx.fillRect(0, -32, 32, 30);
  ctx.strokeStyle = WOOD.dark; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(4, -6); ctx.lineTo(28, -28); ctx.moveTo(1, -22); ctx.lineTo(31, -22); ctx.moveTo(1, -12); ctx.lineTo(31, -12); ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeRect(1, -31, 30, 28);
  ctx.restore();
}

/** The bench raises force in half-newton steps and records only after motion. */
function RampTrialView({ side, setup, running, trial, onMeasured }: {
  side: 'a' | 'b'; setup: RampScenario; running: boolean; trial?: RampTrial; onMeasured: (trial: RampTrial) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const callback = useRef(onMeasured); callback.current = onMeasured;
  const [push, setPush] = useState<number | null>(trial?.firstMovingForce ?? null);
  // A layout effect: with no canvas (a test DOM) the measurement lands before the next input is read.
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) {
      // No canvas to animate (a test DOM): the measurement is deterministic, so record it at once.
      if (running) callback.current(measureRampTrial(side, setup));
      return;
    }
    let frame = 0;
    let start: number | null = null;
    let finished = false;
    const result = measureRampTrial(side, setup);
    const angle = setup.angle * Math.PI / 180;
    const endX = 45 + Math.cos(angle) * 245;
    const endY = 180 - Math.sin(angle) * 245;
    function draw(now: number) {
      if (start === null) start = now;
      const elapsed = (now - start) / 1000;
      const force = running ? Math.min(result.firstMovingForce, Math.floor(elapsed * 60) * 0.5) : trial?.firstMovingForce ?? 0;
      const measuringSeconds = result.firstMovingForce / 30;
      const travel = running ? Math.min(0.75, Math.max(0, elapsed - measuringSeconds) * 0.8) : trial ? 0.75 : 0;
      ctx!.clearRect(0, 0, 330, 220);
      paintBench(ctx!, setup, angle, endX, endY, travel);
      ctx!.fillStyle = '#e2e8f0'; ctx!.font = '14px sans-serif';
      ctx!.fillText(`${setup.angle}° · ${setup.loadWeight} kg · ${surfaces[setup.frictionLevel]}`, 15, 205);
      if (running) {
        setPush(force);
        if (travel >= 0.75 && !finished) { finished = true; callback.current(result); return; }
        frame = requestAnimationFrame(draw);
      }
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [setup, side, running, trial]);
  return <div className="overflow-hidden rounded-xl border border-white/10">
    <canvas ref={canvas} width={330} height={220} role="img" aria-label={`Ramp ${side.toUpperCase()}: ${setup.angle} degrees, ${setup.loadWeight} kilograms, ${surfaces[setup.frictionLevel]} surface`} className="w-full" />
    <p className="px-3 py-2 text-sm text-slate-300" aria-live="polite">{trial ? `First moving push: ${trial.firstMovingForce.toFixed(1)} N` : running ? `Testing push: ${(push ?? 0).toFixed(1)} N` : 'Push measurement not taken yet'}</p>
  </div>;
}

export type InvestigationPhase = 'plan' | 'predict' | 'test' | 'explain' | 'done';

/** The investigation's own record so far, reported up so the lab can commit it. */
export type InvestigationEvidence = Omit<RampInvestigationResult, 'solved' | 'firstTryCorrect' | 'explanation'>;

/**
 * One investigation on the teaching workspace. The lab owns the verdicts: an unfair plan is reported
 * as a checked miss (`onPlanChecked`), recording a planning investigation is its checked success
 * (`onRecord`), and an explanation is spoken to the tutor once `phase` reaches `explain`.
 */
export default function RampInvestigation({ challenge, supportTier, canAttempt, credited, onPhase, onPlanChecked,
  onRecord, onEvidence, onHearQuestion, showMarks = false, showBars = false, priorPlanAttempts }: {
  challenge: RampInvestigationChallenge; supportTier?: 'easy' | 'medium' | 'hard';
  /** `same_or_changed` lever: each setting of setup B is tagged same as A or changed. */
  showMarks?: boolean;
  /** `push_bars` lever: one bar per recorded trial beside the notebook. */
  showBars?: boolean;
  /** Plans rejected before a practice item replaced this one: they stay in the record when it comes back. */
  priorPlanAttempts?: RampInvestigationResult['planAttempts'];
  /** The learner may act (false while a checked miss waits for Try again). */
  canAttempt: boolean;
  /** The workspace credited this item. */
  credited: boolean;
  onPhase: (phase: InvestigationPhase) => void;
  onPlanChecked: (fair: boolean, setupB: RampScenario) => void;
  onRecord: (evidence: InvestigationEvidence) => void;
  onEvidence: (evidence: InvestigationEvidence) => void;
  onHearQuestion: () => void;
}) {
  const planning = challenge.mode === 'plan_fair_test';
  const [setupB, setSetupB] = useState(challenge.scenarios.b);
  const [phase, setPhase] = useState<InvestigationPhase>(planning ? 'plan' : 'predict');
  const [planAttempts, setPlanAttempts] = useState<RampInvestigationResult['planAttempts']>(() => priorPlanAttempts ?? []);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<'a' | 'b' | 'same' | null>(null);
  const [running, setRunning] = useState<'a' | 'b' | null>(null);
  const [trials, setTrials] = useState<RampTrial[]>([]);
  const report = useRef({ onPhase, onEvidence }); report.current = { onPhase, onEvidence };

  const evidence = (): InvestigationEvidence => {
    const a = trials.find(t => t.side === 'a'), b = trials.find(t => t.side === 'b');
    const expected = a && b ? (a.firstMovingForce === b.firstMovingForce ? 'same' : a.firstMovingForce < b.firstMovingForce ? 'a' : 'b') : null;
    return { challengeId: challenge.id, mode: challenge.mode, planAttempts, prediction: prediction ?? 'same',
      predictionCorrect: !!prediction && prediction === expected, trials };
  };
  // Reported before paint: the explain step's readiness must be published before the learner's next input is read.
  useLayoutEffect(() => { report.current.onPhase(phase); }, [phase]);
  useEffect(() => { report.current.onEvidence(evidence()); }, [planAttempts, prediction, trials]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (credited && phase === 'explain') setPhase('done'); }, [credited, phase]);

  function commitPlan() {
    const fair = isFairRampTest(challenge.variable, challenge.scenarios.a, setupB);
    // Rejected attempts stay in the record; an accepted plan locks.
    setPlanAttempts(previous => [...previous, { setup: { ...setupB }, fair }]);
    if (fair) { setPhase('predict'); setFeedback(null); SoundManager.playCorrect(); }
    else setFeedback('This comparison cannot isolate the requested change yet. Check what changed and what stayed the same.');
    onPlanChecked(fair, setupB);
  }
  const measurementsComplete = trials.length === 2;
  const editable = new Set(challenge.editable ?? ['angle', 'mass', 'surface']);
  const marks = settingMarks(challenge.scenarios.a, setupB);
  const mark = (v: 'angle' | 'mass' | 'surface') => showMarks && planning
    ? <span data-lever="setting-mark" className={`mt-1 block text-xs ${marks[v] === 'changed' ? 'text-amber-300' : 'text-slate-400'}`}>{marks[v]}</span> : null;
  const bars = showBars ? pushBars(challenge, trials) : [];
  return <fieldset disabled={!canAttempt} className="m-0 min-w-0 space-y-5 border-0 p-0" data-testid="ramp-investigation">
    <p className="text-sm text-cyan-200">{phase === 'plan' ? '1 · Set up a fair comparison' : phase === 'predict' ? '2 · Make a prediction' : phase === 'test' ? '3 · Collect your evidence' : phase === 'explain' ? '4 · Explain from evidence' : 'Investigation recorded'}</p>
    {supportTier !== 'hard' && <p className="text-sm text-slate-300">{phase === 'plan' ? 'Keep the box type the same. Change only the condition you are investigating.' : 'The test bench raises the push in 0.5 N steps until the box moves. Record both setups before drawing a conclusion.'}</p>}
    <div className="grid gap-4 md:grid-cols-2">
      {(['a', 'b'] as const).map(side => {
        const setup = side === 'a' ? challenge.scenarios.a : setupB;
        return <LuminaPanel key={side} accent={side === 'a' ? 'cyan' : 'purple'} className="space-y-3 p-4">
          <h4 className="font-semibold text-white">Setup {side.toUpperCase()}{side === 'a' ? ' · reference' : ''}</h4>
          <RampTrialView side={side} setup={setup} running={running === side} trial={trials.find(t => t.side === side)} onMeasured={trial => {
            setTrials(previous => previous.some(t => t.side === trial.side) ? previous : [...previous, trial]); setRunning(null); SoundManager.tick();
          }} />
          {side === 'b' && planning && <fieldset disabled={phase !== 'plan'} className="grid grid-cols-3 gap-2 text-sm text-slate-200">
            {editable.has('angle') ? <label>Angle<select aria-label="Setup B angle" className="mt-1 block w-full rounded bg-slate-800 p-2" value={setupB.angle} onChange={e => { setSetupB({ ...setupB, angle: Number(e.target.value) }); setFeedback(null); }}>
              {[15, 25, 35].map(n => <option key={n} value={n}>{n}°</option>)}</select>{mark('angle')}</label>
              : <p>Angle<span className="mt-1 block p-2 text-slate-400">{setupB.angle}° (fixed)</span></p>}
            {editable.has('mass') ? <label>Mass<select aria-label="Setup B mass" className="mt-1 block w-full rounded bg-slate-800 p-2" value={setupB.loadWeight} onChange={e => { setSetupB({ ...setupB, loadWeight: Number(e.target.value) }); setFeedback(null); }}>
              {[2, 4, 6].map(n => <option key={n} value={n}>{n} kg</option>)}</select>{mark('mass')}</label>
              : <p>Mass<span className="mt-1 block p-2 text-slate-400">{setupB.loadWeight} kg (fixed)</span></p>}
            {editable.has('surface') ? <label>Surface<select aria-label="Setup B surface" className="mt-1 block w-full rounded bg-slate-800 p-2" value={setupB.frictionLevel} onChange={e => { setSetupB({ ...setupB, frictionLevel: e.target.value as RampScenario['frictionLevel'] }); setFeedback(null); }}>
              {(['low', 'medium', 'high'] as const).map(s => <option key={s} value={s}>{surfaces[s]}</option>)}</select>{mark('surface')}</label>
              : <p>Surface<span className="mt-1 block p-2 text-slate-400">{surfaces[setupB.frictionLevel]} (fixed)</span></p>}
          </fieldset>}
          {phase === 'test' && <LuminaButton tone="primary" disabled={running !== null || trials.some(t => t.side === side)} onClick={() => setRunning(side)}>Run trial {side.toUpperCase()}</LuminaButton>}
        </LuminaPanel>;
      })}
    </div>
    {feedback && <LuminaFeedbackCard status="incorrect">{feedback}</LuminaFeedbackCard>}
    {phase === 'plan' && <LuminaButton tone="primary" onClick={commitPlan}>Commit my plan</LuminaButton>}
    {phase === 'predict' && <div className="space-y-3">
      <p className="text-white">Which setup will need less push to start moving uphill?</p>
      <div className="flex flex-wrap gap-3">{(['a', 'b', 'same'] as const).map(choice => <LuminaButton key={choice} tone={prediction === choice ? 'primary' : 'subtle'} aria-pressed={prediction === choice} onClick={() => setPrediction(choice)}>{choice === 'same' ? 'The same push' : `Setup ${choice.toUpperCase()}`}</LuminaButton>)}</div>
      <LuminaButton tone="primary" disabled={!prediction} onClick={() => setPhase('test')}>Record prediction</LuminaButton>
    </div>}
    {trials.length > 0 && <div className="overflow-x-auto"><table className="w-full text-left text-sm text-slate-200"><caption className="mb-2 text-left font-semibold text-white">Your trial notebook</caption><thead><tr><th className="p-2">Setup</th><th className="p-2">Last still</th><th className="p-2">First moving</th></tr></thead><tbody>
      {[...trials].sort((a, b) => a.side.localeCompare(b.side)).map(trial => <tr key={trial.side} className="border-t border-white/10"><th className="p-2">{trial.side.toUpperCase()}</th><td className="p-2">{trial.lastStillForce.toFixed(1)} N</td><td className="p-2">{trial.firstMovingForce.toFixed(1)} N</td></tr>)}
    </tbody></table></div>}
    {bars.length > 0 && <div data-lever="push-bars" className="space-y-2" aria-label="First moving push of each trial">
      {bars.map(bar => <div key={bar.side} className="flex items-center gap-3 text-sm text-slate-200">
        <span className="w-36 shrink-0">{bar.side.toUpperCase()} · {VARIABLE_NAME[challenge.variable]} {bar.label}</span>
        <span className="h-4 rounded bg-cyan-400/70" style={{ width: `${Math.max(bar.widthPercent, 4) * 0.6}%` }} />
        <span className="font-mono">{bar.push.toFixed(1)} N</span>
      </div>)}
    </div>}
    {phase === 'test' && measurementsComplete && <LuminaButton tone="primary" onClick={() => {
      if (planning) { setPhase('done'); onRecord(evidence()); } else setPhase('explain');
    }}>{planning ? 'Record investigation' : 'Explain my results'}</LuminaButton>}
    {phase === 'explain' && <LuminaPanel accent="cyan" className="space-y-3 p-4">
      <p className="text-white">Tell the tutor out loud what changing the condition did to the push. Use both trial results.</p>
      <LuminaButton tone="ghost" onClick={onHearQuestion}>Hear the question</LuminaButton>
    </LuminaPanel>}
    {phase === 'done' && <LuminaFeedbackCard status="insight">Your plan, prediction, and measurements are saved separately. {planning ? 'A fair comparison lets you investigate one condition at a time.' : 'Use the trial notebook when you explain what changed.'}</LuminaFeedbackCard>}
  </fieldset>;
}
