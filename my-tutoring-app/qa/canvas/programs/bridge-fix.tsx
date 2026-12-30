// Fix the bridge (K engineering). A bridge has just been tested, and it bent or broke. The child changes it with what is on the
// tray (a post under it, folded paper, a plank on top, a rail at the side) and tests again, as often as they like. Any change
// that makes the bridge do its job is right. Things that only look nice change nothing about how it holds.
// params.deck: 'paper' | 'card' | 'stick'. params.load: 'car' | 'truck' | 'marble' (it rolls off a bridge with no rail). params.parts: 2 to 5 keys of PARTS.
// params.changes: how many changes fit on the bridge at once (1 to 5); putting on one more sends the first one back to the tray.
// params.wide: true for a wide river, where one post in the middle is not enough. params.title: the Panel's title.
// A sheet folded like a fan, its folds running from bank to bank: that is the way folding makes paper stiff.
function Pleats({ x1, x2, y, sag = 0, n = 6, d = 4.4 }) {
  const m = (x1 + x2) / 2, edge = i => (i % 2 ? 7 : 0);
  return <g>{Array.from({ length: n }, (_, i) => { const a = y + i * d, b = a + d, o = edge(i), q = edge(i + 1); return <path key={i} d={`M ${x1 - o} ${a} Q ${m} ${a + sag * 2} ${x2 + o} ${a} L ${x2 + q} ${b} Q ${m} ${b + sag * 2} ${x1 - q} ${b} Z`} fill={i % 2 ? '#93a9c9' : '#ffffff'} stroke="#475569" strokeWidth="0.8" />; })}</g>;
}
function Display({ params, lumina }) {
  const W = 680, H = 452, Y = 176, TRAY = 392, L = 120, R = 560;
  const PARTS = { post: ['a post', 'under'], post2: ['another post', 'under'], fold: ['folded paper', 'deck'], plank: ['a wooden plank', 'deck'], rail: ['a side rail', 'deck'], ribbon: ['a ribbon', 'deck'], paint: ['red paint', 'deck'], flag: ['a flag', 'deck'] };
  const LOADS = { car: ['car', 2], truck: ['truck', 4], marble: ['ball', 0] }, DECKS = { paper: ['thin paper', 0], card: ['cardboard', 1], stick: ['a thin stick', 1] };
  const given = (Array.isArray(params.parts) ? params.parts : []).filter(p => PARTS[p]).slice(0, 5), parts = given.length >= 2 ? given : ['post', 'ribbon'];
  const deck = DECKS[params.deck] ? params.deck : 'paper', load = LOADS[params.load] ? params.load : 'car', wide = params.wide === true, room = Math.max(1, Math.min(5, Number(params.changes) || 5));
  const svgRef = useRef(null), [run, setRun] = useState(0), [done, setDone] = useState(false);
  const ZONES = { deck: { x: L - 10, y: 84, w: R - L + 20, h: 112 }, under: { x: L + 10, y: 200, w: R - L - 20, h: 100 } };
  const dnd = useDragDrop({ svgRef, zones: ZONES, reach: 30, onDrop: (p, z) => { setDone(false); setRun(0); if (z) { const on = ['deck', 'under'].flatMap(k => dnd.inZone(k)).filter(o => o !== p); if (on.length >= room) dnd.move(on[0], null); if (PARTS[p][1] !== z) dnd.move(p, PARTS[p][1]); playDrum('tap', { loud: 0.6 }); } } });
  useEffect(() => { if (dnd.lifted) lumina.say(PARTS[dnd.lifted][0]); }, [dnd.lifted]);
  const has = p => parts.includes(p) && !!dnd.at[p] && !(dnd.dragging && dnd.held === p);
  const posts = (has('post') ? 1 : 0) + (has('post2') ? 1 : 0);
  const strength = DECKS[deck][1] + (has('plank') ? 4 : 0) + (has('fold') ? 3 : 0) + (wide ? (posts === 2 ? 3 : posts ? 1 : 0) : posts * 2);
  const heavy = LOADS[load][1] > strength, rolls = load === 'marble' && !has('rail'), fails = heavy || rolls;
  const now = parts.map(has).join() + run + done;
  useEffect(() => {
    lumina.goal(!fails);
    lumina.scene({ bridge: `made of ${DECKS[deck][0]}${wide ? ', over a wide river' : ''}`, itMustCarry: `a ${LOADS[load][0]}`, changesMade: parts.filter(has).map(p => PARTS[p][0]), onTheTray: parts.filter(p => !has(p)).map(p => PARTS[p][0]),
      lastTest: run === 0 ? (parts.some(has) ? 'not tested since the last change' : `the first test: ${load === 'marble' ? 'the ball rolled off the side into the water' : `the ${LOADS[load][0]} broke the bridge and fell in the water`}`) : !done ? 'the test is running' : heavy ? `the bridge broke under the ${LOADS[load][0]}` : rolls ? 'the ball rolled off the side' : `the ${LOADS[load][0]} got across` });
  }, [now]);
  useEffect(() => { if (!run) return; const t = setTimeout(() => { setDone(true); playSound(fails ? 'splash' : 'chime', { loud: 0.5 }); }, fails ? 1100 : 2000); return () => clearTimeout(t); }, [run]);

  const pic = (name, x, y, s) => <Drawn thing={name} x={x} y={y} fontSize={s} textAnchor="middle" dominantBaseline="middle">⬜</Drawn>;
  const untouched = run === 0 && !parts.some(has), broken = heavy && (done || untouched), wet = (fails && done) || untouched;
  const rider = load === 'marble' ? pic('soccer-ball', 0, -24, 48) : <g transform="scale(-1 1)">{pic(load === 'car' ? 'car' : 'delivery-truck', 0, load === 'car' ? -30 : -38, load === 'car' ? 84 : 104)}</g>;
  const col = { paper: '#f8fafc', card: '#c99a5b', stick: '#d6a463' }[has('plank') ? 'none' : deck] || '#a86a30', T = has('plank') ? 16 : { paper: 5, card: 9, stick: 7 }[deck], C = (L + R) / 2;
  const deckArt = broken
    ? <g>{[-1, 1].map(s => <g key={s} transform={`rotate(${s * -20} ${s < 0 ? L : R} ${Y})`}><rect x={s < 0 ? L - 14 : C + 6} y={Y} width={C - L + 8} height={T} fill={col} stroke="#fde68a" strokeWidth="1.5" /></g>)}</g>
    : <g>{has('plank') && <g><rect x={L - 16} y={Y - 4} width={R - L + 32} height="18" rx="3" fill="#a86a30" stroke="#f0b574" strokeWidth="2" /><path d={`M ${L} ${Y + 3} H ${R - 60} M ${L + 60} ${Y + 9} H ${R}`} stroke="#6b3f1a" strokeWidth="2" /></g>}
      <rect x={L - 14} y={Y - (has('plank') ? 9 : 0)} width={R - L + 28} height={{ paper: 5, card: 9, stick: 7 }[deck]} fill={has('paint') ? '#ef4444' : { paper: '#f8fafc', card: '#c99a5b', stick: '#d6a463' }[deck]} stroke="#fde68a" strokeWidth="1.5" />
      {has('fold') && <Pleats x1={L - 12} x2={R + 12} y={Y + 8} />}</g>;
  const small = { post: <g><rect x="-9" y="-36" width="18" height="72" fill="#a86a30" stroke="#f0b574" strokeWidth="2" /></g>, fold: <Pleats x1={-32} x2={32} y={-20} d={7} />, plank: <g><rect x="-44" y="-10" width="88" height="20" rx="3" fill="#a86a30" stroke="#f0b574" strokeWidth="2" /><path d="M -32 -2 H 20 M -10 5 H 34" stroke="#6b3f1a" strokeWidth="2" /></g>,
    rail: <path d="M -42 16 V -16 M 0 16 V -16 M 42 16 V -16 M -42 -14 H 42 M -42 2 H 42" stroke="#fbbf24" strokeWidth="6" strokeLinecap="round" />, ribbon: pic('ribbon', 0, 0, 60), flag: pic('flag', 0, 0, 60), paint: <g>{pic('paintbrush', 0, 0, 60)}<circle cx="-22" cy="22" r="8" fill="#ef4444" /></g> };
  small.post2 = small.post;
  const gap = Math.min(120, (W - 180) / parts.length);
  const spot = (p, i) => (dnd.at[p] ? { post: { x: wide ? L + (R - L) / 3 : C, y: 228 }, post2: { x: wide ? L + (R - L) * 2 / 3 : C + 60, y: 228 }, fold: { x: C + 120, y: Y + 16 }, plank: { x: C - 120, y: Y + 4 }, rail: { x: C, y: Y - 22 }, ribbon: { x: L + 40, y: Y + 4 }, flag: { x: R - 20, y: Y - 24 }, paint: { x: C + 60, y: Y - 2 } }[p] : { x: 24 + gap * (i + 0.5), y: TRAY });
  const part = (p, i) => { const held = dnd.held === p, q = dnd.pos(p, spot(p, i)), set = has(p);
    return <g key={p} {...dnd.item(p)} aria-label={PARTS[p][0]} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${q.x}px, ${q.y}px)`, transition: held && dnd.dragging ? 'none' : 'transform .25s ease-out' }}><rect x="-44" y="-40" width="88" height="80" rx="14" fill="#fff" fillOpacity={held ? 0.16 : 0.001} stroke="#fff" strokeOpacity={held ? 0.9 : 0} strokeWidth="2.5" />
      <g style={{ pointerEvents: 'none' }} opacity={set && ['fold', 'plank', 'paint'].includes(p) ? 0 : 1} >{set && p.startsWith('post') ? <g><rect x="-12" y={Y - 220} width="24" height={316 - Y} fill="#a86a30" stroke="#f0b574" strokeWidth="2" /><rect x="-24" y="86" width="48" height="12" rx="4" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.5" /><rect x="-26" y="36" width="52" height="62" fill="#1577ad" opacity="0.45" /></g> : set && p === 'rail' ? <g stroke="#fbbf24" strokeWidth="6" strokeLinecap="round">{Array.from({ length: 11 }, (_, i) => <path key={i} d={`M ${(i - 5) * (R - L) / 10} 20 V -14`} />)}<path d={`M ${(L - R) / 2} -12 H ${(R - L) / 2} M ${(L - R) / 2} 3 H ${(R - L) / 2}`} /></g> : small[p]}</g></g>; };
  const tests = !run || done;
  return (
    <Panel title={params.title || 'Fix the Bridge'} caption="Drag a part to the bridge. Tap Test to try it. Drag a part away to take it off.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <style>{`.bfGo{animation:bfGo 2s linear both}@keyframes bfGo{from{transform:translate(${L - 66}px,0)}to{transform:translate(${R + 62}px,0)}}.bfHalf{animation:bfHalf 1.1s linear both}@keyframes bfHalf{from{transform:translate(${L - 66}px,0)}to{transform:translate(${C - 20}px,0)}}`}</style>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" /><clipPath id="bfClip"><rect x="8" y="4" width={W - 16} height="326" rx="16" /></clipPath>
        <g clipPath="url(#bfClip)" style={{ pointerEvents: 'none' }}><rect width={W} height="332" fill="#2578c0" /><Art.Cloud x={140} y={44} s={0.5} /><Art.Cloud x={500} y={38} s={0.6} />
          <rect y="262" width={W} height="72" fill="#1577ad" /><path d={`M 0 322 Q ${C} 308 ${W} 322 V 334 H 0 Z`} fill="#c99a5b" /><path d={`M 0 262 ${'q 14 -8 28 0 t 28 0 '.repeat(13)}`} stroke="#bae6fd" strokeWidth="4" fill="none" />
          <path d={`M 0 ${Y + 2} H ${L} L ${L + 16} 334 H 0 Z`} fill="#3f9a4f" /><path d={`M ${W} ${Y + 2} H ${R} L ${R - 16} 334 H ${W} Z`} fill="#3f9a4f" /><path d={`M 0 ${Y + 2} H ${L} L ${L + 16} 334 H 0 Z`} fill={Art.fill.shade} opacity="0.5" /><path d={`M ${W} ${Y + 2} H ${R} L ${R - 16} 334 H ${W} Z`} fill={Art.fill.shade} opacity="0.5" />
          {deckArt}</g>
        <rect {...dnd.zone('deck')} x={ZONES.deck.x} y={ZONES.deck.y} width={ZONES.deck.w} height={ZONES.deck.h} rx="14" fill="transparent" stroke="#fff" strokeOpacity={dnd.held ? 0.7 : 0} strokeWidth="2.5" strokeDasharray="9 7" />
        <rect {...dnd.zone('under')} x={ZONES.under.x} y={ZONES.under.y} width={ZONES.under.w} height={ZONES.under.h} rx="14" fill="transparent" stroke="#fff" strokeOpacity={dnd.held ? 0.7 : 0} strokeWidth="2.5" strokeDasharray="9 7" />
        <rect x="8" y={TRAY - 50} width={W - 160} height="102" rx="16" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        {parts.map((p, i) => (dnd.held === p ? null : part(p, i)))}
        <g style={{ pointerEvents: 'none' }}>{wet ? <g transform={`translate(${C} ${load === 'marble' ? 288 : 300}) rotate(${load === 'marble' ? 0 : 14})`}>{rider}</g> : <g key={run} className={run ? (fails ? 'bfHalf' : 'bfGo') : ''} style={run ? undefined : { transform: `translate(${L - 66}px,0)` }}><g transform={`translate(0 ${Y - (has('plank') ? 6 : 0)})`}>{rider}</g></g>}</g>
        <g id="test" role="button" aria-label="Test" onClick={() => { if (!tests) return; setDone(false); setRun(k => k + 1); playSound('whoosh', { loud: 0.3 }); }} style={{ cursor: 'pointer' }} opacity={tests ? 1 : 0.4}><rect x={W - 140} y={TRAY - 50} width="132" height="102" rx="16" fill="#1b2a4c" stroke="#fbbf24" strokeWidth="3" /><path d={`M ${W - 92} ${TRAY - 34} l 40 23 l -40 23 Z`} fill="#fbbf24" /><text x={W - 74} y={TRAY + 38} fontSize="21" fontWeight="800" textAnchor="middle" fill="#fef3c7">Test</text></g>
        {parts.map((p, i) => (dnd.held === p ? part(p, i) : null))}
      </svg>
    </Panel>
  );
}
