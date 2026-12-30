/**
 * The display kit: the components a generated display composes from, as TSX source compiled once
 * by sucrase and inlined into every display page. It runs inside the sandboxed iframe, so it uses
 * only React and the DOM. Every control registers itself in `__lumina.controls` by label, which is
 * how the harness drives a display (probes) and why a display should build its controls from the kit.
 *
 * Source is a String.raw literal: no backticks and no dollar-brace in it.
 */
import { ART_PIECES } from './artPieces';
import { ART_REFERENCE, ART_SOURCE } from './artSource';
import { SPIN_SOURCE } from './spinSource';

const SDK_CORE = String.raw`
const PALETTE = { cyan: '#22d3ee', amber: '#fbbf24', emerald: '#34d399', pink: '#f472b6', indigo: '#818cf8', rose: '#fb7185', slate: '#94a3b8', white: '#f1f5f9' };
const colorOf = (c, i) => PALETTE[c] || c || Object.values(PALETTE)[(i || 0) % 6];
const fmt = (v, digits) => (typeof v === 'number' ? Number(v.toFixed(digits == null ? 2 : digits)).toString() : String(v));

function useControl(label, entry) {
  React.useEffect(() => {
    window.__lumina.controls[label] = entry;
    return () => { delete window.__lumina.controls[label]; };
  });
}

function Panel({ title, caption, children }) {
  return (
    <div className="lx-panel">
      {title && <div className="lx-title">{title}</div>}
      {caption && <div className="lx-caption">{caption}</div>}
      <div className="lx-body">{children}</div>
    </div>
  );
}

function Row({ children, gap }) { return <div className="lx-row" style={{ gap: gap == null ? 16 : gap }}>{children}</div>; }
function Stack({ children, gap }) { return <div className="lx-stack" style={{ gap: gap == null ? 12 : gap }}>{children}</div>; }
function Text({ children, tone }) { return <p className={'lx-text' + (tone ? ' lx-' + tone : '')}>{children}</p>; }

function Slider({ label, min, max, step, value, onChange, unit, digits }) {
  const clamp = (v) => Math.min(max, Math.max(min, Number(v)));
  useControl(label, { kind: 'slider', min, max, set: (v) => onChange(clamp(v)) });
  return (
    <label className="lx-slider">
      <span className="lx-slider-head"><span>{label}</span><b>{fmt(value, digits)}{unit ? ' ' + unit : ''}</b></span>
      <input type="range" min={min} max={max} step={step || 1} value={value} aria-label={label}
        onChange={(e) => onChange(clamp(e.target.value))} />
    </label>
  );
}

function Choice({ label, options, value, onChange }) {
  useControl(label, { kind: 'choice', options, set: (v) => onChange(v) });
  return (
    <div className="lx-choice" role="group" aria-label={label}>
      {label && <span className="lx-choice-label">{label}</span>}
      <div className="lx-choice-row">
        {options.map((o) => (
          <button key={String(o)} type="button" className={'lx-btn' + (o === value ? ' lx-on' : '')} onClick={() => onChange(o)}>{String(o)}</button>
        ))}
      </div>
    </div>
  );
}

function Button({ label, onClick }) {
  useControl(label, { kind: 'button', set: () => onClick() });
  return <button type="button" className="lx-btn lx-primary" onClick={onClick}>{label}</button>;
}

function Readout({ label, value, unit, digits, color }) {
  return (
    <div className="lx-readout">
      <span>{label}</span>
      <b style={{ color: colorOf(color, 0) }}>{fmt(value, digits)}{unit ? ' ' + unit : ''}</b>
    </div>
  );
}

/** Coordinate plane: lines (slope, intercept), functions (fn: x => y), points, and shaded vertical bands. */
function Plane({ xMin, xMax, yMin, yMax, lines, functions, points, xLabel, yLabel, width, height }) {
  const W = width || 420, H = height || 320, P = 28;
  const sx = (x) => P + ((x - xMin) / (xMax - xMin)) * (W - 2 * P);
  const sy = (y) => H - P - ((y - yMin) / (yMax - yMin)) * (H - 2 * P);
  const ticks = (a, b) => { const span = b - a; const step = span > 40 ? 10 : span > 16 ? 5 : span > 8 ? 2 : 1; const out = []; for (let t = Math.ceil(a / step) * step; t <= b; t += step) out.push(t); return out; };
  const curve = (fn) => { const pts = []; for (let i = 0; i <= 200; i++) { const x = xMin + ((xMax - xMin) * i) / 200; const y = fn(x); if (Number.isFinite(y) && y >= yMin - (yMax - yMin) && y <= yMax + (yMax - yMin)) pts.push(sx(x).toFixed(1) + ',' + sy(y).toFixed(1)); } return pts.join(' '); };
  return (
    <svg className="lx-plane" viewBox={'0 0 ' + W + ' ' + H} role="img" aria-label="coordinate plane">
      <defs><clipPath id="lx-clip"><rect x={P} y={P} width={W - 2 * P} height={H - 2 * P} /></clipPath></defs>
      {ticks(xMin, xMax).map((t) => <line key={'gx' + t} x1={sx(t)} x2={sx(t)} y1={P} y2={H - P} className="lx-grid" />)}
      {ticks(yMin, yMax).map((t) => <line key={'gy' + t} y1={sy(t)} y2={sy(t)} x1={P} x2={W - P} className="lx-grid" />)}
      {yMin <= 0 && yMax >= 0 && <line x1={P} x2={W - P} y1={sy(0)} y2={sy(0)} className="lx-axis" />}
      {xMin <= 0 && xMax >= 0 && <line y1={P} y2={H - P} x1={sx(0)} x2={sx(0)} className="lx-axis" />}
      {ticks(xMin, xMax).map((t) => <text key={'tx' + t} x={sx(t)} y={H - P + 14} className="lx-tick" textAnchor="middle">{t}</text>)}
      {ticks(yMin, yMax).map((t) => <text key={'ty' + t} x={P - 6} y={sy(t) + 4} className="lx-tick" textAnchor="end">{t}</text>)}
      <g clipPath="url(#lx-clip)">
        {(lines || []).map((l, i) => <polyline key={'l' + i} points={curve((x) => l.slope * x + l.intercept)} fill="none" stroke={colorOf(l.color, i)} strokeWidth="2.5" />)}
        {(functions || []).map((f, i) => <polyline key={'f' + i} points={curve(f.fn)} fill="none" stroke={colorOf(f.color, i + 2)} strokeWidth="2.5" />)}
        {(points || []).map((p, i) => <circle key={'p' + i} cx={sx(p.x)} cy={sy(p.y)} r="5" fill={colorOf(p.color, i + 1)} />)}
      </g>
      {(points || []).filter((p) => p.label).map((p, i) => <text key={'pl' + i} x={sx(p.x) + 8} y={sy(p.y) - 8} className="lx-label">{p.label}</text>)}
      {(lines || []).filter((l) => l.label).map((l, i) => <text key={'ll' + i} x={W - P - 4} y={P + 14 + i * 16} className="lx-label" textAnchor="end" style={{ fill: colorOf(l.color, i) }}>{l.label}</text>)}
      {xLabel && <text x={W - P} y={H - 4} className="lx-tick" textAnchor="end">{xLabel}</text>}
      {yLabel && <text x={4} y={P - 10} className="lx-tick">{yLabel}</text>}
    </svg>
  );
}

function NumberLine({ min, max, step, marks, width }) {
  const W = width || 420, H = 70, P = 20;
  const sx = (v) => P + ((v - min) / (max - min)) * (W - 2 * P);
  const ticks = []; for (let t = min; t <= max + 1e-9; t += step || 1) ticks.push(Number(t.toFixed(6)));
  return (
    <svg className="lx-plane" viewBox={'0 0 ' + W + ' ' + H} role="img" aria-label="number line">
      <line x1={P} x2={W - P} y1={30} y2={30} className="lx-axis" />
      {ticks.map((t) => <g key={t}><line x1={sx(t)} x2={sx(t)} y1={24} y2={36} className="lx-axis" /><text x={sx(t)} y={52} className="lx-tick" textAnchor="middle">{t}</text></g>)}
      {(marks || []).map((m, i) => <g key={'m' + i}><circle cx={sx(m.value)} cy={30} r="6" fill={colorOf(m.color, i)} />{m.label && <text x={sx(m.value)} y={14} className="lx-label" textAnchor="middle">{m.label}</text>}</g>)}
    </svg>
  );
}

function Bars({ items, max, unit, digits }) {
  const top = max || Math.max(1, ...items.map((it) => it.value));
  return (
    <div className="lx-bars">
      {items.map((it, i) => (
        <div key={it.label} className="lx-bar-row">
          <span className="lx-bar-label">{it.label}</span>
          <div className="lx-bar-track"><div className="lx-bar-fill" style={{ width: Math.max(0, Math.min(100, (it.value / top) * 100)) + '%', background: colorOf(it.color, i) }} /></div>
          <b className="lx-bar-value">{fmt(it.value, digits)}{unit ? ' ' + unit : ''}</b>
        </div>
      ))}
    </div>
  );
}

function Table({ headers, rows }) {
  return (
    <table className="lx-table">
      <thead><tr>{headers.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{String(c)}</td>)}</tr>)}</tbody>
    </table>
  );
}

function Formula({ tex, display }) {
  const html = React.useMemo(() => {
    try { return window.katex ? window.katex.renderToString(String(tex), { displayMode: !!display, throwOnError: false, output: 'mathml' }) : ''; } catch (e) { return ''; }
  }, [tex, display]);
  if (!html) return <span className="lx-formula">{String(tex)}</span>;
  return <span className={display ? 'lx-formula lx-formula-block' : 'lx-formula'} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** A pointer event's position in an svg's own viewBox units. */
function svgPoint(svg, e) {
  const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
  const m = svg.getScreenCTM();
  const p = m ? pt.matrixTransform(m.inverse()) : pt;
  return { x: p.x, y: p.y };
}

/** A thing the child drags inside an svg. Children are drawn at (x, y); with none it is a round handle. */
function Handle({ id, x, y, r, color, label, onDrag, onDrop, children }) {
  const [held, setHeld] = React.useState(false);
  const at = (e) => svgPoint(e.currentTarget.ownerSVGElement, e);
  const R = r || 16;
  return (
    <g id={id} style={{ cursor: held ? 'grabbing' : 'grab', touchAction: 'none' }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setHeld(true); }}
      onPointerMove={(e) => { if (held && onDrag) onDrag(at(e)); }}
      onPointerUp={(e) => { if (held) { setHeld(false); if (onDrop) onDrop(at(e)); } }}
      onPointerCancel={() => setHeld(false)}>
      <circle cx={x} cy={y} r={R + 10} fill="transparent" />
      {children ? <g transform={'translate(' + x + ' ' + y + ')'}>{children}</g>
        : <circle cx={x} cy={y} r={R} fill={colorOf(color, 0)} stroke="#f8fafc" strokeWidth={held ? 3 : 1.5} />}
      {label && <text x={x} y={y - R - 6} className="lx-label" textAnchor="middle">{label}</text>}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The child's voice (12-12). The host posts how loud the child is and the words it heard while a hook here is
// mounted; the page shell turns those posts into the 'lumina-voice' and 'lumina-heard' window events. Mounting either
// hook asks the host to listen (lumina.listen), and the host shows the child it is listening.
// ---------------------------------------------------------------------------------------------------------------
let lxListeners = 0;
function lxListen(d) { lxListeners += d; if (window.lumina && window.lumina.listen) window.lumina.listen(lxListeners > 0); }

/**
 * How loud the child is now and for how long: { level 0-1, band 'quiet'|'soft'|'loud', ms in this band, softMs, loudMs, reset }.
 * Read on a smoothed level, not the raw mic frames (12-13, the first real play): speech is bursts of syllables with gaps
 * and spikes between them, so a raw band flips quiet and loud many times a second and no band ever lasts. Here the level
 * rises fast and falls slowly, a short gap between words keeps the band, and a single loud frame (a plosive, a bump of
 * the mic) does not count as loud: the smoothed level has to stay over the line first.
 */
function useVoice(opts) {
  const soft = (opts && opts.soft) || 0.12, loud = (opts && opts.loud) || 0.6;
  const TICK = 50, GAP_MS = 450, LOUD_HOLD_MS = 150, STALE_MS = 200;
  const zero = { level: 0, band: 'quiet', ms: 0, softMs: 0, loudMs: 0 };
  const [state, setState] = React.useState(zero);
  const raw = React.useRef({ v: 0, at: 0 });
  const k = React.useRef({ env: 0, band: 'quiet', ms: 0, softMs: 0, loudMs: 0, below: 0, over: 0, shown: 0 });
  React.useEffect(() => {
    lxListen(1);
    const on = (e) => { raw.current = { v: Number(e.detail) || 0, at: performance.now() }; };
    window.addEventListener('lumina-voice', on);
    const timer = setInterval(() => {
      const s = k.current, r = raw.current;
      const v = performance.now() - r.at > STALE_MS ? 0 : r.v;
      s.env += (v - s.env) * (v > s.env ? 0.55 : 0.2);
      if (s.env < 0.005) s.env = 0;
      // The band the smoothed level is in now, held through short gaps and spikes.
      s.over = s.env >= loud ? s.over + TICK : 0;
      s.below = s.env < soft ? s.below + TICK : 0;
      let band = s.band;
      if (s.over >= LOUD_HOLD_MS) band = 'loud';
      else if (s.env >= soft && s.band !== 'loud') band = 'soft';
      else if (s.band === 'loud' && s.env < loud * 0.8 && v >= soft && v < loud) band = 'soft';
      else if (s.below >= GAP_MS) band = 'quiet';
      s.ms = band === s.band ? s.ms + TICK : 0;
      // Only time with a voice in it adds up; the held gap after the words does not.
      if (band === 'soft' && s.env >= soft) s.softMs += TICK;
      if (band === 'loud' && s.env >= loud * 0.8) s.loudMs += TICK;
      const changed = band !== s.band || Math.abs(s.env - s.shown) > 0.004 || band !== 'quiet';
      s.band = band;
      if (changed) s.shown = s.env;
      if (changed) setState({ level: Math.round(s.env * 1000) / 1000, band, ms: s.ms, softMs: s.softMs, loudMs: s.loudMs });
    }, TICK);
    return () => { clearInterval(timer); window.removeEventListener('lumina-voice', on); lxListen(-1); };
  }, [soft, loud]);
  return { ...state, reset: () => { raw.current = { v: 0, at: 0 }; k.current = { env: 0, band: 'quiet', ms: 0, softMs: 0, loudMs: 0, below: 0, over: 0, shown: 0 }; setState(zero); } };
}

/** Calls onHeard(text, done) with what the child said, lower case, letters only. done is false while still speaking. */
function useHeard(onHeard) {
  const fn = React.useRef(onHeard);
  fn.current = onHeard;
  React.useEffect(() => {
    lxListen(1);
    const on = (e) => { if (fn.current) fn.current(e.detail.text, e.detail.done); };
    window.addEventListener('lumina-heard', on);
    return () => { window.removeEventListener('lumina-heard', on); lxListen(-1); };
  }, []);
}

/**
 * Calls onVoice(voice, p) after each of the child's turns with how they used their voice, as the lesson's decisions
 * model heard the turn's clip: 'soft', 'ordinary', 'loud' or 'none', and its probability. This, not useVoice's level,
 * is what a canvas judges a voice on: the mic's gain control makes a soft voice and a loud one about the same level.
 */
function useVoiceHeard(onVoice) {
  const fn = React.useRef(onVoice);
  fn.current = onVoice;
  React.useEffect(() => {
    lxListen(1);
    const on = (e) => { if (fn.current) fn.current(e.detail.voice, e.detail.p); };
    window.addEventListener('lumina-voice-heard', on);
    return () => { window.removeEventListener('lumina-voice-heard', on); lxListen(-1); };
  }, []);
}

/**
 * Calls onSaid(text) with the child's spoken answer once the tutor has credited it (12-30, K grammar), lower case,
 * letters only: the canvas acts it out, so a told sentence comes true. heardWord(text, [...]) picks out its words.
 * Nothing calls it for a wrong answer or a tap.
 */
function useSaid(onSaid) {
  const fn = React.useRef(onSaid);
  fn.current = onSaid;
  React.useEffect(() => {
    const on = (e) => { if (fn.current) fn.current(e.detail.text); };
    window.addEventListener('lumina-said', on);
    return () => window.removeEventListener('lumina-said', on);
  }, []);
}

/** The first of words that the heard text holds as a whole word (a plural counts): heardWord('i want the red one', ['red', 'blue']) is 'red'. */
function heardWord(text, words) {
  const said = String(text || '').toLowerCase().split(/[^a-z']+/).filter(Boolean);
  for (const w of words || []) {
    const k = String(w).toLowerCase();
    if (said.some((s) => s === k || s === k + 's' || s === k + 'es')) return w;
  }
  return null;
}

// ---------------------------------------------------------------------------------------------------------------
// Sounds (12-12): notes, drums and small effects made with Web Audio, so no canvas writes its own oscillators. Every
// call is silent where the page has no sound device. The host's own tap and drop sounds still play.
// ---------------------------------------------------------------------------------------------------------------
let lxAudio = null;
function lxCtx() {
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    if (!lxAudio) lxAudio = new C();
    if (lxAudio.state === 'suspended') lxAudio.resume();
    return lxAudio;
  } catch (e) { return null; }
}
const NOTES = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, low: 196, middle: 329.63, high: 587.33 };
function lxTone(ctx, hz, at, len, peak, type) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(hz, at);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g); g.connect(ctx.destination); o.start(at); o.stop(at + len + 0.03);
  return o;
}
function lxNoise(ctx, at, len, peak, hz, q) {
  const n = Math.max(1, Math.floor(ctx.sampleRate * len)), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = hz || 2000; f.Q.value = q || 0.8;
  g.gain.setValueAtTime(peak, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  src.connect(f); f.connect(g); g.connect(ctx.destination); src.start(at); src.stop(at + len + 0.02);
  return f;
}

/** A note: a name in NOTES ('C4', 'low') or hertz. opts: { voice: 'bell'|'xylophone'|'pipe'|'bird', len (s), loud (0-1) }. */
function playNote(note, opts) {
  const ctx = lxCtx(); if (!ctx) return;
  const hz = typeof note === 'number' ? note : NOTES[note] || 440, voice = (opts && opts.voice) || 'bell';
  const loud = opts && opts.loud != null ? opts.loud : 0.7, t = ctx.currentTime;
  const len = (opts && opts.len) || (voice === 'xylophone' ? 0.45 : voice === 'pipe' ? 0.5 : voice === 'bird' ? 0.3 : 1.1);
  if (voice === 'pipe') { lxTone(ctx, hz, t, len, 0.25 * loud, 'triangle'); return; }
  if (voice === 'bird') { const o = lxTone(ctx, hz * 2, t, len, 0.2 * loud); o.frequency.exponentialRampToValueAtTime(hz * 2.4, t + len * 0.6); return; }
  lxTone(ctx, hz, t, len, 0.35 * loud);
  lxTone(ctx, hz * (voice === 'xylophone' ? 3.98 : 2.76), t, len * 0.5, 0.08 * loud);
}

/** A drum: 'big' | 'little' | 'clap' | 'shaker' | 'tap'. opts: { loud (0-1) }. */
function playDrum(kind, opts) {
  const ctx = lxCtx(); if (!ctx) return;
  const loud = opts && opts.loud != null ? opts.loud : 0.8, t = ctx.currentTime;
  if (kind === 'clap') { [0, 0.012, 0.024].forEach((d) => lxNoise(ctx, t + d, 0.09, 0.5 * loud, 1400, 1.2)); return; }
  if (kind === 'shaker') { lxNoise(ctx, t, 0.12, 0.35 * loud, 6500, 1.5); return; }
  if (kind === 'tap') { lxTone(ctx, 1800, t, 0.05, 0.2 * loud, 'square'); return; }
  const big = kind !== 'little', o = lxTone(ctx, big ? 120 : 260, t, big ? 0.5 : 0.25, 0.9 * loud);
  o.frequency.exponentialRampToValueAtTime(big ? 50 : 150, t + (big ? 0.4 : 0.2));
  lxNoise(ctx, t, 0.04, 0.25 * loud, big ? 900 : 2400, 1);
}

/** A small effect for something that happens in the world: 'pop' | 'boing' | 'chime' | 'whoosh' | 'splash' | 'munch' | 'snore'. */
function playSound(name, opts) {
  const ctx = lxCtx(); if (!ctx) return;
  const loud = opts && opts.loud != null ? opts.loud : 0.7, t = ctx.currentTime;
  if (name === 'pop') { const o = lxTone(ctx, 600, t, 0.12, 0.4 * loud); o.frequency.exponentialRampToValueAtTime(1400, t + 0.06); lxNoise(ctx, t, 0.05, 0.3 * loud, 3000, 1); return; }
  if (name === 'boing') { const o = lxTone(ctx, 420, t, 0.55, 0.35 * loud, 'triangle'); o.frequency.exponentialRampToValueAtTime(140, t + 0.5); return; }
  if (name === 'chime') { [0, 0.12].forEach((d, i) => lxTone(ctx, i ? 1318.5 : 1046.5, t + d, 0.9, 0.18 * loud)); return; }
  if (name === 'whoosh') { const f = lxNoise(ctx, t, 0.5, 1.1 * loud, 500, 0.7); f.frequency.exponentialRampToValueAtTime(3500, t + 0.45); return; }
  if (name === 'splash') { lxNoise(ctx, t, 0.45, 0.45 * loud, 1800, 0.5); lxNoise(ctx, t + 0.08, 0.3, 0.2 * loud, 4200, 0.8); return; }
  if (name === 'munch') { [0, 0.16, 0.32].forEach((d) => lxNoise(ctx, t + d, 0.08, 0.4 * loud, 900, 1.1)); return; }
  if (name === 'snore') { const o = lxTone(ctx, 90, t, 1.2, 0.25 * loud, 'sawtooth'); o.frequency.linearRampToValueAtTime(70, t + 1.1); return; }
}

/**
 * A steady beat while on is true: { count (beats so far), period (ms), offset(at?) } where offset is the ms from the
 * nearest beat to now (or to a performance.now() time), negative when early. opts: { sound: a playDrum kind, beats: stop after this many }.
 */
function useBeat(bpm, on, opts) {
  const period = 60000 / (Number(bpm) || 90), sound = opts && opts.sound, stopAt = (opts && opts.beats) || 0;
  const [count, setCount] = React.useState(0);
  const start = React.useRef(0);
  React.useEffect(() => {
    setCount(0);
    if (!on) return;
    start.current = performance.now();
    let n = 0, timer = null;
    const tick = () => {
      n += 1; setCount(n);
      if (sound) playDrum(sound);
      if (stopAt && n >= stopAt && timer) clearInterval(timer);
    };
    tick();
    timer = setInterval(tick, period);
    return () => clearInterval(timer);
  }, [on, period, sound, stopAt]);
  const offset = (at) => {
    if (!on) return null;
    const t = (at == null ? performance.now() : at) - start.current;
    return Math.round(t - Math.round(t / period) * period);
  };
  return { count, period, offset };
}

/** How many of the last taps (performance.now() times) keep a steady beat of period ms: each gap within tol (default 0.3) of the period. */
function steadyTaps(times, period, tol) {
  const t = tol == null ? 0.3 : tol;
  let run = times.length ? 1 : 0;
  for (let i = times.length - 1; i > 0; i--) {
    const gap = times[i] - times[i - 1];
    if (Math.abs(gap - period) <= period * t) run += 1; else break;
  }
  return run;
}

// ---------------------------------------------------------------------------------------------------------------
// Buddy (12-12): one animated animal friend for every canvas, with a face that shows a feeling and moves that act a
// word out. Drawn standing on (x, y), about 170 units tall at size 1. Play an act again by changing actKey.
// ---------------------------------------------------------------------------------------------------------------
const BUDDY_KINDS = {
  bear: { fur: '#b06a2c', belly: '#ecc98a', ear: 'round', snout: true },
  dog: { fur: '#d8934a', belly: '#f6dcb0', ear: 'flop', snout: true },
  cat: { fur: '#f59e0b', belly: '#fde7c2', ear: 'point', whiskers: true },
  bunny: { fur: '#b9c4d6', belly: '#e8eef8', ear: 'long' },
  lion: { fur: '#f5b041', belly: '#fde9b5', ear: 'round', mane: '#a0522d', snout: true },
  frog: { fur: '#2fae63', belly: '#d9f99d', ear: 'none', frog: true },
  mouse: { fur: '#94a3b8', belly: '#e2e8f0', ear: 'big', whiskers: true },
  fox: { fur: '#e2662a', belly: '#fff1e0', ear: 'point', snout: true },
};
const BUDDY_CSS = '.lxb{transform-box:fill-box;transform-origin:50% 100%}'
  + '.lxb-jump{animation:lxbJump .8s ease-out}@keyframes lxbJump{0%{transform:none}15%{transform:scaleY(.88)}50%{transform:translateY(-70px)}80%{transform:none}90%{transform:scaleY(.94)}100%{transform:none}}'
  + '.lxb-spin{animation:lxbSpin .9s ease-in-out}@keyframes lxbSpin{0%{transform:none}25%{transform:scaleX(0)}50%{transform:scaleX(-1)}75%{transform:scaleX(0)}100%{transform:none}}'
  + '.lxb-dance{animation:lxbDance 1.4s ease-in-out}@keyframes lxbDance{0%,100%{transform:none}15%,45%,75%{transform:rotate(-12deg) translateY(-6px)}30%,60%,90%{transform:rotate(12deg)}}'
  + '.lxb-shake .lxb-head{animation:lxbShake .9s ease-in-out}@keyframes lxbShake{0%,100%{transform:none}20%,60%{transform:rotate(-12deg)}40%,80%{transform:rotate(12deg)}}'
  + '.lxb-nod .lxb-head{animation:lxbNod .9s ease-in-out}@keyframes lxbNod{0%,100%{transform:none}25%,75%{transform:translateY(9px)}50%{transform:none}}'
  + '.lxb-wave .lxb-arm{animation:lxbWave .5s ease-in-out 3 alternate}@keyframes lxbWave{0%{transform:rotate(0)}100%{transform:rotate(-34deg)}}'
  + '.lxb-sleep{animation:lxbBreathe 2.4s ease-in-out infinite}@keyframes lxbBreathe{0%,100%{transform:none}50%{transform:scale(1.04,.97)}}'
  + '.lxb-eat .lxb-mouth{animation:lxbChomp .3s ease-in-out 4 alternate}@keyframes lxbChomp{0%{transform:scaleY(1)}100%{transform:scaleY(.15)}}'
  + '.lxb-hide{animation:lxbHide .5s ease-in forwards}@keyframes lxbHide{0%{transform:none}100%{transform:translateY(40px) scaleY(.2)}}'
  + '.lxb-head,.lxb-mouth{transform-box:fill-box;transform-origin:50% 90%}.lxb-arm{transform-box:fill-box;transform-origin:50% 92%}'
  + '.lxb-talk .lxb-mouth{animation:lxbTalk .22s ease-in-out infinite alternate}@keyframes lxbTalk{0%{transform:scaleY(.3)}100%{transform:scaleY(1.2)}}'
  + '.lxb-z{animation:lxbZ 2.4s linear infinite}@keyframes lxbZ{0%{opacity:0;transform:translate(0,0)}30%{opacity:1}100%{opacity:0;transform:translate(16px,-30px)}}'
  + '@media (prefers-reduced-motion: reduce){.lxb,.lxb *{animation:none!important}}';

/**
 * An animal friend. kind: 'bear'|'dog'|'cat'|'bunny'|'lion'|'frog'|'mouse'|'fox'. mood: 'calm'|'happy'|'sad'|'sleepy'|'surprised'|'scared'|'cross'.
 * act: 'jump'|'spin'|'dance'|'wave'|'nod'|'shake'|'sleep'|'eat'|'hide'|null, played once each time actKey changes ('sleep' loops).
 * talking: true moves the mouth. Use it inside an <svg>; give it an id and onClick when the child can tap it.
 */
function Buddy({ id, kind, x, y, size, mood, act, actKey, talking, color, onClick, label }) {
  const k = BUDDY_KINDS[kind] || BUDDY_KINDS.bear, fur = color || k.fur, ink = '#2a1608', rim = lxaLine(fur), m = mood || 'calm';
  const s = size || 1;
  const eye = (cx) => {
    if (m === 'sleepy' || act === 'sleep') return <path d={'M ' + (cx - 7) + ' -116 q 7 6 14 0'} fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />;
    if (m === 'happy') return <path d={'M ' + (cx - 7) + ' -114 q 7 -9 14 0'} fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />;
    if (m === 'scared' || m === 'surprised') return <g><circle cx={cx} cy={-117} r="9" fill="#fff" stroke={ink} strokeWidth="2.5" /><circle cx={cx} cy={-116} r={m === 'scared' ? 3 : 4.5} fill={ink} /></g>;
    return <g><circle cx={cx} cy={-116} r="6" fill={ink} /><circle cx={cx + 2} cy={-118} r="2" fill="#fff" /></g>;
  };
  const brow = (cx, side) => {
    if (m === 'sad' || m === 'scared') return <path d={'M ' + (cx - 8) + ' ' + (side < 0 ? -128 : -134) + ' L ' + (cx + 8) + ' ' + (side < 0 ? -134 : -128)} stroke={ink} strokeWidth="3.5" strokeLinecap="round" />;
    if (m === 'cross') return <path d={'M ' + (cx - 8) + ' ' + (side < 0 ? -134 : -127) + ' L ' + (cx + 8) + ' ' + (side < 0 ? -127 : -134)} stroke={ink} strokeWidth="4" strokeLinecap="round" />;
    if (m === 'surprised') return <path d={'M ' + (cx - 8) + ' -136 q 8 -5 16 0'} fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />;
    return null;
  };
  const my = k.frog ? -100 : -94;
  const mouth = talking || act === 'eat' ? <ellipse cx="0" cy={my} rx="9" ry="7" fill="#7f1d1d" stroke={ink} strokeWidth="2.5" />
    : m === 'happy' ? <path d={'M -14 ' + (my - 4) + ' Q 0 ' + (my + 12) + ' 14 ' + (my - 4) + ' Z'} fill="#7f1d1d" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
    : m === 'sad' ? <path d={'M -11 ' + (my + 5) + ' Q 0 ' + (my - 6) + ' 11 ' + (my + 5)} fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />
    : m === 'surprised' || m === 'scared' ? <ellipse cx="0" cy={my} rx="7" ry={m === 'scared' ? 5 : 9} fill="#7f1d1d" stroke={ink} strokeWidth="2.5" />
    : m === 'cross' ? <path d={'M -10 ' + (my + 3) + ' L 10 ' + (my + 3)} stroke={ink} strokeWidth="4" strokeLinecap="round" />
    : m === 'sleepy' ? <ellipse cx="0" cy={my + 1} rx="4" ry="3.5" fill="#7f1d1d" />
    : <path d={'M -9 ' + (my - 1) + ' Q 0 ' + (my + 7) + ' 9 ' + (my - 1)} fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />;
  const ears = k.ear === 'round' ? [-30, 30].map((ex) => <g key={ex}><circle cx={ex} cy={-146} r="15" fill={fur} stroke={rim} strokeWidth="2.4" /><circle cx={ex} cy={-146} r="7" fill={k.belly} /></g>)
    : k.ear === 'big' ? [-36, 36].map((ex) => <g key={ex}><circle cx={ex} cy={-146} r="24" fill={fur} stroke={rim} strokeWidth="2.4" /><circle cx={ex} cy={-146} r="14" fill="#f9a8d4" /></g>)
    : k.ear === 'point' ? [-1, 1].map((d) => <path key={d} d={'M ' + d * 14 + ' -146 L ' + d * 34 + ' -168 L ' + d * 38 + ' -128 Z'} fill={fur} stroke={rim} strokeWidth="2.4" strokeLinejoin="round" />)
    : k.ear === 'long' ? [-1, 1].map((d) => <g key={d}><ellipse cx={d * 16} cy={-180} rx="11" ry="34" fill={fur} stroke={rim} strokeWidth="2.4" transform={'rotate(' + d * 10 + ' ' + d * 16 + ' -150)'} /><ellipse cx={d * 16} cy={-178} rx="5" ry="24" fill="#fbcfe8" transform={'rotate(' + d * 10 + ' ' + d * 16 + ' -150)'} /></g>)
    : k.ear === 'flop' ? [-1, 1].map((d) => <ellipse key={d} cx={d * 38} cy={-112} rx="12" ry="26" fill="#8b5a2b" stroke={rim} strokeWidth="2.4" transform={'rotate(' + d * -14 + ' ' + d * 38 + ' -132)'} />)
    : null;
  return (
    <g id={id} transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'} onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default' }} aria-label={label || kind || 'bear'}>
      <style>{BUDDY_CSS}</style>
      <defs><radialGradient id="lxbSheen" cx="0.36" cy="0.26" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.38" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.24" /></radialGradient></defs>
      <rect x="-60" y="-200" width="120" height="206" fill="transparent" />
      <ellipse cx="0" cy="2" rx="50" ry="9" fill="#020617" opacity="0.4" />
      <ellipse cx="0" cy="2" rx="34" ry="5" fill="#020617" opacity="0.4" />
      <g style={{ pointerEvents: 'none' }}>
        <g key={(act || 'still') + ':' + (actKey == null ? '' : actKey)} className={'lxb' + (act ? ' lxb-' + act : '') + (talking ? ' lxb-talk' : '')}>
          <g fill="none" stroke={rim} strokeWidth="9" strokeOpacity="0.14"><ellipse cx="0" cy="-50" rx="40" ry="44" />{!k.mane && <ellipse cx="0" cy="-112" rx={k.frog ? 46 : 40} ry={k.frog ? 34 : 38} />}</g>
          {[-20, 20].map((fx) => <ellipse key={fx} cx={fx} cy={-8} rx="16" ry="10" fill={fur} stroke={rim} strokeWidth="2.4" />)}
          <ellipse cx="0" cy="-50" rx="40" ry="44" fill={fur} stroke={rim} strokeWidth="2.4" />
          <ellipse cx="0" cy="-44" rx="25" ry="29" fill={k.belly} />
          <ellipse cx="0" cy="-50" rx="40" ry="44" fill="url(#lxbSheen)" />
          <ellipse cx="-40" cy="-54" rx="10" ry="22" fill={fur} stroke={rim} strokeWidth="2.4" transform="rotate(18 -40 -54)" />
          {act === 'wave'
            ? <g className="lxb-arm"><ellipse cx="58" cy="-98" rx="10" ry="26" fill={fur} stroke={rim} strokeWidth="2.4" transform="rotate(28 58 -98)" /></g>
            : <ellipse cx="40" cy="-54" rx="10" ry="22" fill={fur} stroke={rim} strokeWidth="2.4" transform="rotate(-18 40 -54)" />}
          <g className="lxb-head">
            {k.mane && <g fill={k.mane} stroke={lxaLine(k.mane)} strokeWidth="2.2">{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={Math.cos(i * Math.PI / 6) * 44} cy={-114 + Math.sin(i * Math.PI / 6) * 44} r="16" />)}</g>}
            {ears}
            {k.frog && [-1, 1].map((d) => <circle key={d} cx={d * 20} cy={-138} r="16" fill={fur} stroke={rim} strokeWidth="2.4" />)}
            <ellipse cx="0" cy="-112" rx={k.frog ? 46 : 40} ry={k.frog ? 34 : 38} fill={fur} stroke={rim} strokeWidth="2.4" />
            <ellipse cx="0" cy="-112" rx={k.frog ? 46 : 40} ry={k.frog ? 34 : 38} fill="url(#lxbSheen)" />
            {k.snout && <ellipse cx="0" cy="-99" rx="17" ry="13" fill={k.belly} />}
            {k.frog ? [-20, 20].map((ex) => <g key={ex}><circle cx={ex} cy={-138} r="9" fill="#fff" />{(m === 'sleepy' || act === 'sleep' || m === 'happy') ? <path d={'M ' + (ex - 6) + ' -138 q 6 ' + (m === 'happy' ? -7 : 5) + ' 12 0'} fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" /> : <circle cx={ex} cy={-137} r={m === 'scared' ? 3 : 5} fill={ink} />}</g>)
              : <g>{eye(-14)}{eye(14)}{brow(-14, -1)}{brow(14, 1)}</g>}
            {!k.frog && <ellipse cx="0" cy="-106" rx="6" ry="4.5" fill={kind === 'cat' || kind === 'bunny' || kind === 'mouse' ? '#f472b6' : ink} />}
            {k.whiskers && [-1, 1].map((d) => <g key={d} stroke="#fff3d6" strokeWidth="1.8" strokeLinecap="round"><path d={'M ' + d * 14 + ' -102 L ' + d * 36 + ' -106'} /><path d={'M ' + d * 14 + ' -98 L ' + d * 36 + ' -94'} /></g>)}
            {(m === 'happy' || m === 'scared') && [-26, 26].map((cx) => <circle key={cx} cx={cx} cy={-100} r="6" fill="#fb7185" opacity={m === 'happy' ? 0.55 : 0} />)}
            <g className="lxb-mouth">{mouth}</g>
            {m === 'sad' && <path d="M 20 -108 q 5 9 0 13 q -5 -4 0 -13 Z" fill="#60a5fa" stroke="#1e3a8a" strokeWidth="1.5" />}
            {m === 'scared' && <path d="M -44 -130 q -6 8 0 12 M 44 -130 q 6 8 0 12" fill="none" stroke="#93c5fd" strokeWidth="3" strokeLinecap="round" />}
          </g>
        </g>
        {(act === 'sleep' || m === 'sleepy') && <text className="lxb-z" x="34" y="-150" fontSize="24" fontWeight="700" fill="#e0e7ff">z</text>}
      </g>
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Drag and drop for young hands (12-12). Items go into zones; a drop lands in the zone it is over or the nearest one
// within reach, so a three-year-old's near miss still lands. A tap on an item picks it up and a tap on a zone puts it
// there, for a child who cannot hold a drag. Positions are in the svg's viewBox units.
// ---------------------------------------------------------------------------------------------------------------
/**
 * useDragDrop({ svgRef, zones: { id: { x, y, w, h } }, reach, start, onDrop(item, zone, point) }) gives
 * { at: { item: zone|null }, held, lifted (just picked up, by drag or tap), hover, item(id) -> props for the item's <g> (id, pointer and tap handlers),
 *   zone(id) -> props for a zone's shape (id, tap handler), svg -> props for the <svg>, pos(id, home) -> where to draw it,
 *   inZone(zone) -> items there in the order they came, move(item, zone|null) }.
 */
function useDragDrop(opts) {
  const zones = (opts && opts.zones) || {}, reach = (opts && opts.reach) == null ? 40 : opts.reach, svgRef = opts && opts.svgRef;
  const [at, setAt] = React.useState(() => Object.assign({}, (opts && opts.start) || {}));
  const [order, setOrder] = React.useState([]);
  const [drag, setDrag] = React.useState(null);
  const [picked, setPicked] = React.useState(null);
  const zoneAt = (p) => {
    let best = null, bestD = Infinity;
    for (const id of Object.keys(zones)) {
      const z = zones[id];
      const dx = Math.max(z.x - p.x, 0, p.x - (z.x + z.w)), dy = Math.max(z.y - p.y, 0, p.y - (z.y + z.h)), d = Math.hypot(dx, dy);
      if (d <= reach && d < bestD) { best = id; bestD = d; }
    }
    return best;
  };
  const move = (item, zone) => {
    setAt((a) => Object.assign({}, a, { [item]: zone || null }));
    setOrder((o) => o.filter((x) => x !== item).concat(zone ? [item] : []));
    setPicked(null);
  };
  const point = (e) => svgPoint(svgRef.current, e);
  const item = (id) => ({
    id,
    style: { cursor: 'grab', touchAction: 'none' },
    onPointerDown: (e) => {
      if (drag) return;
      e.preventDefault(); e.stopPropagation();
      if (svgRef.current) svgRef.current.setPointerCapture(e.pointerId);
      const p = point(e);
      setDrag({ id, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y });
    },
  });
  const zone = (id) => ({ id, onClick: (e) => { if (!picked) return; const p = point(e); move(picked, id); if (opts && opts.onDrop) opts.onDrop(picked, id, p); } });
  const svg = {
    onPointerMove: (e) => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag((d) => (d ? Object.assign({}, d, { x: p.x, y: p.y }) : null)); },
    onPointerUp: (e) => {
      if (!drag || e.pointerId !== drag.finger) return;
      const p = point(e), d = drag;
      setDrag(null);
      if (Math.abs(p.x - d.x0) + Math.abs(p.y - d.y0) < 12) {
        // A tap. With something already picked up, a tap on a thing that sits in a zone is a tap on that zone: the
        // child is aiming at the plate, not at what is on it.
        if (picked && picked !== d.id && at[d.id]) { const z = at[d.id]; move(picked, z); if (opts && opts.onDrop) opts.onDrop(picked, z, p); return; }
        setPicked((k) => (k === d.id ? null : d.id));
        return;
      }
      const z = zoneAt(p);
      move(d.id, z);
      if (opts && opts.onDrop) opts.onDrop(d.id, z, p);
    },
    onPointerCancel: () => setDrag(null),
  };
  const pos = (id, home) => (drag && drag.id === id ? { x: drag.x, y: drag.y } : home);
  const inZone = (z) => order.filter((x) => at[x] === z);
  // What the child has just picked up, by a drag that has begun to move or by a tap: say its name when this changes.
  const lifted = !drag ? picked : Math.abs(drag.x - drag.x0) + Math.abs(drag.y - drag.y0) >= 12 ? drag.id : null;
  return { at, held: drag ? drag.id : picked, picked, lifted, dragging: !!drag, hover: drag ? zoneAt(drag) : null, item, zone, svg, pos, inZone, move };
}

// ---------------------------------------------------------------------------------------------------------------
// Drawing with a finger, and what was drawn (12-12). useDraw keeps the strokes; shapeOf names one stroke the way a
// preschool teacher would: a dot, a line (down, across or slanted), a circle, a square, a triangle, a zigzag, a loop or
// a scribble. crossOf finds a down line and an across line that cross. Coordinates are the svg's viewBox units.
// ---------------------------------------------------------------------------------------------------------------
/** useDraw({ svgRef, max }) gives { strokes: [[{x, y}]], drawing, svg -> props for the <svg>, path(stroke) -> an svg path d, clear(), undo() }. */
function useDraw(opts) {
  const svgRef = opts && opts.svgRef, max = (opts && opts.max) || 12;
  const [strokes, setStrokes] = React.useState([]);
  const [finger, setFinger] = React.useState(null);
  const point = (e) => svgPoint(svgRef.current, e);
  const svg = {
    onPointerDown: (e) => {
      if (finger !== null) return;
      e.preventDefault();
      if (svgRef.current) svgRef.current.setPointerCapture(e.pointerId);
      const p = point(e);
      setFinger(e.pointerId);
      setStrokes((s) => s.slice(-(max - 1)).concat([[{ x: p.x, y: p.y }]]));
    },
    onPointerMove: (e) => {
      if (e.pointerId !== finger) return;
      const p = point(e);
      setStrokes((s) => {
        const last = s[s.length - 1], q = last[last.length - 1];
        if (Math.hypot(p.x - q.x, p.y - q.y) < 3) return s;
        return s.slice(0, -1).concat([last.concat([{ x: p.x, y: p.y }])]);
      });
    },
    onPointerUp: (e) => { if (e.pointerId === finger) setFinger(null); },
    onPointerCancel: () => setFinger(null),
    style: { touchAction: 'none', cursor: 'crosshair' },
  };
  const path = (st) => st.map((p, i) => (i ? 'L ' : 'M ') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ') + (st.length === 1 ? ' l 0.1 0' : '');
  return { strokes, drawing: finger !== null, svg, path, clear: () => setStrokes([]), undo: () => setStrokes((s) => s.slice(0, -1)) };
}

function lxResample(st, step) {
  const out = [st[0]];
  let prev = st[0], acc = 0;
  for (let i = 1; i < st.length; i++) {
    let p = st[i], d = Math.hypot(p.x - prev.x, p.y - prev.y);
    while (acc + d >= step && d > 0) {
      const t = (step - acc) / d, q = { x: prev.x + (p.x - prev.x) * t, y: prev.y + (p.y - prev.y) * t };
      out.push(q); prev = q; d = Math.hypot(p.x - prev.x, p.y - prev.y); acc = 0;
    }
    acc += d; prev = p;
  }
  if (out.length < 2 || Math.hypot(out[out.length - 1].x - st[st.length - 1].x, out[out.length - 1].y - st[st.length - 1].y) > step / 3) out.push(st[st.length - 1]);
  return out;
}

/**
 * What one stroke is: { kind: 'dot'|'line'|'circle'|'square'|'triangle'|'zigzag'|'loop'|'scribble', dir ('down'|'across'|'slant'
 * for a line), closed, corners, box: { x, y, w, h }, center: { x, y }, length, from, to }.
 */
function shapeOf(st) {
  const pts = st || [];
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const box = pts.length ? { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) } : { x: 0, y: 0, w: 0, h: 0 };
  const center = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  let length = 0;
  for (let i = 1; i < pts.length; i++) length += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  const base = { box, center, length, from: pts[0] || null, to: pts[pts.length - 1] || null, closed: false, corners: 0 };
  if (pts.length < 2 || length < 16) return Object.assign(base, { kind: 'dot' });
  const size = Math.max(box.w, box.h), r = lxResample(pts, Math.max(4, length / 64));
  const a = r[0], b = r[r.length - 1], gap = Math.hypot(b.x - a.x, b.y - a.y);
  const closed = gap <= Math.max(24, 0.22 * size) && length > 2.2 * size;
  // Corners: where the heading turns sharply over a short window. A closed stroke is read round its join, so the
  // corner where it starts counts like any other.
  const ring = closed ? r.slice(0, -1) : r, n = ring.length, win = Math.max(2, Math.round(n / 16)), turns = [];
  const at = (i) => ring[closed ? ((i % n) + n) % n : i];
  for (let i = closed ? 0 : win; i < (closed ? n : n - win); i++) {
    const p0 = at(i - win), p1 = at(i), p2 = at(i + win);
    const h1 = Math.atan2(p1.y - p0.y, p1.x - p0.x), h2 = Math.atan2(p2.y - p1.y, p2.x - p1.x);
    let t = Math.abs(h2 - h1); if (t > Math.PI) t = 2 * Math.PI - t;
    turns.push(t);
  }
  let corners = 0;
  const sharp = turns.map((t) => t >= 0.95);
  if (closed && sharp.every(Boolean)) corners = 0;
  else {
    // Count runs of sharp turns; on a closed stroke a run may wrap from the end to the start.
    for (let i = 0; i < sharp.length; i++) if (sharp[i] && !sharp[i - 1 < 0 ? (closed ? sharp.length - 1 : -1) : i - 1]) corners += 1;
  }
  // A line: every point near the chord from start to end, however much the finger wobbled along it.
  const dev = gap > 0 ? Math.max(...r.map((p) => Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / gap)) : Infinity;
  if (gap >= 0.8 * size && dev <= Math.max(10, 0.12 * gap)) {
    const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
    return Object.assign(base, { kind: 'line', dir: dy > 2 * dx ? 'down' : dx > 2 * dy ? 'across' : 'slant', corners: 0 });
  }
  if (closed) {
    // A closing join reads as a corner when the stroke starts mid-side; count corners away from the join only.
    const rad = r.map((p) => Math.hypot(p.x - center.x, p.y - center.y)), mean = rad.reduce((s, v) => s + v, 0) / rad.length;
    const spread = Math.sqrt(rad.reduce((s, v) => s + (v - mean) * (v - mean), 0) / rad.length) / (mean || 1);
    const sides = Math.min(corners, 4);
    if (corners >= 3 && corners <= 5 && spread > 0.06) return Object.assign(base, { kind: corners === 3 ? 'triangle' : 'square', closed, corners });
    if (spread < 0.2 && corners <= 2) return Object.assign(base, { kind: 'circle', closed, corners });
    if (sides >= 3) return Object.assign(base, { kind: corners === 3 ? 'triangle' : 'square', closed, corners });
    return Object.assign(base, { kind: corners > 6 ? 'scribble' : 'loop', closed, corners });
  }
  if (corners >= 3 && length < 4 * (box.w + box.h)) return Object.assign(base, { kind: 'zigzag', corners });
  return Object.assign(base, { kind: corners > 6 ? 'scribble' : 'loop', closed: false, corners });
}

/** Whether two strokes make a cross: one down line and one across line whose middles cross. Returns the crossing point or null. */
function crossOf(s1, s2) {
  const a = shapeOf(s1), b = shapeOf(s2);
  const down = a.kind === 'line' && a.dir === 'down' ? a : b.kind === 'line' && b.dir === 'down' ? b : null;
  const across = down === a ? b : a;
  if (!down || across.kind !== 'line' || across.dir !== 'across') return null;
  const x = down.center.x, y = across.center.y;
  const inX = x > across.box.x + across.box.w * 0.15 && x < across.box.x + across.box.w * 0.85;
  const inY = y > down.box.y + down.box.h * 0.15 && y < down.box.y + down.box.h * 0.85;
  return inX && inY ? { x, y } : null;
}

/** Whether a point is inside a closed stroke (even-odd rule). */
function encloses(st, p) {
  let inside = false;
  for (let i = 0, j = st.length - 1; i < st.length; j = i++) {
    const a = st[i], b = st[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

// ---------------------------------------------------------------------------------------------------------------
// Stacking (12-12): blocks that stand or fall like real ones. settleStack works out where each block ends up when they
// are let go in order at the x the child chose: it lands on what is under it, and it falls off when its middle is not
// over what holds it, or when what holds it is a ball or a cone. Pure: call it on every render from the drops.
// ---------------------------------------------------------------------------------------------------------------
/**
 * settleStack(drops, ground) with drops [{ id, x (middle), w, h, shape: 'box'|'ball'|'cone' }] in the order let go, and
 * ground the y of the floor. Returns [{ id, x, y (bottom), w, h, shape, fell, on (id or null) }] in the same order, and
 * .height (how high the standing stack reaches, in units above the ground) on the array.
 */
function settleStack(drops, ground) {
  const out = [];
  for (const d of drops || []) {
    const left = d.x - d.w / 2, right = d.x + d.w / 2;
    const under = out.filter((b) => !b.fell && b.x - b.w / 2 < right - 2 && b.x + b.w / 2 > left + 2);
    let top = ground, holders = [];
    for (const b of under) { const t = b.y - b.h; if (t < top - 0.5) { top = t; holders = [b]; } else if (Math.abs(t - top) <= 0.5) holders.push(b); }
    let fell = false;
    if (holders.length) {
      const lo = Math.min(...holders.map((b) => b.x - b.w / 2)), hi = Math.max(...holders.map((b) => b.x + b.w / 2));
      fell = holders.some((b) => b.shape === 'ball' || b.shape === 'cone') || d.x < lo || d.x > hi;
    }
    if (fell) {
      const side = holders.length && d.x < (Math.min(...holders.map((b) => b.x - b.w / 2)) + Math.max(...holders.map((b) => b.x + b.w / 2))) / 2 ? -1 : 1;
      const hx = holders.length ? (side < 0 ? Math.min(...holders.map((b) => b.x - b.w / 2)) - d.h / 2 - 6 : Math.max(...holders.map((b) => b.x + b.w / 2)) + d.h / 2 + 6) : d.x;
      out.push({ id: d.id, x: hx, y: ground, w: d.w, h: d.h, shape: d.shape || 'box', fell: true, on: null, side });
    } else {
      out.push({ id: d.id, x: d.x, y: top, w: d.w, h: d.h, shape: d.shape || 'box', fell: false, on: holders.length ? holders[0].id : null });
    }
  }
  out.height = out.filter((b) => !b.fell).reduce((m, b) => Math.max(m, ground - (b.y - b.h)), 0);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Press and hold (12-13): a thing that fills, grows, pours or drives while the child keeps a finger on it, and stops
// when they let go. The program turns the time held into its world (a balloon's size, juice in a cup, a car's road) and
// commits it when the finger comes up, so stopping in time is the child's own act. Taps count as very short holds.
// ---------------------------------------------------------------------------------------------------------------
function useHold(opts) {
  const max = (opts && opts.max) || 0, rel = React.useRef(null);
  rel.current = opts && opts.onRelease;
  const [held, setHeld] = React.useState(null);
  const [ms, setMs] = React.useState(0);
  const [total, setTotal] = React.useState({});
  const [count, setCount] = React.useState(0);
  const cur = React.useRef({ id: null, t0: 0, finger: null });
  React.useEffect(() => {
    if (held === null) return;
    let raf = 0;
    const tick = () => { const t = performance.now() - cur.current.t0; setMs(Math.round(max ? Math.min(max, t) : t)); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [held]);
  const end = (e) => {
    const c = cur.current;
    if (c.id === null || (e && c.finger != null && e.pointerId !== c.finger)) return;
    const t = Math.round(max ? Math.min(max, performance.now() - c.t0) : performance.now() - c.t0), id = c.id;
    cur.current = { id: null, t0: 0, finger: null };
    setHeld(null); setMs(0); setCount((n) => n + 1);
    setTotal((o) => Object.assign({}, o, { [id]: (o[id] || 0) + t }));
    if (rel.current) rel.current(id, t);
  };
  const bind = (id) => ({
    id,
    style: { cursor: 'pointer', touchAction: 'none', WebkitTouchCallout: 'none', userSelect: 'none' },
    onPointerDown: (e) => {
      if (cur.current.id !== null) return;
      e.preventDefault(); e.stopPropagation();
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* a synthetic event has no pointer to hold */ }
      cur.current = { id, t0: performance.now(), finger: e.pointerId };
      setMs(0); setHeld(id);
    },
    onPointerUp: end, onPointerCancel: end, onLostPointerCapture: end,
    onContextMenu: (e) => e.preventDefault(),
  });
  return { held, ms, total, count, bind };
}

// ---------------------------------------------------------------------------------------------------------------
// Drawn scenes (12-22): machines drawn as SVG in 3D with real light and shadow (qa/drawings/scenes/<name>), in layers
// that share one camera. The program says what moment of its movement each layer shows, which parts are there and where
// the layer stands; the child's own things (cards, places to tap) go on top as SVG children.
// ---------------------------------------------------------------------------------------------------------------
const lxDrawn = {};
function DrawnLayer({ svg, seconds, state }) {
  const host = React.useRef(null), parts = React.useRef(null), clocks = React.useRef([]);
  React.useLayoutEffect(() => {
    // A shadow tree per layer, so the styles and ids of two drawings cannot meet.
    const root = host.current.shadowRoot || host.current.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>svg{width:100%;height:100%;display:block;overflow:visible}</style><style></style>' + svg;
    parts.current = root.querySelectorAll('style')[1];
    clocks.current = root.getAnimations ? root.getAnimations() : [];
    clocks.current.forEach((a) => a.pause());
  }, [svg]);
  const time = state.time || 0, hide = (state.hide || []).join(' ');
  React.useLayoutEffect(() => { clocks.current.forEach((a) => { a.currentTime = time * seconds * 1000; }); }, [svg, time]);
  React.useLayoutEffect(() => { parts.current.textContent = hide ? hide.split(' ').map((p) => '[data-part="' + p + '"]{opacity:0}').join('') : ''; }, [svg, hide]);
  return <div ref={host} style={{ position: 'absolute', inset: 0, zIndex: state.z || 0, pointerEvents: 'none', transform: 'translate(' + (state.x || 0) + '%,' + (state.y || 0) + '%) scale(' + (state.size || 1) + ')', transition: state.ms ? 'transform ' + state.ms + 'ms ' + (state.ease || 'ease-in-out') : 'none' }} />;
}
function DrawnScene({ scene, w, h, box, layers, onReady, children }) {
  const [art, setArt] = React.useState(lxDrawn[scene] || null);
  React.useEffect(() => {
    if (lxDrawn[scene]) { setArt(lxDrawn[scene]); return; }
    const on = (e) => { if (e.detail.name === scene) { lxDrawn[scene] = e.detail.art; setArt(e.detail.art); } };
    window.addEventListener('lumina-drawn', on);
    if (window.lumina && window.lumina.drawn) window.lumina.drawn(scene);
    return () => window.removeEventListener('lumina-drawn', on);
  }, [scene]);
  React.useEffect(() => { if (art && onReady) onReady(); }, [art]);
  const b = box || { x: 0, y: 0, w }, k = art ? b.w / art.width : 1, ax = art && art.axes;
  // Where a point of the scene (metres along x, toward the child z, up y) is on the stage.
  const place = (x, z, y) => { const o = [0, 1].map((i) => ax.o[i] + ax.x[i] * x + ax.z[i] * (z || 0) + ax.y[i] * (y || 0)); return { x: b.x + o[0] * k, y: b.y + o[1] * k }; };
  // A layer moved in metres (at: [x, z]) and by a hand in stage units (dx, dy), as percentages of the picture.
  const shift = (s) => { if (!s.at && !s.dx && !s.dy) return s; const m = s.at || [0, 0]; return Object.assign({}, s, { x: (ax.x[0] * m[0] + ax.z[0] * m[1] + (s.dx || 0) / k) / art.width * 100, y: (ax.x[1] * m[0] + ax.z[1] * m[1] + (s.dy || 0) / k) / art.height * 100 }); };
  const shown = layers || {}, picked = Object.keys(shown).filter((n) => shown[n].use);
  return <div style={{ position: 'relative', width: '100%', aspectRatio: w + ' / ' + h, overflow: 'hidden', isolation: 'isolate', borderRadius: 14, userSelect: 'none', WebkitUserSelect: 'none', background: art && art.night ? 'radial-gradient(110% 100% at 50% 45%,#0e1830,#0b1224 70%)' : 'radial-gradient(120% 90% at 50% 0,#17335f,#0f2345 55%,#0f172a)' }}>
    {art && <div style={{ position: 'absolute', left: (b.x / w * 100) + '%', top: (b.y / h * 100) + '%', width: (b.w / w * 100) + '%', aspectRatio: art.width + ' / ' + art.height, isolation: 'isolate' }}>
      {(picked.length ? picked : Object.keys(art.layers)).map((n) => { const st = shown[n] || {}, file = st.use || n; return <DrawnLayer key={n} svg={art.layers[file]} seconds={art.seconds[file]} state={shift(st)} />; })}
    </div>}
    <svg viewBox={'0 0 ' + w + ' ' + h} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'manipulation' }}>{typeof children === 'function' ? (art ? children(place) : null) : children}</svg>
  </div>;
}

// ---------------------------------------------------------------------------------------------------------------
// Machines (12-25): the library's machines in pieces, seen from the side and facing right, for a page in which one bends,
// tips, carries or is any length (qa/drawings/machines). A piece turns about its pin like the real one.
// ---------------------------------------------------------------------------------------------------------------
const lxMachines = {};
function useMachines(group) {
  const again = React.useState(0)[1];
  React.useEffect(() => {
    if (lxMachines[group]) return;
    const name = 'machines-' + group, on = (e) => { if (e.detail.name === name && e.detail.art) { lxMachines[group] = e.detail.art.pieces; again((n) => n + 1); } };
    window.addEventListener('lumina-drawn', on);
    if (window.lumina && window.lumina.drawn) window.lumina.drawn(name);
    return () => window.removeEventListener('lumina-drawn', on);
  }, [group]);
  return lxMachines[group] || null;
}
const lxDeg = 180 / Math.PI;
// Three ways to place a piece: s (units to a metre) with its pin at x, y, turned to an angle; to, from pin to pin between two
// points; or w and h, the box the thing itself fills (only one of them keeps its shape).
function Machine({ part, x, y, s, pin, angle, turn, to, w, h, id, style }) {
  const [group, name] = part.split('/'), art = useMachines(group), p = art && art[name], EDGE = 0.14; // the glow round it, in metres
  if (!p) return null;
  const X = x || 0, Y = y || 0;
  let place;
  if (to) {
    const a = p.pins.heel, b = p.pins.tip, l0 = Math.hypot(b[0] - a[0], b[1] - a[1]), l = Math.hypot(to.x - X, to.y - Y);
    place = 'translate(' + X + ' ' + Y + ') rotate(' + Math.atan2(to.y - Y, to.x - X) * lxDeg + ') scale(' + l / l0 + ' ' + (s || l / l0) + ') rotate(' + -Math.atan2(b[1] - a[1], b[0] - a[0]) * lxDeg + ') translate(' + -a[0] + ' ' + -a[1] + ')';
  } else if (w || h) {
    const iw = p.w - 2 * EDGE, ih = p.h - 2 * EDGE, kx = w ? w / iw : h / ih, ky = h ? h / ih : w / iw;
    place = 'translate(' + X + ' ' + Y + ') scale(' + kx + ' ' + ky + ') translate(' + -EDGE + ' ' + -EDGE + ')';
  } else {
    const a = p.pins[pin || 'o'], deg = (turn || 0) + (angle == null ? 0 : (p.turned || 0) - angle);
    place = 'translate(' + X + ' ' + Y + ') rotate(' + deg + ') scale(' + (s || 1) + ') translate(' + -a[0] + ' ' + -a[1] + ')';
  }
  return <g id={id} style={Object.assign({ pointerEvents: 'none' }, style)}><image href={p.src} width={p.w} height={p.h} preserveAspectRatio="none" transform={place} /></g>;
}
// A whole excavator standing at x, y. reach is where its wrist is; the arm bends to get there. curl turns the bucket: 0 hangs open
// toward the machine, 80 holds a load. elbow fixes that joint too, and the arm is drawn from joint to joint.
function Digger({ x, y, s, reach, curl, full, elbow, bucket }) {
  const art = useMachines('digger');
  if (!art) return null;
  const pins = art.house.pins, S = s || 28, heel = { x: x + (pins.heel[0] - pins.o[0]) * S, y: y + (pins.heel[1] - pins.o[1]) * S };
  const long = (p) => Math.hypot(p.pins.tip[0] - p.pins.heel[0], p.pins.tip[1] - p.pins.heel[1]) * S, L1 = long(art.boom), L2 = long(art.stick);
  const want = reach || { x: heel.x + L1 * 0.95, y: heel.y - S }, far = Math.hypot(want.x - heel.x, want.y - heel.y) || 1, d = elbow ? far : Math.max(L1 - L2 + 4, Math.min(L1 + L2 - 4, far));
  const wrist = { x: heel.x + (want.x - heel.x) * d / far, y: heel.y + (want.y - heel.y) * d / far };
  const up = Math.atan2(heel.y - wrist.y, wrist.x - heel.x) + Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
  const bend = elbow || { x: heel.x + L1 * Math.cos(up), y: heel.y - L1 * Math.sin(up) };
  const a1 = Math.atan2(heel.y - bend.y, bend.x - heel.x), a2 = Math.atan2(bend.y - wrist.y, wrist.x - bend.x), a3 = (-90 - (curl == null ? 40 : curl)) / lxDeg;
  const at = (p, a, u, v) => ({ x: p.x + S * (u * Math.cos(a) - v * Math.sin(a)), y: p.y - S * (u * Math.sin(a) + v * Math.cos(a)) });
  const bar = (a, b, w, c) => <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={c} strokeWidth={w * S} strokeLinecap="round" />;
  const ram = (a, b, r) => { const m = { x: a.x + (b.x - a.x) * 0.58, y: a.y + (b.y - a.y) * 0.58 }; return <g>{bar(a, b, r * 1.1, '#eaf1fb')}{bar(a, m, r * 2.5, '#ffe28a')}{bar(a, m, r * 1.9, '#a87a0c')}</g>; };
  const p0 = at(wrist, a2, -0.45, 0), p1 = at(wrist, a3, 0.02, 0.42), dx = p1.x - p0.x, dy = p1.y - p0.y, l = Math.hypot(dx, dy) || 1, q = Math.sqrt(Math.max(0.01, 0.36 - Math.pow(Math.min(1.18, l / S) / 2, 2))) * S;
  const j = { x: p0.x + dx / 2 + dy / l * q, y: p0.y + dy / 2 - dx / l * q };
  return <g style={{ pointerEvents: 'none' }}>
    <Machine part="digger/tracks" x={x} y={y} s={S} />
    {bucket === false ? null : <g><Machine part={full ? 'digger/bucket-full' : 'digger/bucket'} pin="heel" x={wrist.x} y={wrist.y} s={S} angle={a3 * lxDeg} />{bar(j, p1, 0.17, '#ffd34d')}{bar(j, p1, 0.12, '#a87a0c')}</g>}
    <Machine part="digger/stick" x={bend.x} y={bend.y} to={wrist} s={S} />
    {bucket === false ? null : <g>{ram(at(bend, a2, 0.46, 0.56), j, 0.078)}{bar(p0, j, 0.17, '#ffd34d')}{bar(p0, j, 0.12, '#a87a0c')}</g>}
    {elbow ? null : ram(at(heel, a1, 2.72, 1.42), at(bend, a2, -0.72, 0.3), 0.09)}
    <Machine part="digger/boom" x={heel.x} y={heel.y} to={bend} s={S} />
    {ram(at(heel, 0, 0.62, -0.42), at(heel, a1, 2.35 * Math.hypot(bend.x - heel.x, bend.y - heel.y) / L1, 0.62), 0.085)}
    <Machine part="digger/house" x={x} y={y} s={S} />
  </g>;
}

// ---------------------------------------------------------------------------------------------------------------
// Drawn things (12-23): <Drawn> is an svg <text> that shows Lumina's own drawing of the thing when its child is an emoji
// we have drawn (components/lumina/things). Same props, same place, same size as the text. All or none on a page: when
// one emoji has no drawing, or the drawings do not come, every Drawn shows its emoji, since one drawing among emoji is a
// hint. Anything else inside it (a word, a number) is drawn as text.
// ---------------------------------------------------------------------------------------------------------------
const lxPics = { have: {}, ask: [], plain: false, timer: 0, on: new Set() };
function lxPicsChanged() { lxPics.on.forEach((f) => f()); }
function lxGotPics(e) {
  clearTimeout(lxPics.timer);
  Object.keys(e.detail).forEach((k) => { if (e.detail[k]) lxPics.have[k] = e.detail[k]; else lxPics.plain = true; });
  lxPicsChanged();
}
function lxWantPic(e) {
  if (lxPics.have[e] || lxPics.ask.includes(e) || (window.__lumina && window.__lumina.pics.includes(e))) return;
  window.addEventListener('lumina-pics', lxGotPics); // the same function again is not added twice
  lxPics.ask.push(e);
  if (lxPics.ask.length > 1) return;
  queueMicrotask(() => {
    const list = lxPics.ask; lxPics.ask = [];
    if (!window.lumina || !window.lumina.pics) { lxPics.plain = true; lxPicsChanged(); return; }
    window.lumina.pics(list);
    clearTimeout(lxPics.timer);
    lxPics.timer = setTimeout(() => { lxPics.plain = true; lxPicsChanged(); }, 2000);
  });
}
const lxOneEmoji = (c) => { const s = typeof c === 'string' ? c.trim().replace(/\uFE0F/g, '') : ''; return s && /\p{Extended_Pictographic}/u.test(s) && !/[\p{L}\p{N}\s]/u.test(s) ? s : ''; };
function Drawn(props) {
  // thing names a library drawing that no emoji shows (a dump truck). It is no emoji's twin, so a missing emoji does not hide it.
  // lift: a pale rim close round it, for a dark or thin thing on a deep ground (the same as LuminaDrawnSvg's).
  const { children, thing, lift, fontSize, textAnchor, dominantBaseline, x, y, ...rest } = props;
  const e = thing ? ':' + thing : lxOneEmoji(children), again = React.useState(0)[1];
  React.useLayoutEffect(() => { const f = () => again((n) => n + 1); lxPics.on.add(f); return () => { lxPics.on.delete(f); }; }, []);
  React.useLayoutEffect(() => { if (e) lxWantPic(e); }, [e]);
  const pic = e && (thing || !lxPics.plain) ? lxPics.have[e] : null;
  if (!pic) return <text {...rest} x={x} y={y} fontSize={fontSize} textAnchor={textAnchor} dominantBaseline={dominantBaseline} opacity={e && !lxPics.plain ? 0 : props.opacity}>{children}</text>;
  const F = parseFloat(fontSize) || 16, w = pic.w * F, h = pic.h * F, X = parseFloat(x) || 0, Y = parseFloat(y) || 0;
  const mid = dominantBaseline === 'middle' || dominantBaseline === 'central' ? Y : Y - 0.35 * F;
  // A thing stands where the emoji's foot was, so a low wide one does not float above its ground.
  const top = mid + Math.min(0.55 * F - h / 2, 0.15 * F) - h / 2;
  return <image {...rest} style={lift ? { filter: 'brightness(1.15) drop-shadow(0 0 1px #fff) drop-shadow(0 0 4px rgba(255,255,255,0.5))', ...rest.style } : rest.style} href={pic.src} data-thing={pic.id} x={X - (textAnchor === 'middle' ? w / 2 : textAnchor === 'end' ? w : 0)} y={top} width={w} height={h} preserveAspectRatio="none" />;
}

// ---------------------------------------------------------------------------------------------------------------
// Spin (12-23): a real thing the child turns with a finger and sees from every side, as live SVG (spinSource.ts).
// onTurn(view) tells which side faces the child, for a scene or a goal.
// ---------------------------------------------------------------------------------------------------------------
// riders are small animals standing around it (slot: thing); onTap says who was tapped, onRest who can be seen now.
const lxSpins = {};
/** The side the child sees of a thing whose front shows at yaw front. */
function lxSide(yaw, pitch, front) { if (pitch > 55) return 'top'; if (pitch < -18) return 'underneath'; const a = (((yaw - front) % 360) + 540) % 360 - 180; return Math.abs(a) <= 45 ? 'front' : Math.abs(a) >= 135 ? 'back' : 'side'; }
function Spin({ id, thing, yaw, pitch, idle, low, high, zoom, turnTo, onTurn, riders, marks, onTap, onRest, label, style }) {
  const name = id || 'spin', who = Object.entries(riders || {}), want = [thing].concat(who.map((r) => r[1])), key = want.join(), stand = who.map((r) => r.join(':')).join(), lit = (marks || []).join();
  const svg = React.useRef(null), spin = React.useRef(null), tell = React.useRef({}), [got, setGot] = React.useState(0), [model, setModel] = React.useState(null), [at, setAt] = React.useState({});
  tell.current = { onTurn, onTap, onRest };
  React.useEffect(() => {
    const on = (e) => { const n = e.detail.name; if (n.slice(0, 5) === 'spin/') { lxSpins[n.slice(5)] = e.detail.art; setGot((k) => k + 1); } };
    window.addEventListener('lumina-drawn', on);
    want.forEach((t) => { if (!lxSpins[t] && window.lumina && window.lumina.drawn) window.lumina.drawn('spin/' + t); });
    return () => window.removeEventListener('lumina-drawn', on);
  }, [key]);
  const ready = want.every((t) => lxSpins[t]);
  React.useEffect(() => { setModel(ready ? Spin3D.read(lxSpins[thing]) : null); }, [ready, thing]);
  // Each rider is read for its own place, so two of one animal can stand at once.
  const ride = React.useMemo(() => (ready ? who.map((r) => ({ slot: r[0], model: Spin3D.read(lxSpins[r[1]]) })) : []), [ready, stand]);
  const list = () => ride.map((r) => Object.assign({ mark: lit.split(',').indexOf(r.slot) >= 0 }, r));
  React.useEffect(() => {
    if (!model) return;
    const front = model.front, say = (v) => { setAt({}); if (tell.current.onTurn) tell.current.onTurn({ side: lxSide(v.yaw, v.pitch, front), yaw: v.yaw - front, pitch: v.pitch, held: v.held }); };
    const s = spin.current = Spin3D.mount(svg.current, model, { yaw: front + (yaw == null ? -60 : yaw), pitch, idle, low, high, zoom, riders: list(), onTurn: say,
      onTap: (w) => { if (tell.current.onTap) tell.current.onTap(w); }, onRest: (a) => { setAt(a); if (tell.current.onRest) tell.current.onRest(Object.keys(a).filter((k) => a[k].seen > 0.2)); } });
    say(Object.assign({ held: false }, s.view));
    return () => { spin.current = null; s.stop(); };
  }, [model]);
  React.useEffect(() => { if (spin.current) spin.current.ride(list()); }, [ride, lit, model]);
  const to = !turnTo ? null : typeof turnTo === 'object' ? turnTo : { front: { yaw: 0, pitch: 10 }, side: { yaw: -90, pitch: 10 }, back: { yaw: 180, pitch: 10 }, top: { yaw: -60, pitch: 72 }, underneath: { yaw: -60, pitch: -26 } }[turnTo];
  React.useEffect(() => { const s = spin.current; if (!to || !s) return; const now = s.view.yaw, goal = model.front + to.yaw; s.turnTo({ yaw: now + ((((goal - now) % 360) + 540) % 360) - 180, pitch: to.pitch }); }, [to && to.yaw, to && to.pitch, model]);
  return <svg id={name} ref={svg} viewBox="0 0 10000 10000" tabIndex={0} role="img" aria-label={label || thing} style={Object.assign({ width: '100%', aspectRatio: '1 / 1', display: 'block', touchAction: 'none' }, style)}>
    <g style={{ cursor: 'pointer' }}>{Object.keys(at).filter((k) => at[k].seen > 0.2).map((k) => <circle key={k} id={name + '-' + k} cx={at[k].x} cy={at[k].y} r="750" fill="transparent" />)}</g>
  </svg>;
}

// ---------------------------------------------------------------------------------------------------------------
// Views (12-24): a thing in the views Lumina draws of it (things/views.json): whole, its parts each in one colour, or its
// inside, all from one place so one fades into the next. A finger on a part finds it by the part's own shape, with a
// little room round it for a small hand. Nothing is written on it: the tutor says the name (lumina.say({ part, of })).
// ---------------------------------------------------------------------------------------------------------------
const lxViews = {};
const lxPartId = (id, name) => id + '-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
/** The outline of a shape without its holes, so a ladder is not lit round every rung. */
function lxOuter(d) {
  const rings = d.split('M').filter(Boolean).map((s) => { const p = s.replace('Z', '').split('L').map((q) => q.split(' ').map(Number)); return { s, a: p.reduce((n, q, i) => { const r = p[(i + 1) % p.length]; return n + q[0] * r[1] - r[0] * q[1]; }, 0) }; });
  const main = rings.reduce((m, r) => (Math.abs(r.a) > Math.abs(m) ? r.a : m), 0);
  return rings.filter((r) => r.a * main > 0).map((r) => 'M' + r.s).join('');
}
function Views({ id, thing, view, lit, onTap, onReady, label, style, children }) {
  const name = id || 'part', key = 'view/' + thing, svg = React.useRef(null), [art, setArt] = React.useState(lxViews[thing] || null), way = view || 'whole';
  React.useEffect(() => {
    if (lxViews[thing]) { setArt(lxViews[thing]); return; }
    const on = (e) => { if (e.detail.name === key) { lxViews[thing] = e.detail.art; setArt(e.detail.art); } };
    window.addEventListener('lumina-drawn', on);
    window.lumina.drawn(key);
    return () => window.removeEventListener('lumina-drawn', on);
  }, [thing]);
  // The whole thing is touched by its parts too: it stands just as its parts view does.
  const touch = way === 'whole' && art && art.views.parts ? 'parts' : way, parts = art && art.views[touch] ? art.views[touch].labels.filter((l) => l.area) : [];
  React.useEffect(() => { if (art && onReady) onReady({ whole: [], parts: [], inside: [], ...Object.fromEntries(Object.keys(art.views).map((v) => [v, art.views[v].labels.map((l) => ({ name: l.name, color: l.color }))])) }); }, [art]);
  const [bx, by, bw, bh] = art ? art.box : [0, 0, 1000, 730], on = parts.find((l) => l.name === lit), mask = name + '-lit-' + way, far = { x: bx - bw * 2, y: by - bh, width: bw * 5, height: bh * 3 }; // past the picture, which stands in the middle of a wide screen when it is tall
  const tap = (e) => {
    if (!onTap) return;
    const p = svgPoint(svg.current, e), at = svg.current.createSVGPoint(); at.x = p.x; at.y = p.y;
    const px = 1 / ((svg.current.getScreenCTM() || {}).a || 1); // one pixel of the screen, so a phone gives a finger as much room
    const shapes = parts.map((l) => { const el = svg.current.querySelector('[data-shape="' + lxPartId(name, l.name) + '"]'), b = el.getBBox(); return { l, el, size: b.width * b.height }; }).sort((a, b) => a.size - b.size);
    const near = (s, room) => { s.el.setAttribute('stroke-width', room * 2); return s.el.isPointInStroke(at); };
    // A small part is easy to miss by a little, so it wins just beside its edge; then the part under the finger; then the nearest one.
    const over = shapes.find((s) => s.el.isPointInFill(at)), small = shapes.find((s) => s.size < bw * bh * 0.012 && near(s, Math.max(bw * 0.012, 5 * px)));
    // The spot the part is named at is always that part, even a thin rope or a spring with a gear behind it.
    const spot = parts.map((l) => ({ l, d: Math.hypot(bx + l.x / 100 * bw - p.x, by + l.y / 100 * bh - p.y) })).filter((s) => s.d < 7 * px).sort((a, b) => a.d - b.d)[0];
    const hit = spot || small || over || shapes.find((s) => near(s, bw * 0.02)) || shapes.find((s) => near(s, Math.max(bw * 0.045, 22 * px)));
    onTap(hit ? hit.l.name : null, p);
  };
  return <svg id={name + '-view-of-it'} ref={svg} viewBox={[bx, by, bw, bh].join(' ')} role="img" aria-label={label || thing} onPointerUp={tap}
    style={Object.assign({ width: '100%', height: 'auto', maxHeight: 620, display: 'block', touchAction: 'manipulation', userSelect: 'none', WebkitUserSelect: 'none', borderRadius: 14, background: 'radial-gradient(110% 100% at 50% 40%, #16233f 0%, #0b1224 70%)', cursor: onTap ? 'pointer' : 'default' }, style)}>
    {art && ['whole', 'parts', 'inside'].filter((v) => art.views[v]).map((v) => <image key={v} href={art.views[v].src} x={bx} y={by} width={bw} height={bh} style={{ opacity: v === way ? 1 : 0, transition: 'opacity .7s ease', pointerEvents: 'none' }} />)}
    {on && <g style={{ pointerEvents: 'none' }}>
      <defs><mask id={mask} maskUnits="userSpaceOnUse" {...far}><rect {...far} fill="#fff" /><path d={on.area} fillRule="evenodd" fill="#000" stroke="#000" strokeWidth="5" /></mask></defs>
      <rect {...far} fill="#050b18" opacity="0.66" mask={'url(#' + mask + ')'} />
      <path d={on.area} fillRule="evenodd" fill="#fff" fillOpacity="0.12" stroke={on.color} strokeWidth="16" strokeOpacity="0.3" strokeLinejoin="round" /><path d={lxOuter(on.area)} fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
    </g>}
    {parts.map((l) => <path key={way + l.name} data-shape={lxPartId(name, l.name)} d={l.area} fillRule="evenodd" fill="transparent" stroke="transparent" style={{ pointerEvents: 'none' }} />)}
    {parts.map((l) => <circle key={way + l.name} id={lxPartId(name, l.name)} cx={bx + l.x / 100 * bw} cy={by + l.y / 100 * bh} r={bw * 0.03} fill="transparent" />)}
    {typeof children === 'function' ? (art ? children({ x: bx, y: by, w: bw, h: bh, parts }) : null) : children}
  </svg>;
}

// ---------------------------------------------------------------------------------------------------------------
// Live3D (12-23): live 3D drawn with WebGL (scripts/live-canvas.mjs), such as a dog that watches the child's hand. The
// program keeps the truth in React state and tells the handle; the handle only shows it. The drawing stays up between
// the problems of a canvas: the next problem gets the same handle, after its reset(options).
// ---------------------------------------------------------------------------------------------------------------
const lxLive = { thing: null, canvas: null, handle: null, wait: null };
function lxLiveUp(thing, options) {
  const L = lxLive;
  if (L.thing === thing) return L.wait;
  if (L.handle && L.handle.stop) L.handle.stop();
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none';
  L.thing = thing; L.canvas = canvas; L.handle = null;
  L.wait = new Promise((ok, no) => {
    const name = 'live/' + thing, on = (e) => { if (e.detail.name === name) end(e.detail.art); };
    const end = (art) => { clearTimeout(late); window.removeEventListener('lumina-drawn', on); if (art) ok(art); else no(new Error('the live 3D "' + thing + '" did not load')); };
    const late = setTimeout(() => end(null), 12000); // a child does not wait longer for a slow network
    window.addEventListener('lumina-drawn', on);
    window.lumina.drawn(name);
  }).then((art) => {
    const s = document.createElement('script');
    s.textContent = art.js;
    document.head.appendChild(s);
    return window.LuminaLive[thing].mount(canvas, art.bytes, options || {});
  }).then((handle) => { if (L.canvas === canvas) L.handle = handle; else if (handle.stop) handle.stop(); return handle; });
  return L.wait;
}
function Live3D({ id, thing, w, h, options, onReady, onFail, style, children }) {
  const box = React.useRef(null), tell = React.useRef({});
  tell.current = { onReady, onFail };
  React.useEffect(() => {
    let gone = false;
    const again = lxLive.thing === thing, wait = lxLiveUp(thing, options);
    box.current.appendChild(lxLive.canvas);
    wait.then((handle) => {
      window.__lumina.live = 'ready';
      if (gone) return;
      if (again && handle.reset) handle.reset(options || {});
      if (tell.current.onReady) tell.current.onReady(handle);
    }, (e) => {
      window.__lumina.live = 'failed'; // and it stays failed: the next problem is told at once
      if (gone) return;
      if (tell.current.onFail) tell.current.onFail(e); else setTimeout(() => { throw e; });
    });
    return () => { gone = true; if (lxLive.handle && lxLive.handle.pause) lxLive.handle.pause(); };
  }, [thing]);
  return <div id={id} style={Object.assign({ position: 'relative', width: '100%', aspectRatio: w + ' / ' + h, overflow: 'hidden', isolation: 'isolate', borderRadius: 14, userSelect: 'none', WebkitUserSelect: 'none', background: 'radial-gradient(120% 90% at 50% 0,#17335f,#0f2345 55%,#0f172a)' }, style)}>
    <div ref={box} style={{ position: 'absolute', inset: 0 }} />
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>{children}</div>
  </div>;
}

// ---------------------------------------------------------------------------------------------------------------
// Keys (12-13): a first keyboard for a child learning the computer. useKeys calls onKey(name, from) for a key pressed on
// a real keyboard ('space', 'enter', 'left', 'right', 'up', 'down', or a letter or digit in lower case; from is
// 'keyboard') and for a key the child taps on a keyboard drawn on the screen (press(name); from is 'screen'), so a
// tablet child does the same task. down is the key held now, for drawing it pressed.
// ---------------------------------------------------------------------------------------------------------------
function keyName(k) {
  if (k === ' ' || k === 'Spacebar') return 'space';
  if (/^Arrow/.test(k)) return k.slice(5).toLowerCase();
  return String(k).toLowerCase();
}
function useKeys(onKey) {
  const cb = React.useRef(onKey);
  cb.current = onKey;
  const [down, setDown] = React.useState(null);
  React.useEffect(() => {
    try { window.focus(); } catch (e) { /* the frame may not take focus until the child touches it */ }
    const kd = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const n = keyName(e.key);
      if (n === 'space' || ['left', 'right', 'up', 'down'].includes(n)) e.preventDefault();
      setDown(n);
      if (cb.current) cb.current(n, 'keyboard');
    };
    const ku = () => setDown(null);
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, []);
  const press = (n) => { setDown(n); setTimeout(() => setDown((d) => (d === n ? null : d)), 160); if (cb.current) cb.current(n, 'screen'); };
  return { down, press };
}

// ---------------------------------------------------------------------------------------------------------------
// Building (12-17): an open build. The child takes as many parts as the bin allows, puts each anywhere on a grid board,
// moves it, turns it, or drags it off the board to give it back. Many builds can be right; the program judges what was
// built (its shape, what it holds up, what it lets through), never one layout. settleBlocks is the world's gravity:
// pure, so the program, the gate and tests read the same build. Board cells count from the bottom left: row 0 is the
// bottom row. Positions in px are the svg's viewBox units.
// ---------------------------------------------------------------------------------------------------------------
function lxGroundAt(g, c) { return Array.isArray(g) ? (g[c] || 0) : (g || 0); }
function lxOverlap(a, b) { return a.col < b.col + b.w && b.col < a.col + a.w && a.row < b.row + b.h && b.row < a.row + a.h; }

/**
 * settleBlocks(pieces, { ground }) with pieces [{ id, col, row, w, h, cap, round }] and ground the solid height of each
 * column (a number for flat ground, or an array per column; a river is low columns between high banks). Each piece
 * drops from where it was put until it rests on the ground or on a standing piece. It stays when its middle is over
 * what holds it (a plank on two banks stays; a plank with one end on a bank falls in) and falls when what holds it is a
 * cap (a roof, a cone) or round (a wheel, a ball). Returns the pieces in the same order with row, fell, on (ids) and
 * side (-1 or 1, the way a fallen piece fell); a fallen piece lies on the ground beside where it fell and holds nothing up.
 */
function settleBlocks(pieces, opts) {
  const g = opts && opts.ground, cols = (opts && opts.cols) || 0;
  const list = (pieces || []).map((p, i) => ({ p, i }));
  list.sort((a, b) => (a.p.fell ? 1 : 0) - (b.p.fell ? 1 : 0) || a.p.row - b.p.row || a.i - b.i);
  const standing = [], out = new Array(list.length);
  for (const { p, i } of list) {
    if (p.fell) { out[i] = Object.assign({}, p, { on: [] }); continue; }
    let row = 0;
    for (let c = p.col; c < p.col + p.w; c++) {
      row = Math.max(row, lxGroundAt(g, c));
      for (const q of standing) if (c >= q.col && c < q.col + q.w && q.row + q.h <= p.row) row = Math.max(row, q.row + q.h);
    }
    const held = [], holders = [];
    for (let c = p.col; c < p.col + p.w; c++) {
      if (lxGroundAt(g, c) === row) held.push(c);
      for (const q of standing) if (c >= q.col && c < q.col + q.w && q.row + q.h === row) { held.push(c); if (!holders.includes(q)) holders.push(q); }
    }
    const lo = Math.min(...held), hi = Math.max(...held) + 1, mid = p.col + p.w / 2;
    const tips = !held.length || mid <= lo || mid >= hi;
    if (tips || holders.some((q) => q.cap || q.round)) {
      const side = held.length && mid < (lo + hi) / 2 ? -1 : 1;
      let col = held.length ? (side < 0 ? lo - p.w : hi) : p.col;
      if (cols) col = Math.max(0, Math.min(cols - p.w, col));
      let floor = 0;
      for (let c = col; c < col + p.w; c++) floor = Math.max(floor, lxGroundAt(g, c));
      out[i] = Object.assign({}, p, { col, row: floor, fell: true, side, on: [] });
    } else {
      const s = Object.assign({}, p, { row, fell: false, on: holders.map((q) => q.id) });
      standing.push(s);
      out[i] = s;
    }
  }
  return out;
}

/**
 * What a build looks like from above, for judging it: buildTop(pieces, { ground, cols }) gives { top: [height of the
 * highest solid cell + 1 in each column, ground included], built: [height built above the ground in each column],
 * height (the highest top of any standing piece), filled(col, row) (a standing piece or the ground is there),
 * open(col, fromRow, toRow) (nothing in that column between those rows), path(fromCol, toCol, step) (a thing can roll
 * along the tops from one column to the other, never climbing or dropping more than step at a time) }.
 */
function buildTop(pieces, opts) {
  const g = opts && opts.ground, cols = (opts && opts.cols) || 0;
  const up = (pieces || []).filter((p) => !p.fell);
  const top = [], built = [];
  for (let c = 0; c < cols; c++) {
    let t = lxGroundAt(g, c);
    for (const p of up) if (c >= p.col && c < p.col + p.w) t = Math.max(t, p.row + p.h);
    top.push(t); built.push(t - lxGroundAt(g, c));
  }
  const filled = (c, r) => r < lxGroundAt(g, c) || up.some((p) => c >= p.col && c < p.col + p.w && r >= p.row && r < p.row + p.h);
  const open = (c, from, to) => { for (let r = from; r < to; r++) if (filled(c, r)) return false; return true; };
  const path = (a, b, step) => {
    const s = step == null ? 1 : step, d = a <= b ? 1 : -1;
    for (let c = a; c !== b; c += d) if (Math.abs(top[c + d] - top[c]) > s) return false;
    return true;
  };
  const height = up.reduce((m, p) => Math.max(m, p.row + p.h), 0);
  return { top, built, height, filled, open, path };
}

/**
 * useBuild({ svgRef, board: { x, y, cols, rows, cell }, parts: { kind: { w, h, count, turn, cap, round } }, ground,
 *   settle, start, max, reach }) : an open build board with a bin of parts.
 * parts: the kinds in the bin; count is how many the child may take (leave it out for as many as they like); turn lets a
 *   tap on a placed piece turn it (w and h swap). max caps the pieces on the board in all. ground (as in settleBlocks)
 *   is solid: nothing is put inside it. settle(pieces) runs after every change, usually
 *   (ps) => settleBlocks(ps, { ground, cols }), so the board holds where pieces end up, not where they were let go.
 * A near miss lands: a drop goes to the nearest free place within reach cells (1.5) of where it was let go. A tap on a
 * kind in the bin picks it up and a tap on the board puts it there, for a child who cannot hold a drag. A piece dragged
 * off the board goes back to the bin.
 * Returns { pieces (every piece, fallen ones too), standing, held ({ kind, id, x, y, w, h } while dragging, for drawing
 *   it under the finger), ghost (where the held piece would come to rest, { col, row, w, h }, or null; whether it then stands is the world's to show), picked (a kind
 *   picked by a tap), left(kind), used, rect(piece) -> { x, y, w, h } on the board, svg (spread on the <svg ref>),
 *   board() (spread on a rect covering the board), bin(kind) (spread on the kind's picture in the bin), piece(id)
 *   (spread on a placed piece's <g>), remove(id), undo() }.
 */
function useBuild(opts) {
  const o = opts || {}, B = o.board, kinds = o.parts || {}, svgRef = o.svgRef, reach = o.reach == null ? 1.5 : o.reach;
  const settle = o.settle || ((ps) => ps);
  const seq = React.useRef(0);
  const make = (kind, col, row, turned) => {
    const k = kinds[kind] || { w: 1, h: 1 };
    seq.current += 1;
    return { id: kind + '-' + seq.current, kind, col, row, w: turned ? k.h : k.w, h: turned ? k.w : k.h, cap: !!k.cap, round: !!k.round, fell: false };
  };
  const [pieces, setPieces] = React.useState(() => settle((o.start || []).map((s) => make(s.kind, s.col, s.row, s.turned))));
  const history = React.useRef([]);
  const [drag, setDrag] = React.useState(null);
  const [picked, setPicked] = React.useState(null);
  const commit = (next) => { history.current = history.current.concat([pieces]).slice(-30); setPieces(settle(next)); };
  const left = (kind) => { const k = kinds[kind]; if (!k || k.count == null) return Infinity; return Math.max(0, k.count - pieces.filter((p) => p.kind === kind).length); };
  const room = () => (o.max == null ? Infinity : Math.max(0, o.max - pieces.length));
  const bottom = () => B.y + B.rows * B.cell;
  const rect = (p) => ({ x: B.x + p.col * B.cell, y: bottom() - (p.row + p.h) * B.cell, w: p.w * B.cell, h: p.h * B.cell });
  const fits = (list, cand, skip) => {
    if (cand.col < 0 || cand.row < 0 || cand.col + cand.w > B.cols || cand.row + cand.h > B.rows) return false;
    for (let c = cand.col; c < cand.col + cand.w; c++) if (cand.row < lxGroundAt(o.ground, c)) return false;
    return !list.some((q) => q.id !== skip && !q.fell && lxOverlap(q, cand));
  };
  // The nearest free place for a w x h piece whose middle is at (x, y), or null when the point is off the board.
  const spot = (x, y, w, h, skip) => {
    const fc = (x - B.x) / B.cell - w / 2, fr = (bottom() - y) / B.cell - h / 2;
    if (fc < -reach - w / 2 || fc > B.cols - w / 2 + reach || fr < -reach - h / 2 || fr > B.rows - h / 2 + reach) return null;
    const c0 = Math.round(fc), r0 = Math.round(fr), R = Math.ceil(reach) + 1, cands = [];
    for (let dc = -R; dc <= R; dc++) for (let dr = -R; dr <= R; dr++) cands.push({ col: c0 + dc, row: r0 + dr, d: Math.hypot(c0 + dc - fc, r0 + dr - fr) });
    cands.sort((a, b) => a.d - b.d);
    for (const k of cands) { if (k.d > reach + 0.75) break; const cand = { col: k.col, row: k.row, w, h }; if (fits(pieces, cand, skip)) return cand; }
    return null;
  };
  // Where a piece put at cand comes to rest when it drops straight down (before it can tip): the ghost the child sees.
  const drop = (cand, skip) => { const c = Object.assign({}, cand); while (c.row > 0 && fits(pieces, Object.assign({}, c, { row: c.row - 1 }), skip)) c.row -= 1; return c; };
  const point = (e) => svgPoint(svgRef.current, e);
  const place = (kind, cand, moving) => {
    if (moving) commit(pieces.map((p) => (p.id === moving ? Object.assign({}, p, { col: cand.col, row: cand.row, fell: false }) : p)));
    else {
      const k = kinds[kind] || {}, n = make(kind, cand.col, cand.row, cand.w !== (k.w || 1));
      commit(pieces.concat([n]));
    }
  };
  const grab = (e, d) => { e.preventDefault(); e.stopPropagation(); if (svgRef.current) svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag(Object.assign(d, { finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y })); };
  const bin = (kind) => ({
    id: 'bin-' + kind,
    style: { cursor: left(kind) > 0 && room() > 0 ? 'grab' : 'default', touchAction: 'none' },
    onPointerDown: (e) => { if (drag || left(kind) <= 0 || room() <= 0) return; const k = kinds[kind] || { w: 1, h: 1 }; grab(e, { kind, id: null, w: k.w, h: k.h }); },
  });
  const piece = (id) => ({
    id,
    style: { cursor: 'grab', touchAction: 'none' },
    onPointerDown: (e) => { if (drag) return; const p = pieces.find((q) => q.id === id); if (!p) return; grab(e, { kind: p.kind, id, w: p.w, h: p.h }); },
  });
  const board = () => ({
    id: 'board',
    onClick: (e) => {
      if (!picked) return;
      const k = kinds[picked] || { w: 1, h: 1 }, pt = point(e), cand = spot(pt.x, pt.y, k.w, k.h, null);
      if (cand && left(picked) > 0 && room() > 0) place(picked, cand, null);
      setPicked(null);
    },
  });
  const svg = {
    onPointerMove: (e) => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag((d) => (d ? Object.assign({}, d, { x: p.x, y: p.y }) : null)); },
    onPointerUp: (e) => {
      if (!drag || e.pointerId !== drag.finger) return;
      const p = point(e), d = drag;
      setDrag(null);
      if (Math.abs(p.x - d.x0) + Math.abs(p.y - d.y0) < 12) {
        if (d.id === null) { setPicked((k) => (k === d.kind ? null : d.kind)); return; }
        const cur = pieces.find((q) => q.id === d.id), k = kinds[d.kind] || {};
        if (picked && cur) { const kk = kinds[picked] || { w: 1, h: 1 }, cand = spot(p.x, p.y - B.cell, kk.w, kk.h, null); if (cand && left(picked) > 0 && room() > 0) place(picked, cand, null); setPicked(null); return; }
        if (cur && k.turn && !cur.fell && cur.w !== cur.h) {
          const t = { col: cur.col, row: cur.row, w: cur.h, h: cur.w };
          if (fits(pieces, t, cur.id)) commit(pieces.map((q) => (q.id === cur.id ? Object.assign({}, q, { w: t.w, h: t.h }) : q)));
        }
        return;
      }
      const cand = spot(p.x, p.y, d.w, d.h, d.id);
      if (cand) place(d.kind, cand, d.id);
      else if (d.id) commit(pieces.filter((q) => q.id !== d.id));
    },
    onPointerCancel: () => setDrag(null),
  };
  const cand = drag ? spot(drag.x, drag.y, drag.w, drag.h, drag.id) : null;
  const ghost = cand ? (o.settle ? drop(cand, drag.id) : cand) : null;
  return {
    pieces, standing: pieces.filter((p) => !p.fell), picked, ghost, used: pieces.length,
    held: drag ? { kind: drag.kind, id: drag.id, x: drag.x, y: drag.y, w: drag.w * B.cell, h: drag.h * B.cell } : null,
    left, rect, svg, board, bin, piece,
    remove: (id) => commit(pieces.filter((q) => q.id !== id)),
    undo: () => { const h = history.current; if (!h.length) return; history.current = h.slice(0, -1); setPieces(h[h.length - 1]); },
  };
}

`;

/** The names a display may use without declaring them, in the order the page destructures them. */
export const SDK_NAMES = ['svgPoint', 'Handle', 'Panel', 'Row', 'Stack', 'Text', 'Slider', 'Choice', 'Button', 'Readout', 'Plane', 'NumberLine', 'Bars', 'Table', 'Formula', 'PALETTE',
  'useVoice', 'useHeard', 'useVoiceHeard', 'useSaid', 'heardWord', 'playNote', 'playDrum', 'playSound', 'useBeat', 'steadyTaps', 'Buddy',
  'useDragDrop', 'useDraw', 'shapeOf', 'crossOf', 'encloses', 'settleStack', 'useHold', 'useKeys', 'settleBlocks', 'buildTop', 'useBuild', 'DrawnScene', 'Machine', 'Digger', 'Drawn', 'Spin', 'Views', 'Live3D', 'Art'];

/** The kit's source: the core, the art kit, and the names published on window for the page to destructure. */
export const SDK_SOURCE = SPIN_SOURCE + SDK_CORE + 'const ART_PIECES = ' + JSON.stringify(ART_PIECES) + ';\n' + ART_SOURCE + '\nwindow.LuminaDisplay = { ' + SDK_NAMES.join(', ') + ' };\n';

/** What the authoring agent is told about the kit: one line per component. */
export const SDK_REFERENCE = `- Panel({ title, caption, children }): the frame every display starts with.
- Row({ children, gap }), Stack({ children, gap }), Text({ children, tone: 'muted'|'good'|'bad' }).
- Slider({ label, min, max, step, value, onChange, unit, digits }): controlled; the label must be unique.
- Choice({ label, options: (string|number)[], value, onChange }): segmented buttons; the label must be unique.
- Button({ label, onClick }).
- Readout({ label, value, unit, digits, color }): a live value.
- Plane({ xMin, xMax, yMin, yMax, lines: [{ slope, intercept, color, label }], functions: [{ fn: (x) => y, color }], points: [{ x, y, label, color }], xLabel, yLabel }): coordinate plane.
- NumberLine({ min, max, step, marks: [{ value, label, color }] }).
- Bars({ items: [{ label, value, color }], max, unit, digits }): horizontal bar chart.
- Table({ headers: string[], rows: (string|number)[][] }).
- Formula({ tex, display }): typeset math from a LaTeX string, inline or as its own line ('display'); build tex from live values, e.g. tex={'y = ' + m + 'x + ' + b}. Use it for every equation, fraction, exponent or matrix; never type math as plain text.
- Handle({ id, x, y, r, color, label, onDrag: ({x, y}) => void, onDrop: ({x, y}) => void, children }): inside an <svg>, a thing the child drags; positions are in the svg's viewBox units. With children it draws them at (x, y) instead of a round handle.
- svgPoint(svgElement, pointerEvent): the event's position in the svg's viewBox units, for your own pointer handlers.
- Colors: 'cyan' | 'amber' | 'emerald' | 'pink' | 'indigo' | 'rose' | 'slate' | 'white'.
- Buddy({ id, kind: 'bear'|'dog'|'cat'|'bunny'|'lion'|'frog'|'mouse'|'fox', x, y, size, mood: 'calm'|'happy'|'sad'|'sleepy'|'surprised'|'scared'|'cross', act: 'jump'|'spin'|'dance'|'wave'|'nod'|'shake'|'sleep'|'eat'|'hide', actKey, talking, onClick }): inside an <svg>, an animated animal friend standing on (x, y), about 170 units tall at size 1. Its face shows the mood; act plays once each time actKey changes ('sleep' loops). Use it for a character the child helps, feeds, wakes or tells what to do, instead of drawing your own. Buddies are cartoons and the picture library's animals are true to life: never put both in one scene. Its mood or act is the world's reply to what the child did, never a sign that the child is right.
- playNote(note, { voice: 'bell'|'xylophone'|'pipe'|'bird', len, loud }): note is 'C4'..'G5', 'low'|'middle'|'high', or hertz. playDrum('big'|'little'|'clap'|'shaker'|'tap', { loud }). playSound('pop'|'boing'|'chime'|'whoosh'|'splash'|'munch'|'snore'). Call them from a tap or an effect; never write your own AudioContext.
- useBeat(bpm, on, { sound, beats }): a steady beat while on: { count, period, offset(at?) }; with sound, each beat plays that drum; with beats, it stops after that many. steadyTaps(tapTimes, period, tol): how many of the last taps (performance.now() times) keep that beat, each gap within tol (0.3) of the period.
- useVoice({ soft, loud }): the child's voice, for a canvas worked by speaking up or speaking softly: { level 0-1, band 'quiet'|'soft'|'loud', ms (time in this band now), softMs, loudMs, reset }. The lesson shows the child it is listening while the hook is mounted. Count time in a band (ms, softMs, loudMs), never a single frame. The level is smoothed and the band holds through the short gaps between words, so a child saying a few words softly is one soft stretch; prefer softMs/loudMs (time added up across tries) over ms for a goal a child reaches by talking.
- useVoiceHeard((voice, p) => ...): after each of the child's turns, how they used their voice as the lesson's decisions model heard it: voice is 'soft', 'ordinary', 'loud' or 'none'. Judge a soft or loud voice on this, never on useVoice's level (the mic's gain control flattens it); use useVoice only to draw the voice.
- useHeard((text, done) => ...): what the child said, lower case, while the hook is mounted; done is false while they are still talking. heardWord(text, ['red', 'blue']) is the first of those words said (a plural counts), or null. Every word the child can say also has a picture to tap, so a child who does not talk can still do the task.
- useSaid((text) => ...): the child's spoken answer after the tutor credited it, lower case. A credit usually moves on to the next problem at once, so to act out a told sentence (lumina.answer({ tell, has, example })) use useHeard((text, done) => ...) when done, the moment it is said: heardWord(text, ['big', 'small']) and heardWord(text, ['runs', 'jumps', 'sleeps']) pick what to show, so "the big dog runs" makes the big dog run, right or wrong, and never meets the goal. Show only what the words say; a word the canvas has no picture for changes nothing.
- useDragDrop({ svgRef, zones: { id: { x, y, w, h } }, reach: 40 }): things the child puts into places, for young hands. A drop lands in the zone under it or the nearest within reach; a tap on a thing picks it up and a tap on a zone puts it there. Returns { at: { item: zone|null }, held, lifted, hover, item(id), zone(id), svg, pos(id, home), inZone(zone), move }: name a picture as it is picked up, by drag or by tap, with useEffect(() => { if (dnd.lifted) lumina.say(...); }, [dnd.lifted]); spread {...dnd.svg} on the <svg ref={svgRef}>, {...dnd.item('apple')} on each thing's <g> (drawn at dnd.pos('apple', home)), {...dnd.zone('basket')} on each zone's shape. Draw a held or picked thing a little bigger; never colour a zone by whether the thing belongs there.
- useDraw({ svgRef }): finger drawing: { strokes, drawing, svg, path(stroke), clear, undo }; spread {...draw.svg} on the <svg ref={svgRef}> and draw each stroke as <path d={draw.path(s)} />. shapeOf(stroke) names it: { kind: 'dot'|'line'|'circle'|'square'|'triangle'|'zigzag'|'loop'|'scribble', dir: 'down'|'across'|'slant' (a line), closed, corners, box, center, from, to }. crossOf(s1, s2) is the crossing point of a down line and an across line, or null. encloses(stroke, {x, y}) tells whether a closed stroke goes round a point. Judge what was drawn with these in lumina.goal; never redraw the child's line as a perfect shape.
- useDragDrop also takes onDrop(item, zone, point): the point where it was let go, for a thing placed anywhere along a line or on a floor.
- settleStack(drops, groundY): blocks that stand or fall like real ones. drops is [{ id, x (middle), w, h, shape: 'box'|'ball'|'cone' }] in the order the child let them go; it returns where each ends up ({ id, x, y (bottom), w, h, shape, fell, on }) and .height, how high the standing stack reaches. A block lands on what is under it and falls off when its middle is not over what holds it, or when it is put on a ball or a cone. Draw a fallen block lying on its side on the floor.
- useHold({ max, onRelease: (id, ms) => ... }): press and hold, for a thing that fills, grows, pours or moves while the child keeps a finger on it: { held (the id held now, or null), ms (how long it has been held, counting up while held), total: { id: ms }, count (holds so far), bind(id) }. Spread {...hold.bind('pump')} on the thing's <g> (or a button). Turn the time held into the world (size = base + ms * rate) and commit it in onRelease, so letting go in time is the child's own act; the goal reads the committed world, never the finger. The gate plays { "do": "hold", "target": "#pump", "ms": 1500 }.
- useBuild({ svgRef, board: { x, y, cols, rows, cell }, parts: { kind: { w, h, count, turn, cap, round } }, ground, settle, max }): an open build, for a canvas where the child MAKES something and many builds are right (a bridge, a house, a wall, a tower, a ramp). The child drags as many of each kind from the bin as count allows (leave count out for no limit), drops it anywhere on the board (a near miss lands in the nearest free place), drags a piece again to move it, drags it off the board to give it back, and taps a turnable piece to turn it; a tap on a kind and then on the board works for small hands. Board cells count from the bottom left (row 0 is the bottom). ground is solid height per column (a number, or an array: a river is low columns between high banks). Pass settle: (ps) => settleBlocks(ps, { ground, cols }) for a world with gravity. Returns { pieces, standing, held, ghost, picked, left(kind), used, rect(piece) -> { x, y, w, h }, svg, board(), bin(kind), piece(id), remove(id), undo() }: spread {...b.svg} on the <svg ref={svgRef}>, {...b.board()} on a rect covering the board (drawn under the pieces), {...b.bin('plank')} on each kind's picture in the bin, {...b.piece(p.id)} on each piece's <g> drawn at b.rect(p); draw b.held under the finger and b.ghost as a dashed outline where it will land. Draw a fallen piece (p.fell) tipped over where it lies.
- settleBlocks(pieces, { ground, cols }): gravity for a build. Each piece drops until it rests on the ground or a standing piece; it stays when its middle is over what holds it (a plank on two banks stays, a plank with one end on a bank falls in) and falls when what holds it is a cap or round. Returns the pieces with row, fell, on (ids under it), side.
- buildTop(pieces, { ground, cols }): what a build does, to judge it in lumina.goal: { top (solid height per column), built (height built above the ground per column), height, filled(col, row), open(col, fromRow, toRow) (nothing there: water still flows, a boat gets under), path(fromCol, toCol, step) (a car rolls across along the tops, never climbing more than step) }. Judge what the build does (the car gets across and the fish swim under), never one layout, so every build that does the job is met.
- DrawnScene({ scene, w, h, box: { x, y, w }, layers: { name: { time, hide: [part], x, y, size, ms, use, at: [x, z], z } }, onReady, children }): a scene of real machines drawn in 3D, in place of the svg and Art.Scene. time is the moment of the layer's movement (0 to 1, and on past 1 for the next round), so the program runs the machine or lets the child's hand run it; hide names the parts not there yet; x and y (percent) and size move the whole layer over ms. When any layer has use, only those are drawn, in order, each showing the drawing it names, so one drawing can stand in several places; at puts it that many metres along the scene's own axes, dx and dy move it with a hand, and a layer with a higher z is painted over the others. Children are SVG in a w by h viewBox on top, or a function given place(x, z, y), which turns metres into a point there. Only the scenes in public/drawn-scenes exist.
- Digger({ x, y, s, reach: { x, y }, curl, full, elbow: { x, y }, bucket }): a real excavator seen from the side, facing right, as SVG inside your svg. x, y is the ground under its middle and s how many units a metre is (28 is a digger about 140 long). Its arm bends by itself so that its wrist is at reach (up to 8.5 metres from its cab); curl turns the bucket from 0 (open, hanging) to 80 (holding a load), full puts earth in it, bucket={false} leaves it off, and elbow says where that joint is too. Use it for every excavator that moves; never draw one by hand.
- Machine({ part, x, y, s, pin, turn, w, h }): a real vehicle or a piece of one, seen from the side, facing right. Whole ones: 'cars/dump-truck', 'cars/tow-truck', 'cars/flatbed-truck', 'cars/box-truck', 'cars/pickup-truck', 'cars/car'. For a truck of any length: 'truck/cab-red' (or blue, yellow: with a hood), 'truck/flat-cab-blue' (or red), 'truck/rail' to stretch under the bed, 'truck/wheel' with pin="hub", which turns with turn. Place it with s (units to a metre) and its ground middle at x, y, or give w or h (or both, which stretches it) and its top left corner.
- Spin({ id, thing, yaw, pitch, low, high, idle, zoom, turnTo: 'front'|'side'|'back'|'top'|'underneath'|{ yaw, pitch }, onTurn: ({ side, yaw, pitch, held }) => void, riders: { slot: thing }, marks: [slot], onTap: (slot | 'thing' | null) => void, onRest: ([slots in view]) => void, label }): one real thing drawn in 3D that the child turns by dragging, to see its front, sides, back, top and underneath. side is what faces the child now, for lumina.scene or a goal such as "find its back". yaw is how far from its front it starts, in degrees; low and high limit how far down and up the child can look (-28 and 78); idle turns it slowly until it is touched; turnTo turns it to a side by itself. Use it once in a canvas, in a square space at least 300 wide. thing is one of excavator, dump-truck, fire-truck, robot, elephant, tiger, lion, dog, dinosaur, frog, rabbit, penguin; no others exist. The excavator also has places where a small animal (frog, rabbit, penguin) stands as a rider, hidden or in view as it turns: slot is one of top (on the cab), near (the cab side), far and far-end (the other side), back, front (under the arm). A rider in view is #<id>-<slot> once it rests; marks puts a white disc under one, to show the child's own pick.
- Views({ id, thing, view: 'whole'|'parts'|'inside', lit: name|null, onTap: (name|null, point) => void, onReady: ({ whole, parts, inside }: [{ name, color }]) => void, children }): one thing drawn whole, with one colour for each part, or with its inside showing; changing view fades from one to the next. The child taps a part, in the whole thing too (each has the id <id>-<name>, such as part-water-tank); pass the name back as lit to light it and dim the rest, and call lumina.say({ part: name, of: thing, view }) so the tutor says its name and one short sentence about it. No name is written on it. Its things are the ones in things/views.json; no others exist. Use it once in a canvas, as its picture.
- Live3D({ thing, w, h, options, onReady: (handle) => void, onFail: (error) => void, children }): live 3D that moves and answers the child's hand. handle's methods are the thing's own. Children lie over the picture at the same size and let the finger through, so give an element the child acts on style pointerEvents: 'auto'. The next problem gets the same handle, so onReady must set everything. Without onFail a device that cannot draw it shows an error. Each thing is made for one canvas (public/live-canvas); do not use it in a new one.
- useKeys((key, from) => ...): a real keyboard for a child learning the computer: key is 'space', 'enter', 'left', 'right', 'up', 'down', or a letter or digit in lower case; from is 'keyboard' or 'screen'. Returns { down (the key held now), press(key) }. Always draw the keys the task needs on the screen too, each calling press(key), so a tablet child can do it; the ask names the key by what it looks like ("the long key"). The gate plays { "do": "press", "key": "Space" }.
- Drawn: an svg <text> for one emoji, with the same props (x, y, textAnchor, fontSize): <Drawn x={90} y={120} fontSize={48} textAnchor="middle">🍎</Drawn>. It shows Lumina's own drawing of the thing when every emoji on the canvas has one, and the emoji when not. Never put two emoji for the same animal on one canvas (its face and its body): they share a drawing. For a thing with no emoji of its own, name the drawing: <Drawn thing="dump-truck" x={90} y={120} fontSize={90} textAnchor="middle" /> (also excavator, backhoe, bulldozer, wheel-loader, cement-mixer, crane-truck, trash-truck, freight-train, wagon, ball, block, cube, cylinder, cone, bowl, jug, jam, bun, lamp, pan, pillow, rug, mat, mop, top, trout). Vehicles face left. lift gives a drawing a pale rim: use it for things that are counted, and for dark or thin ones (a bear, a fly).`
  + '\n' + ART_REFERENCE;
