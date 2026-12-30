/**
 * The page a generated display runs in: React (UMD), the kit, the display, and a small bootstrap
 * that renders it with its params and carries `lumina.scene` / `lumina.event` to the parent by
 * postMessage. The parent mounts it with `sandbox="allow-scripts"` only (an opaque origin: no
 * cookies, no app state) and the CSP below allows no network at all.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compiledSdk } from './compile';
import { SDK_NAMES } from './sdkSource';

let reactJs: string | undefined;
let katexJs: string | undefined;
/** KaTeX (~270 KB) rides only in pages whose display uses Formula; it renders MathML, so no fonts or stylesheet. */
function katexRuntime(): string {
  katexJs ??= readFileSync(join(process.cwd(), 'node_modules', 'katex', 'dist', 'katex.min.js'), 'utf8');
  return katexJs;
}
function reactRuntime(): string {
  const umd = (pkg: string, file: string) => readFileSync(join(process.cwd(), 'node_modules', pkg, 'umd', file), 'utf8');
  reactJs ??= `${umd('react', 'react.production.min.js')}\n${umd('react-dom', 'react-dom.production.min.js')}`;
  return reactJs;
}

const CSS = `
:root { color-scheme: dark; }
* { box-sizing: border-box; }
body { margin: 0; padding: 4px; background: transparent; color: #e2e8f0; font: 14px/1.45 system-ui, -apple-system, Segoe UI, sans-serif; }
.lx-panel { background: rgba(15,23,42,.72); border: 1px solid rgba(255,255,255,.1); border-radius: 16px; padding: 18px; }
.lx-title { font-size: 17px; font-weight: 600; color: #f8fafc; }
.lx-caption { color: #94a3b8; margin-top: 4px; }
.lx-body { margin-top: 14px; display: flex; flex-direction: column; gap: 14px; }
.lx-row { display: flex; flex-wrap: wrap; align-items: flex-start; }
.lx-row > * { flex: 1 1 200px; min-width: 0; }
.lx-stack { display: flex; flex-direction: column; }
.lx-text { margin: 0; color: #cbd5e1; } .lx-muted { color: #94a3b8; } .lx-good { color: #6ee7b7; } .lx-bad { color: #fda4af; }
.lx-slider { display: flex; flex-direction: column; gap: 6px; }
.lx-slider-head { display: flex; justify-content: space-between; color: #cbd5e1; } .lx-slider-head b { color: #67e8f9; }
.lx-slider input { width: 100%; accent-color: #22d3ee; }
.lx-choice-label { display: block; color: #cbd5e1; margin-bottom: 6px; }
.lx-choice-row { display: flex; flex-wrap: wrap; gap: 6px; }
.lx-btn { background: rgba(255,255,255,.06); color: #e2e8f0; border: 1px solid rgba(255,255,255,.14); border-radius: 10px; padding: 7px 12px; font: inherit; cursor: pointer; }
.lx-btn.lx-on { background: rgba(34,211,238,.18); border-color: #22d3ee; color: #a5f3fc; }
.lx-btn.lx-primary { background: rgba(34,211,238,.2); border-color: rgba(34,211,238,.6); }
.lx-readout { display: flex; justify-content: space-between; gap: 12px; padding: 8px 12px; border-radius: 10px; background: rgba(255,255,255,.04); }
.lx-plane { width: 100%; height: auto; display: block; }
.lx-grid { stroke: rgba(255,255,255,.07); } .lx-axis { stroke: rgba(255,255,255,.45); stroke-width: 1.5; }
.lx-tick { fill: #94a3b8; font-size: 11px; } .lx-label { fill: #e2e8f0; font-size: 12px; }
.lx-bars { display: flex; flex-direction: column; gap: 8px; }
.lx-bar-row { display: grid; grid-template-columns: minmax(70px, 30%) 1fr auto; gap: 10px; align-items: center; }
.lx-bar-track { height: 14px; border-radius: 7px; background: rgba(255,255,255,.06); overflow: hidden; }
.lx-bar-fill { height: 100%; border-radius: 7px; transition: width .2s; }
.lx-table { width: 100%; border-collapse: collapse; } .lx-table th, .lx-table td { text-align: left; padding: 6px 8px; border-bottom: 1px solid rgba(255,255,255,.08); }
.lx-table th { color: #94a3b8; font-weight: 600; }
.lx-error { color: #fda4af; padding: 12px; }
.lx-formula math { font-size: 1.15em; color: #f1f5f9; } .lx-formula-block { display: block; text-align: center; margin: 4px 0; overflow-x: auto; }
`;

/** Closes the inline script safely: a display's source never ends the tag early. */
const safe = (js: string) => js.replace(/<\/script/gi, '<\\/script');

/**
 * `bare`: a child who cannot read yet (preschool) sees no printed title or caption: the ask is spoken and the scene is
 * drawn (PRINCIPLES.md 5, Bedtime Bear's "nothing to read"). The words stay in the program for older children.
 */
export const BARE_CSS = '.lx-title, .lx-caption { display: none; } .lx-body { margin-top: 0; }';

export function displayDocument(js: string, params: Record<string, unknown>, opts: { bare?: boolean } = {}): string {
  const bootstrap = `
window.__lumina = { errors: [], scene: null, goal: null, answer: null, events: [], says: [], drawn: [], pics: [], controls: {}, listening: false, voice: 0, heard: [], voiceHeard: [], said: [] };
function __post(kind, data) {
  try { var s = JSON.stringify(data); if (s.length > 4000) return; parent.postMessage({ source: 'lumina-display', kind: kind, data: data }, '*'); } catch (e) {}
}
window.addEventListener('error', function (e) { window.__lumina.errors.push(String(e.message || e)); __post('error', String(e.message || e)); });
var lumina = {
  scene: function (facts) { window.__lumina.scene = facts; __post('scene', facts); },
  goal: function (met) { window.__lumina.goal = !!met; __post('goal', !!met); },
  // The one value a child can say to answer the ask (agent-kit/canvas/canvasSpoken.ts). Read by the author's stage
  // only: it is never posted, so the key does not travel to the host at play time.
  answer: function (value, misrules, choices) { window.__lumina.answer = { value: value, misrules: misrules || [], choices: choices || null }; },
  event: function (type, payload) { window.__lumina.events.push({ type: type, payload: payload }); __post('event', { type: type, payload: payload }); },
  // Have a word said aloud when the child taps a picture (a picture's name, never the answer). The host asks the live
  // tutor to say it once (agent-kit/canvas/CanvasFrame.tsx 'say'), so every word is in the tutor's voice. Letters,
  // spaces, hyphens and apostrophes only, 40 characters at most.
  // A letter's sound or name, for a canvas about sounds: lumina.say({ sound: 't' }) or lumina.say({ name: 't' }). A word said slowly, for joining its sounds: lumina.say({ slow: 'sun' }).
  // A part of a thing shown with the kit's Views, its name and one short sentence from our own list: lumina.say({ part: 'Bucket', of: 'excavator', view: 'parts' }).
  say: function (word) { if (word && typeof word === 'object') { if (word.part) { var q = { part: String(word.part).slice(0, 40), of: String(word.of || '').slice(0, 60), view: String(word.view || '').slice(0, 10) }; window.__lumina.says.push(q); __post('say', q); return; } if (word.slow) { var s = String(word.slow).toLowerCase(); if (!/^[a-z]{1,12}$/.test(s)) return; window.__lumina.says.push({ slow: s }); __post('say', { slow: s }); return; } var k = word.name ? 'name' : 'sound', l = String(word[k] || '').toLowerCase(); if (!/^[a-z]$/.test(l)) return; var o = {}; o[k] = l; window.__lumina.says.push(o); __post('say', o); return; } var w = String(word == null ? '' : word).replace(/[^A-Za-z' -]/g, '').replace(/\\s+/g, ' ').trim().slice(0, 40); if (!w) return; window.__lumina.says.push(w); __post('say', w); },
  // Ask the host for the child's voice (12-12). While listening, the host posts how loud the child is (0-1) and the
  // words it heard; the kit's useVoice and useHeard read them. The host shows the child it is listening.
  listen: function (on) { on = !!on; if (window.__lumina.listening === on) return; window.__lumina.listening = on; __post('listen', on); },
  // Ask the host for a drawn scene (the kit's DrawnScene, qa/drawings/scenes) or, as spin/<id>, a thing to turn (Spin) or, as live/<id>, live 3D (Live3D), or, as view/<id>, the pictures of a thing's three views and the shapes of its parts (Views). The page has no network, so the host
  // fetches the file and posts it back.
  drawn: function (name) { name = String(name); if (!/^(spin\\/|live\\/|view\\/)?[a-z0-9-]{1,60}$/.test(name) || window.__lumina.drawn.indexOf(name) >= 0) return; window.__lumina.drawn.push(name); __post('drawn', name); },
  // Ask the host for the drawings of these emoji (the kit's Drawn, components/lumina/things). Answered in one message.
  pics: function (list) { list = list.filter(function (e) { return window.__lumina.pics.indexOf(e) < 0; }).slice(0, 60); if (!list.length) return; window.__lumina.pics = window.__lumina.pics.concat(list); __post('pics', list); }
};
// The child's voice, from the host (or the stage's 'voice' and 'hear' steps): loudness 0-1, and what was heard.
window.addEventListener('message', function (e) {
  var m = e.data;
  if (e.source !== window.parent || !m || m.source !== 'lumina-host') return;
  if (m.kind === 'voice') {
    var v = Math.max(0, Math.min(1, Number(m.data) || 0));
    window.__lumina.voice = v;
    window.dispatchEvent(new CustomEvent('lumina-voice', { detail: v }));
  } else if (m.kind === 'heard' && m.data && typeof m.data === 'object') {
    var h = { text: String(m.data.text || '').replace(/[^A-Za-z0-9' -]/g, ' ').replace(/\\s+/g, ' ').trim().toLowerCase().slice(0, 120), done: m.data.done !== false };
    if (!h.text) return;
    if (h.done) window.__lumina.heard.push(h.text);
    window.dispatchEvent(new CustomEvent('lumina-heard', { detail: h }));
  } else if (m.kind === 'said' && m.data && typeof m.data === 'object') {
    // The child's spoken answer the tutor credited (12-30): the kit's useSaid acts it out.
    var sd = String(m.data.text || '').replace(/[^A-Za-z0-9' -]/g, ' ').replace(/\\s+/g, ' ').trim().toLowerCase().slice(0, 120);
    if (!sd) return;
    window.__lumina.said.push(sd);
    window.dispatchEvent(new CustomEvent('lumina-said', { detail: { text: sd } }));
  } else if (m.kind === 'voiceHeard' && m.data && typeof m.data === 'object') {
    // How the child used their voice on a finished turn, as the decisions model heard it (12-13).
    var vh = { voice: String(m.data.voice), p: Math.max(0, Math.min(1, Number(m.data.p) || 0)) };
    if (['soft', 'ordinary', 'loud', 'none'].indexOf(vh.voice) < 0) return;
    window.__lumina.voiceHeard.push(vh.voice);
    window.dispatchEvent(new CustomEvent('lumina-voice-heard', { detail: vh }));
  } else if (m.kind === 'drawn' && m.data && typeof m.data === 'object') {
    // Live 3D that did not load goes to the kit, so the program can draw the thing flat instead.
    if (!m.data.art && String(m.data.name).indexOf('live/') !== 0) { var why = 'the drawing "' + String(m.data.name) + '" did not load'; window.__lumina.errors.push(why); __post('error', why); return; }
    window.dispatchEvent(new CustomEvent('lumina-drawn', { detail: m.data }));
  } else if (m.kind === 'pics' && m.data && typeof m.data === 'object') {
    window.dispatchEvent(new CustomEvent('lumina-pics', { detail: m.data }));
  }
});
// What the child's hands did, for the host (its sounds and its record of the work): a tap on a named element or a
// button, or a drag that ended somewhere else. Posted by this shell, so a display's author writes nothing for it.
(function () {
  var down = null;
  function nameOf(t) { var el = t && t.closest ? t.closest('[id], button') : null; return el && el.id !== 'root' ? (el.id || (el.textContent || '').trim().slice(0, 40)) : null; }
  document.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY, id: nameOf(e.target) }; }, true);
  document.addEventListener('pointerup', function (e) {
    if (!down) return;
    var moved = Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 8;
    if (moved) __post('act', { type: 'drop', id: down.id, to: nameOf(e.target) });
    else if (down.id) __post('act', { type: 'tap', id: down.id });
    down = null;
  }, true);
})();`;
  const mount = `
(function () {
  var useState = React.useState, useMemo = React.useMemo, useEffect = React.useEffect, useRef = React.useRef, useCallback = React.useCallback;
  var ${SDK_NAMES.map((n) => `${n} = LuminaDisplay.${n}`).join(', ')};
  ${js}
  class Boundary extends React.Component {
    constructor(p) { super(p); this.state = { error: null }; }
    static getDerivedStateFromError(error) { return { error: error }; }
    componentDidCatch(error) { var m = 'render: ' + String(error && error.message || error); window.__lumina.errors.push(m); __post('error', m); }
    render() { return this.state.error ? React.createElement('div', { className: 'lx-error' }, 'This display could not run.') : this.props.children; }
  }
  var root = ReactDOM.createRoot(document.getElementById('root')), mounts = 0;
  function show(p) {
    mounts += 1;
    root.render(React.createElement(Boundary, { key: mounts }, React.createElement(Display, { key: mounts, params: p, lumina: lumina })));
  }
  show(${JSON.stringify(params)});
  // The next problem on the same program, or Start over (agent-kit/canvas/CanvasFrame.tsx 'lumina-host'): the host
  // posts the params and the program mounts fresh with them, so nothing the last problem reported holds.
  window.addEventListener('message', function (e) {
    var m = e.data;
    if (e.source !== window.parent || !m || m.source !== 'lumina-host' || m.kind !== 'params') return;
    window.__lumina.scene = null; window.__lumina.goal = null; window.__lumina.answer = null; window.__lumina.events = []; window.__lumina.says = []; window.__lumina.heard = []; window.__lumina.voiceHeard = []; window.__lumina.said = []; window.__lumina.voice = 0;
    show(m.data && typeof m.data === 'object' ? m.data : {});
  });
  // The page's own content, not its window: the window starts at 520 and would never get smaller, which left a black space under a wide picture on a phone.
  new ResizeObserver(function () { __post('height', document.body.scrollHeight); }).observe(document.body);
})();`;
  return `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:">
<meta name="viewport" content="width=device-width, initial-scale=1"><style>${CSS}${opts.bare ? BARE_CSS : ''}</style></head>
<body><div id="root"></div>
<script>${safe(reactRuntime())}</script>
${/\bFormula\b/.test(js) ? `<script>${safe(katexRuntime())}</script>` : ''}
<script>${safe(bootstrap)}</script>
<script>${safe(compiledSdk())}</script>
<script>${safe(mount)}</script>
</body></html>`;
}
