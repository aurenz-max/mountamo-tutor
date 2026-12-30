function Display({ params, lumina }) {
  // Block ruler (ready for kindergarten): how long something is in blocks, laid end to end from the same start. A tap on the pile puts
  // one more block on the end; a tap on the blocks takes the last one off. Some asks want the line longer than the thing.
  // params.thing: 'worm' | 'crocodile' | 'snake' | 'caterpillar' lie flat; 'flower' stands up. params.len: its length in blocks, 2-7.
  // params.more: blocks past the end, 0-2. params.start: blocks there at first.
  // Kindergarten params (a preschool play day sets none of them, so its canvas is as it was):
  // params.unit 'hand': hand prints laid end to end in place of blocks. params.record: once the line is laid, tap the
  // numeral of how many units long it is. params.guess: tap a numeral as a guess before any unit is laid (never judged).
  // A library drawing w wide, its middle at cx and its foot on y = foot; flip turns it to face right.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  // The place outdoors at night: sky, far hills, ground line at G. The parts below G are drawn over it.
  const night = (w, h, G, stars = 24) => (
    <g style={{ pointerEvents: 'none' }}>
      <Art.Sky w={w} h={h} time="night" />{stars ? <Art.Stars w={w} h={G - 50} n={stars} seed={5} dots /> : null}
      <Art.Hills y={G - 50} w={w} h={h} color="#152247" amp={26} n={3} /><Art.Hills y={G - 22} w={w} h={h} color="#102a3c" amp={20} n={4} />
      <rect y={G - 1} width={w} height={h - G + 1} fill="#0c2320" />
    </g>
  );
  // Ground cut open: dark earth with stones in it, and grass along the top.
  const earth = (x, y, w, h, o = {}) => (
    <g style={{ pointerEvents: 'none' }}>
      <rect x={x} y={y} width={w} height={h} fill={o.color || '#3c281b'} /><rect x={x} y={y} width={w} height={h} fill={Art.fill.shade} opacity="0.7" />
      {Array.from({ length: Math.floor((w * h) / 2600) }, (_, i) => { const hash = k => { const v = Math.sin((i + 1) * k + x) * 43758.5; return v - Math.floor(v); }, px = x + 9 + hash(12.98) * (w - 20), py = y + 15 + hash(78.23) * Math.max(1, h - 22), r = 2 + hash(37.7) * 3; return <path key={i} d={`M ${px - r} ${py} l ${r * 0.7} ${-r * 0.8} h ${r * 0.8} l ${r * 0.8} ${r * 0.8} l ${-r * 0.6} ${r * 0.7} h ${-r} Z`} fill={o.stone || '#6b5a4c'} stroke={Art.line(o.stone || '#6b5a4c')} strokeOpacity="0.45" strokeWidth="0.8" />; })}
      {o.grass === false ? null : <g><path d={`M ${x} ${y} H ${x + w} V ${y + 6} ${Array.from({ length: Math.floor(w / 9) }, (_, i) => `L ${x + w - i * 9 - 4.5} ${y + (i % 3 ? 9 : 12)} L ${x + w - i * 9 - 9} ${y + 6}`).join(' ')} L ${x} ${y + 6} Z`} fill="#22733f" /><path d={`M ${x} ${y} H ${x + w}`} stroke="#7be38f" strokeWidth="2" /></g>}
    </g>
  );

  const PIC = { 'worm': [1.300, 0.393], 'snake': [1.300, 0.419], 'caterpillar': [1.300, 0.510], 'sunflower': [0.764, 1.300], 'pine-tree': [0.819, 1.300] };
  const pic = (thing, emoji, cx, foot, w, flip) => { const F = w / PIC[thing][0], h = PIC[thing][1] * F; return <g transform={`translate(${cx} 0) scale(${flip ? -1 : 1} 1)`} style={{ pointerEvents: 'none' }}><Drawn thing={thing} y={foot - h / 2 - Math.min(0.55 * F - h / 2, 0.15 * F)} fontSize={F} textAnchor="middle" dominantBaseline="central">{emoji}</Drawn></g>; };
  const W = 680, H = 450, KINDS = ['worm', 'crocodile', 'snake', 'caterpillar', 'flower'], thing = KINDS.includes(params.thing) ? params.thing : 'worm', tall = thing === 'flower', len = Math.max(2, Math.min(7, Number(params.len) || 3)), need = len + (Number(params.more) || 0), MAX = tall ? 6 : 8;
  const [n, setN] = useState(Math.max(0, Math.min(MAX, Number(params.start) || 0)));
  const hand = params.unit === 'hand', record = params.record === true, guessing = params.guess === true, unit = hand ? 'hand' : 'block';
  const [guess, setGuess] = useState(null);
  const [rec, setRec] = useState(null);
  const waiting = guessing && guess === null; // the guess comes before the first unit
  const numeralTap = k => { if (waiting) setGuess(k); else if (record) setRec(r => (r === k ? null : k)); };
  const U = tall ? 58 : 72, X0 = 52, GROUND = 424, L = len * U, COL = ['#ef4444', '#3b82f6', '#facc15', '#22c55e', '#a855f7', '#f97316', '#14b8a6', '#ec4899'];
  useEffect(() => { lumina.goal(n === need && (!record || rec === need)); const gap = n - len; lumina.scene({ thing: `a ${thing} ${tall ? 'standing up' : 'lying down'}`, [hand ? 'hands' : 'blocks']: n ? (gap < 0 ? `end before the ${thing} ends` : gap === 0 ? `end where the ${thing} ends` : `go past the end of the ${thing}`) : 'none yet', ...(guessing ? { guess: guess === null ? 'not yet' : guess } : {}), ...(record ? { numeralTapped: rec === null ? 'none' : rec } : {}) }); }, [n, guess, rec]);
  useEffect(() => {
    if (!record) return;
    const rules = [];
    for (const [says, because] of [[need + 1, `counted the edge after the last ${unit} as one more`], [need - 1, `left out the first ${unit}`], [MAX, `counted every ${unit} the line can hold`], [need + 2, `counted one ${unit} twice and the edge too`]])
      if (says !== need && says > 0 && !rules.some(r => r.says === says)) rules.push({ says, because });
    lumina.answer(need, rules.slice(0, 3));
  }, []);
  const add = () => { if (n < MAX && !waiting) { playSound('pop'); setN(n + 1); } }, off = () => { if (n > 0) { playSound('whoosh'); setN(n - 1); } };
  const block = (x, y, c, k) => hand ? <g key={k} transform={`translate(${x} ${y})`}><rect x="3" y="3" width={U - 6} height={U - 6} rx="10" fill="#fde7c7" fillOpacity="0.16" stroke="#fcd9a8" strokeWidth="2" strokeDasharray="5 4" /><Drawn x={U / 2} y={U / 2 + 2} textAnchor="middle" dominantBaseline="middle" fontSize={U * 0.78}>🖐️</Drawn></g> : <g key={k} transform={`translate(${x} ${y})`}><rect x="2" y="2" width={U - 4} height={U - 4} rx="7" fill={c} stroke={Art.line(c)} strokeWidth="2.5" /><rect x="2" y="2" width={U - 4} height={U - 4} rx="7" fill="url(#brLight)" /><rect x="11" y="11" width={U - 22} height={U - 22} rx="4" fill={c} stroke="#000" strokeOpacity="0.28" strokeWidth="2.5" /><path d={`M 11 ${U - 11} H ${U - 11} V 11`} fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="2" strokeLinejoin="round" /><path d={`M 7 ${U - 16} V 7 H ${U - 16}`} fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></g>;
  // Each animal runs from exactly 0 to L along its own line; the flower goes up from 0 to -L. A long body is stretched, never cut short.
  const lie = (id, emoji, h, over = 0) => { const w = L + over, own = (PIC[id][1] / PIC[id][0]) * w; return <g><Art.Shadow x={L / 2} y={38} w={L * 0.8} /><g clipPath="url(#brWhole)"><g transform={`translate(0 40) scale(1 ${h / own}) translate(0 -40)`}>{pic(id, emoji, w / 2, 40, w, true)}</g></g></g>; };
  const croc = <g><Art.Shadow x={L / 2} y={36} w={L * 0.8} />
    {[118, L - 120].map(x => <g key={x}>{paint('#256d3c', <path d={`M ${x + 22} 8 Q ${x + 34} 22 ${x + 22} 36 H ${x + 44} l 4 -4 l -8 -4 Q ${x + 46} 18 ${x + 40} 6 Z`} />)}</g>)}
    {paint('#2f9150', <path d={`M 0 24 Q 44 6 92 -14 Q 130 -30 ${L / 2} -31 Q ${L - 140} -32 ${L - 112} -24 Q ${L - 100} -40 ${L - 84} -38 Q ${L - 72} -36 ${L - 68} -22 Q ${L - 36} -14 ${L - 16} -14 Q ${L - 12} -20 ${L - 6} -18 Q ${L} -14 ${L} -5 Q ${L - 30} 2 ${L - 78} 2 L ${L - 8} 9 Q ${L - 4} 16 ${L - 14} 18 Q ${L - 60} 22 ${L - 100} 20 Q ${L / 2} 32 110 20 Q 50 18 0 24 Z`} />)}
    <path d={`M 60 14 Q ${L / 2} 34 ${L - 96} 18 Q ${L / 2} 22 60 14 Z`} fill="#d9e6a0" opacity="0.85" /><path d={`M ${L - 78} 2 Q ${L - 30} 2 ${L} -5 L ${L - 8} 9 Z`} fill="#7a1f2b" />
    {[0, 1, 2, 3, 4, 5].map(i => <g key={i} fill="#fffbe8"><path d={`M ${L - 62 + i * 10} ${1.5 - i * 0.9} l 3 6 l 3 -6.5 Z`} /><path d={`M ${L - 58 + i * 9} ${4 + i * 0.9} l 3 -5 l 3 5.5 Z`} /></g>)}
    {Array.from({ length: Math.floor((L - 160) / 17) }, (_, i) => { const x = 50 + i * 17, y = x < 92 ? 2 - (x - 50) * 0.38 : Math.max(-31, -14 - (x - 92) * 0.3); return <path key={i} d={`M ${x} ${y + 3} l 9 -11 l 8 9 Z`} fill="#1f6b3a" stroke="#8df0ae" strokeWidth="1.2" strokeLinejoin="round" />; })}
    {Array.from({ length: Math.floor((L - 200) / 20) }, (_, i) => <g key={i} fill="none" stroke="#17532c" strokeWidth="1.8" opacity="0.8"><path d={`M ${106 + i * 20} -16 q 7 5 14 0 M ${112 + i * 20} -5 q 7 5 14 0 M ${106 + i * 20} 6 q 7 5 14 0`} /></g>)}
    {[84, L - 154].map(x => <g key={x}>{paint('#2f9150', <path d={`M ${x} 6 Q ${x + 8} -8 ${x + 26} -2 Q ${x + 36} 12 ${x + 26} 26 L ${x + 40} 34 l -3 5 H ${x + 10} Q ${x + 14} 24 ${x} 6 Z`} />)}</g>)}
    <circle cx={L - 86} cy="-29" r="6.5" fill="#fde047" stroke="#fff7c2" strokeWidth="1.4" /><ellipse cx={L - 85} cy="-29" rx="2" ry="5.4" fill="#111827" /><circle cx={L - 9} cy="-13" r="2" fill="#17532c" /></g>;
  const body = { worm: () => lie('worm', '🪱', L * 0.32), crocodile: () => croc, snake: () => lie('snake', '🐍', L * 0.3, L * 0.085), caterpillar: () => lie('caterpillar', '🐛', L * 0.3), flower: () => <g><Art.Shadow x={-6} y={0} w={90} />{pic('sunflower', '🌻', -6, 2, (L + 2) * PIC.sunflower[0] / PIC.sunflower[1])}</g> }[thing]();
  const bx = i => (tall ? 296 : X0 + i * U), by = i => (tall ? GROUND - (i + 1) * U : 206);
  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <Art.Defs />
        <defs><linearGradient id="brLight" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.3" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></linearGradient><clipPath id="brWhole"><rect x="0" y="-150" width={L} height="200" /></clipPath><clipPath id="brView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#brView)">
          <g style={{ pointerEvents: 'none' }}>{tall ? <g>{night(W, H, GROUND, 26)}{[[70, 90], [400, 70], [620, 84]].map(([x, w]) => <g key={x} opacity="0.75">{pic('pine-tree', '🌲', x, GROUND, w)}</g>)}{earth(0, GROUND, 680, 40)}</g> : <g>{night(W, H, 104, 18)}{earth(0, 100, 680, 350, { color: '#4a3524' })}<path d={`M ${X0 - 6} 96 V 290`} stroke="#fecaca" strokeWidth="10" strokeLinecap="round" /><path d={`M ${X0 - 6} 96 V 290`} stroke="#dc2626" strokeWidth="7" strokeLinecap="round" /></g>}
            <g transform={tall ? `translate(210 ${GROUND})` : `translate(${X0} 158)`}>{body}</g></g>
          <g id="blocks" onClick={off} style={{ cursor: 'pointer' }}>{n > 0 && <rect x={tall ? 290 : X0} y={tall ? GROUND - n * U : 202} width={tall ? 70 : n * U} height={tall ? n * U : 80} fill="#fff" fillOpacity="0.001" />}{Array.from({ length: n }, (_, i) => block(bx(i), by(i), COL[i], i))}</g>
          <g id="pile" onClick={add} style={{ cursor: 'pointer' }} transform={tall ? 'translate(530 356)' : 'translate(340 378)'}><rect x="-96" y="-58" width="200" height="128" rx="14" fill="#020617" opacity="0.4" filter={Art.filter.soft} /><rect x="-100" y="-66" width="200" height="128" rx="12" fill={Art.fill.wood} stroke="#f0b574" strokeWidth="2.5" /><rect x="-88" y="-54" width="176" height="104" rx="6" fill="#1d130c" /><path d="M -88 50 V -54 H 88" fill="none" stroke="#000" strokeOpacity="0.5" strokeWidth="5" /><g style={{ pointerEvents: 'none' }} transform={`translate(${-U} ${tall ? -2 : -22})`}>{block(0, 0, '#3b82f6', 'a')}{block(U, 0, '#facc15', 'b')}{block(U / 2, -U * 0.62, '#ef4444', 'c')}</g></g>
          {(guessing || record) && <g id="numerals">{Array.from({ length: MAX }, (_, i) => i + 1).map(k => <g key={k} id={'num-' + k} transform={`translate(${W / 2 + (k - (MAX + 1) / 2) * 58} 40)`} onClick={() => numeralTap(k)} style={{ cursor: 'pointer' }}>
            <circle r="24" fill={rec === k ? '#334155' : '#1e293b'} stroke={rec === k ? '#e2e8f0' : '#64748b'} strokeWidth={rec === k ? 4 : 2} />
            {guess === k && <circle r="30" fill="none" stroke="#fbbf24" strokeWidth="3" strokeDasharray="5 5" />}
            <text y="1" textAnchor="middle" dominantBaseline="middle" fontSize="24" fontWeight="700" fill="#e2e8f0">{k}</text></g>)}</g>}
        </g>
      </svg>
    </Panel>
  );
}
