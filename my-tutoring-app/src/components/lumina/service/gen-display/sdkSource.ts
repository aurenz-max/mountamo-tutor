/**
 * The display kit: the components a generated display composes from, as TSX source compiled once
 * by sucrase and inlined into every display page. It runs inside the sandboxed iframe, so it uses
 * only React and the DOM. Every control registers itself in `__lumina.controls` by label, which is
 * how the harness drives a display (probes) and why a display should build its controls from the kit.
 *
 * Source is a String.raw literal: no backticks and no dollar-brace in it.
 */
export const SDK_SOURCE = String.raw`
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

/** How loud the child is now and for how long: { level 0-1, band 'quiet'|'soft'|'loud', ms in this band, softMs, loudMs, reset }. */
function useVoice(opts) {
  const soft = (opts && opts.soft) || 0.12, loud = (opts && opts.loud) || 0.6;
  const bandOf = (v) => (v >= loud ? 'loud' : v >= soft ? 'soft' : 'quiet');
  const zero = { level: 0, band: 'quiet', ms: 0, softMs: 0, loudMs: 0 };
  const [state, setState] = React.useState(zero);
  const last = React.useRef(null);
  React.useEffect(() => {
    lxListen(1);
    const on = (e) => {
      const now = performance.now(), v = Number(e.detail) || 0;
      const dt = last.current == null ? 0 : Math.min(250, now - last.current);
      setState((s) => {
        const band = bandOf(v), was = bandOf(s.level);
        return { level: v, band, ms: band === s.band ? s.ms + dt : 0,
          softMs: s.softMs + (was === 'soft' ? dt : 0), loudMs: s.loudMs + (was === 'loud' ? dt : 0) };
      });
      last.current = v > 0 ? now : null;
    };
    window.addEventListener('lumina-voice', on);
    return () => { window.removeEventListener('lumina-voice', on); lxListen(-1); };
  }, [soft, loud]);
  return { ...state, reset: () => { last.current = null; setState(zero); } };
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
  if (name === 'whoosh') { const f = lxNoise(ctx, t, 0.5, 0.3 * loud, 500, 0.7); f.frequency.exponentialRampToValueAtTime(3500, t + 0.45); return; }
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
  bear: { fur: '#b7793e', belly: '#f3d9a4', ear: 'round', snout: true },
  dog: { fur: '#d6a36a', belly: '#fdf0d5', ear: 'flop', snout: true },
  cat: { fur: '#f59e0b', belly: '#fde7c2', ear: 'point', whiskers: true },
  bunny: { fur: '#e2e8f0', belly: '#ffffff', ear: 'long' },
  lion: { fur: '#f5b041', belly: '#fde9b5', ear: 'round', mane: '#a0522d', snout: true },
  frog: { fur: '#4ade80', belly: '#d9f99d', ear: 'none', frog: true },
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
 * An animal friend. kind: 'bear'|'dog'|'cat'|'bunny'|'lion'|'frog'. mood: 'calm'|'happy'|'sad'|'sleepy'|'surprised'|'scared'|'cross'.
 * act: 'jump'|'spin'|'dance'|'wave'|'nod'|'shake'|'sleep'|'eat'|'hide'|null, played once each time actKey changes ('sleep' loops).
 * talking: true moves the mouth. Use it inside an <svg>; give it an id and onClick when the child can tap it.
 */
function Buddy({ id, kind, x, y, size, mood, act, actKey, talking, color, onClick, label }) {
  const k = BUDDY_KINDS[kind] || BUDDY_KINDS.bear, fur = color || k.fur, ink = '#3b2410', m = mood || 'calm';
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
  const ears = k.ear === 'round' ? [-30, 30].map((ex) => <g key={ex}><circle cx={ex} cy={-146} r="15" fill={fur} stroke={ink} strokeWidth="3" /><circle cx={ex} cy={-146} r="7" fill={k.belly} /></g>)
    : k.ear === 'point' ? [-1, 1].map((d) => <path key={d} d={'M ' + d * 14 + ' -146 L ' + d * 34 + ' -168 L ' + d * 38 + ' -128 Z'} fill={fur} stroke={ink} strokeWidth="3" strokeLinejoin="round" />)
    : k.ear === 'long' ? [-1, 1].map((d) => <g key={d}><ellipse cx={d * 16} cy={-180} rx="11" ry="34" fill={fur} stroke={ink} strokeWidth="3" transform={'rotate(' + d * 10 + ' ' + d * 16 + ' -150)'} /><ellipse cx={d * 16} cy={-178} rx="5" ry="24" fill="#fbcfe8" transform={'rotate(' + d * 10 + ' ' + d * 16 + ' -150)'} /></g>)
    : k.ear === 'flop' ? [-1, 1].map((d) => <ellipse key={d} cx={d * 38} cy={-112} rx="12" ry="26" fill="#8b5a2b" stroke={ink} strokeWidth="3" transform={'rotate(' + d * -14 + ' ' + d * 38 + ' -132)'} />)
    : null;
  return (
    <g id={id} transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'} onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default' }} aria-label={label || kind || 'bear'}>
      <style>{BUDDY_CSS}</style>
      <rect x="-60" y="-200" width="120" height="206" fill="transparent" />
      <ellipse cx="0" cy="2" rx="48" ry="8" fill="#000" opacity="0.22" />
      <g style={{ pointerEvents: 'none' }}>
        <g key={(act || 'still') + ':' + (actKey == null ? '' : actKey)} className={'lxb' + (act ? ' lxb-' + act : '') + (talking ? ' lxb-talk' : '')}>
          {[-20, 20].map((fx) => <ellipse key={fx} cx={fx} cy={-8} rx="16" ry="10" fill={fur} stroke={ink} strokeWidth="3" />)}
          <ellipse cx="0" cy="-50" rx="40" ry="44" fill={fur} stroke={ink} strokeWidth="3" />
          <ellipse cx="0" cy="-44" rx="25" ry="29" fill={k.belly} />
          <ellipse cx="-40" cy="-54" rx="10" ry="22" fill={fur} stroke={ink} strokeWidth="3" transform="rotate(18 -40 -54)" />
          {act === 'wave'
            ? <g className="lxb-arm"><ellipse cx="58" cy="-98" rx="10" ry="26" fill={fur} stroke={ink} strokeWidth="3" transform="rotate(28 58 -98)" /></g>
            : <ellipse cx="40" cy="-54" rx="10" ry="22" fill={fur} stroke={ink} strokeWidth="3" transform="rotate(-18 40 -54)" />}
          <g className="lxb-head">
            {k.mane && <g fill={k.mane} stroke={ink} strokeWidth="2.5">{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={Math.cos(i * Math.PI / 6) * 44} cy={-114 + Math.sin(i * Math.PI / 6) * 44} r="16" />)}</g>}
            {ears}
            {k.frog && [-1, 1].map((d) => <circle key={d} cx={d * 20} cy={-138} r="16" fill={fur} stroke={ink} strokeWidth="3" />)}
            <ellipse cx="0" cy="-112" rx={k.frog ? 46 : 40} ry={k.frog ? 34 : 38} fill={fur} stroke={ink} strokeWidth="3" />
            {k.snout && <ellipse cx="0" cy="-99" rx="17" ry="13" fill={k.belly} />}
            {k.frog ? [-20, 20].map((ex) => <g key={ex}><circle cx={ex} cy={-138} r="9" fill="#fff" />{(m === 'sleepy' || act === 'sleep' || m === 'happy') ? <path d={'M ' + (ex - 6) + ' -138 q 6 ' + (m === 'happy' ? -7 : 5) + ' 12 0'} fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" /> : <circle cx={ex} cy={-137} r={m === 'scared' ? 3 : 5} fill={ink} />}</g>)
              : <g>{eye(-14)}{eye(14)}{brow(-14, -1)}{brow(14, 1)}</g>}
            {!k.frog && <ellipse cx="0" cy="-106" rx="6" ry="4.5" fill={kind === 'cat' || kind === 'bunny' ? '#f472b6' : ink} />}
            {k.whiskers && [-1, 1].map((d) => <g key={d} stroke={ink} strokeWidth="2" strokeLinecap="round"><path d={'M ' + d * 14 + ' -102 L ' + d * 36 + ' -106'} /><path d={'M ' + d * 14 + ' -98 L ' + d * 36 + ' -94'} /></g>)}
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

window.LuminaDisplay = { svgPoint, Handle, Panel, Row, Stack, Text, Slider, Choice, Button, Readout, Plane, NumberLine, Bars, Table, Formula, PALETTE, useVoice, useHeard, heardWord, playNote, playDrum, playSound, useBeat, steadyTaps, Buddy };
`;

/** The names a display may use without declaring them, in the order the page destructures them. */
export const SDK_NAMES = ['svgPoint', 'Handle', 'Panel', 'Row', 'Stack', 'Text', 'Slider', 'Choice', 'Button', 'Readout', 'Plane', 'NumberLine', 'Bars', 'Table', 'Formula', 'PALETTE',
  'useVoice', 'useHeard', 'heardWord', 'playNote', 'playDrum', 'playSound', 'useBeat', 'steadyTaps', 'Buddy'];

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
- Buddy({ id, kind: 'bear'|'dog'|'cat'|'bunny'|'lion'|'frog', x, y, size, mood: 'calm'|'happy'|'sad'|'sleepy'|'surprised'|'scared'|'cross', act: 'jump'|'spin'|'dance'|'wave'|'nod'|'shake'|'sleep'|'eat'|'hide', actKey, talking, onClick }): inside an <svg>, an animated animal friend standing on (x, y), about 170 units tall at size 1. Its face shows the mood; act plays once each time actKey changes ('sleep' loops). Use it for a character the child helps, feeds, wakes or tells what to do, instead of drawing your own. Its mood or act is the world's reply to what the child did, never a sign that the child is right.
- playNote(note, { voice: 'bell'|'xylophone'|'pipe'|'bird', len, loud }): note is 'C4'..'G5', 'low'|'middle'|'high', or hertz. playDrum('big'|'little'|'clap'|'shaker'|'tap', { loud }). playSound('pop'|'boing'|'chime'|'whoosh'|'splash'|'munch'|'snore'). Call them from a tap or an effect; never write your own AudioContext.
- useBeat(bpm, on, { sound, beats }): a steady beat while on: { count, period, offset(at?) }; with sound, each beat plays that drum; with beats, it stops after that many. steadyTaps(tapTimes, period, tol): how many of the last taps (performance.now() times) keep that beat, each gap within tol (0.3) of the period.
- useVoice({ soft, loud }): the child's voice, for a canvas worked by speaking up or speaking softly: { level 0-1, band 'quiet'|'soft'|'loud', ms (time in this band now), softMs, loudMs, reset }. The lesson shows the child it is listening while the hook is mounted. Count time in a band (ms, softMs, loudMs), never a single frame.
- useHeard((text, done) => ...): what the child said, lower case, while the hook is mounted; done is false while they are still talking. heardWord(text, ['red', 'blue']) is the first of those words said (a plural counts), or null. Every word the child can say also has a picture to tap, so a child who does not talk can still do the task.`;
