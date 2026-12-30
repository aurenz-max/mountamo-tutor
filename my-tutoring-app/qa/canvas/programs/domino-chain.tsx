// Domino chain (K science). A hand, a row of dominoes, and a bell at the end. One push knocks the first domino, and each falling
// domino pushes the next one it can reach. A gap that is too wide stops the push. The child fills the gaps so that one push rings the
// bell, and may push and set up again as often as they like. A ball rolls until it hits the next thing, so it can cross a long gap.
// params.length: how many places the track has (6 to 13). params.start: the places that already hold a domino (0 is the first).
// params.dominoes and params.balls: how many wait on the tray. params.title: the Panel's title.
function Display({ params, lumina }) {
  const W = 680, H = 384, F = 232, N = Math.max(6, Math.min(13, Number(params.length) || 8)), X0 = 118, P = Math.min(46, 440 / N), REACH = 2, HT = P * 2.15;
  const fixed = (Array.isArray(params.start) ? params.start : [0]).map(Number).filter(p => p >= 0 && p < N), nd = Math.max(0, Math.min(6, Number(params.dominoes) || 0)), nb = Math.max(0, Math.min(2, Number(params.balls) || 0));
  const loose = [...Array.from({ length: nd }, (_, i) => 'domino-' + (i + 1)), ...Array.from({ length: nb }, (_, i) => 'ball-' + (i + 1))];
  const svgRef = useRef(null), [run, setRun] = useState(0), X = p => X0 + p * P;
  const ZONES = Object.fromEntries(Array.from({ length: N }, (_, p) => ['p' + p, { x: X(p) - P / 2, y: 110, w: P, h: 140 }]).filter(([k]) => !fixed.includes(Number(k.slice(1)))));
  const dnd = useDragDrop({ svgRef, zones: ZONES, reach: 40, onDrop: (t, z) => { setRun(0); if (z) { loose.forEach(o => { if (o !== t && dnd.at[o] === z) dnd.move(o, null); }); playDrum('tap', { loud: 0.5 }); } } });
  const at = t => (dnd.dragging && dnd.held === t ? null : dnd.at[t] || null);
  const board = Array.from({ length: N }, (_, p) => (fixed.includes(p) ? 'domino' : loose.find(t => at(t) === 'p' + p) || null));
  // The push goes along the row: when each thing is hit, and whether the bell rings.
  const chain = () => { const hit = {}; let p = board[0] ? 0 : -1, t = 0.35, bell = null; while (p >= 0) { hit[p] = t; const ball = String(board[p]).startsWith('ball'); let q = p + 1; while (q < N && !board[q]) q++; const gap = q - p; if (!ball && gap > REACH) break; t += ball ? 0.14 * gap + 0.1 : 0.26; if (q >= N) { bell = t; break; } p = q; } return { hit, bell }; };
  const { hit, bell } = chain(), now = board.join() + run;
  useEffect(() => {
    lumina.goal(bell !== null);
    const row = board.map((b, p) => (b ? `place ${p + 1}: ${b.startsWith('ball') ? 'a ball' : 'a domino'}` : null)).filter(Boolean), last = Math.max(...Object.keys(hit).map(Number), 0);
    lumina.scene({ track: `${N} places in a row, then a bell`, standing: row, onTheTray: loose.filter(t => !at(t)).map(t => (t.startsWith('ball') ? 'a ball' : 'a domino')), lastPush: run ? (bell !== null ? 'the push went all the way and the bell rang' : `the push stopped after place ${last + 1}`) : 'not pushed since the last change' });
  }, [now]);
  useEffect(() => { if (!run) return; const ts = Object.values(hit).map(t => setTimeout(() => playDrum('tap', { loud: 0.7 }), t * 1000)); if (bell !== null) ts.push(setTimeout(() => playNote('C5', { voice: 'bell' }), bell * 1000)); return () => ts.forEach(clearTimeout); }, [run]);

  const tile = (k, w = P * 0.42, h = HT) => <g><rect x={-w / 2} y={-h} width={w} height={h} rx="3" fill={['#f472b6', '#38bdf8', '#fbbf24', '#34d399'][k % 4]} stroke="#fff" strokeWidth="2" /><rect x={-w / 2} y={-h} width={w} height={h} rx="3" fill={Art.fill.shade} opacity="0.5" /></g>;
  const ballArt = <g transform={`translate(0 ${-P * 0.42})`}><circle r={P * 0.42} fill="#ef4444" stroke="#fecaca" strokeWidth="2" /><path d={`M ${-P * 0.3} 0 Q 0 ${-P * 0.2} ${P * 0.3} 0`} stroke="#fff" strokeWidth="3" fill="none" /></g>;
  const next = p => { let q = p + 1; while (q < N && !board[q]) q++; return q; };
  const inPlay = (b, p) => { const isBall = b.startsWith('ball'), t = hit[p], moved = run && t !== undefined, q = next(p), lean = q - p === 1 ? 52 : q - p === 2 && (q < N || true) ? 74 : 90, roll = (q - p) * P - P * 0.6;
    return <g key={p + '-' + run} style={moved ? { animation: `${isBall ? 'dcRoll' : 'dcFall'} ${isBall ? 0.14 * (q - p) : 0.3}s ${t}s ease-in both`, '--a': lean + 'deg', '--d': roll + 'px', transformBox: 'fill-box', transformOrigin: '100% 100%' } : undefined}>{isBall ? ballArt : tile(p)}</g>; };
  const spot = (t, i) => (at(t) ? { x: X(Number(at(t).slice(1))), y: F } : { x: 60 + i * Math.min(80, 420 / Math.max(1, loose.length)), y: 356 });
  const piece = (t, i) => { const held = dnd.held === t, q = dnd.pos(t, spot(t, i)), p = at(t) ? Number(at(t).slice(1)) : -1, drag = held && dnd.dragging;
    return <g key={t} {...dnd.item(t)} aria-label={t.startsWith('ball') ? 'ball' : 'domino'} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${q.x}px, ${q.y + (drag ? 30 : 0)}px)`, transition: drag ? 'none' : 'transform .2s ease-out' }}><rect x={-Math.max(24, P / 2)} y={-HT - 4} width={Math.max(48, P)} height={HT + 12} rx="10" fill="#fff" fillOpacity={held ? 0.16 : 0.001} stroke="#fff" strokeOpacity={held ? 0.9 : 0} strokeWidth="2.5" /><g style={{ pointerEvents: 'none' }}>{p >= 0 ? inPlay(t, p) : t.startsWith('ball') ? ballArt : <g transform="scale(.8)">{tile(i)}</g>}</g></g>; };
  const bx = X(N) + 6;
  return (
    <Panel title={params.title || 'Domino Chain'} caption="Drag a domino to a place in the row. Tap the hand to push the first one.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 76 ${W} ${H - 76}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <style>{`@keyframes dcFall{to{transform:rotate(var(--a))}}@keyframes dcRoll{to{transform:translateX(var(--d))}}@keyframes dcPush{40%{transform:translateX(22px)}}@keyframes dcRing{0%,100%{transform:rotate(0)}25%{transform:rotate(16deg)}75%{transform:rotate(-16deg)}}`}</style>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" /><clipPath id="dcClip"><rect x="8" y="84" width={W - 16} height="184" rx="16" /></clipPath>
        <g clipPath="url(#dcClip)" style={{ pointerEvents: 'none' }}><rect width={W} height="272" fill="#4b3a78" /><rect width={W} height="272" fill={Art.fill.shade} opacity="0.4" /><rect y={F} width={W} height="44" fill="#8a5226" /><path d={`M 0 ${F} H ${W}`} stroke="#f0b574" strokeWidth="4" />{Array.from({ length: N }, (_, p) => <path key={p} d={`M ${X(p) - P * 0.3} ${F + 13} h ${P * 0.6}`} stroke={board[p] ? '#5f3413' : '#fde68a'} strokeWidth="5" strokeLinecap="round" />)}</g>
        {Object.keys(ZONES).map(z => <rect key={z} {...dnd.zone(z)} x={ZONES[z].x} y={ZONES[z].y} width={P} height="140" rx="6" fill="#fff" fillOpacity={dnd.hover === z ? 0.22 : 0} />)}
        <g style={{ pointerEvents: 'none' }}>{fixed.map(p => <g key={p} transform={`translate(${X(p)} ${F})`}>{inPlay('domino', p)}</g>)}
          <g key={'bell' + run} style={run && bell !== null ? { animation: `dcRing .4s ${bell}s ease-in-out 5`, transformOrigin: `${bx + 22}px ${F - 104}px` } : undefined}><Drawn thing="bell" x={bx + 22} y={F - 50} fontSize="92" textAnchor="middle" dominantBaseline="middle">⬜</Drawn></g></g>
        <g id="push" role="button" aria-label="push" onClick={() => { setRun(r => r + 1); }} style={{ cursor: 'pointer' }}><rect x="14" y="136" width="70" height="96" rx="14" fill="#1b2a4c" stroke="#fbbf24" strokeWidth="3" /><g key={'h' + run} style={{ pointerEvents: 'none', animation: run ? 'dcPush .5s ease-in-out' : 'none' }}><g transform="translate(48 182) rotate(90)"><Drawn thing="hand" x={0} y={0} fontSize="56" textAnchor="middle" dominantBaseline="middle">⬜</Drawn></g></g></g>
        <rect x="8" y="278" width={W - 16} height="98" rx="16" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        {loose.map((t, i) => (dnd.held === t ? null : piece(t, i)))}{loose.map((t, i) => (dnd.held === t ? piece(t, i) : null))}
      </svg>
    </Panel>
  );
}
