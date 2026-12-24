function Display({ params, lumina }) {
  // A street map of tiles: pavement, road, striped crossings, a bike lane, home and school. The child draws the walk
  // from home to school by sliding (or tapping) over tiles, one next to another. At a crossing with a signal or a car
  // coming, a Wait button shows beside the walker when they reach the kerb: waiting lets the light change and the car
  // go by. Drawing onto the crossing without waiting is allowed: the walk just went on the red hand.
  // params.map: rows of 'H' home, 'S' school, '.' pavement, 'r' road, 'z' crossing, 'b' bike lane, 'x' wall.
  // params.waits: { 'r-c': 'signal' | 'car' | 'stop' } crossings where the walker must wait. Cars come from the right.
  // Nothing shows whether the walk is safe: the lesson's Check does that.
  const map = (Array.isArray(params.map) && params.map.length ? params.map : ['H........', '.........', 'rrrrzrrrr', '.........', '........S']).map(String);
  const ROWS = map.length, COLS = Math.max(...map.map(r => r.length));
  const at = k => { const [r, c] = k.split('-').map(Number); return (map[r] || '')[c] || 'x'; };
  const waits = params.waits && typeof params.waits === 'object' ? params.waits : {};
  let home = null, school = null;
  map.forEach((row, r) => row.split('').forEach((ch, c) => { if (ch === 'H') home = r + '-' + c; if (ch === 'S') school = r + '-' + c; }));
  const rc = k => k.split('-').map(Number);
  const adj = (a, b) => { const [r1, c1] = rc(a), [r2, c2] = rc(b); return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1; };

  const [route, setRoute] = useState([]); // [{ k, onRed }]
  const [waited, setWaited] = useState({});
  const drawing = useRef(false);
  const svgRef = useRef(null);

  const keys = route.map(s => s.k);
  const last = keys[keys.length - 1];
  const reached = last === school;
  const onRoad = keys.filter(k => at(k) === 'r').length;
  const onBike = keys.filter(k => at(k) === 'b').length;
  const redCross = route.filter(s => s.onRed).length;
  const goalMet = reached && onRoad === 0 && onBike === 0 && redCross === 0;

  const kerbOf = Object.keys(waits).find(z => last && !reached && adj(last, z) && at(last) !== 'r' && !waited[z] && !keys.includes(z));
  useEffect(() => {
    lumina.goal(goalMet);
    const zebras = keys.filter(k => at(k) === 'z');
    const zs = []; map.forEach((row, r) => row.split('').forEach((ch, c) => { if (ch === 'z') zs.push(c + 1); }));
    lumina.scene({
      places: `home at column ${home ? rc(home)[1] + 1 : '?'} above the road, school at column ${school ? rc(school)[1] + 1 : '?'} below it, striped crossing at column ${zs.join(' and ') || 'none'}`,
      walk: keys.length ? `${keys.length} tiles drawn from home${reached ? ', reaches the school' : ''}` : 'not started',
      crossesTheRoadAt: [...zebras.map(() => 'the striped crossing'), ...(onRoad ? ['the road with no crossing'] : [])].join(', ') || 'nowhere yet',
      walksOnTheBikeLane: onBike ? 'yes' : 'no',
      crossings: Object.keys(waits).map(z => `${waits[z] === 'signal' ? 'a crossing with a walk signal' : waits[z] === 'stop' ? 'a crossing by a stop sign with a car rolling up' : 'a crossing with a car coming'}: ${waited[z] ? (waits[z] === 'signal' ? 'the walker waited; the signal shows walk' : 'the walker waited; the car has gone by') : waits[z] === 'signal' ? 'the signal shows the red hand' : 'the car is still coming'}${route.some(s => s.k === z && s.onRed) ? '; the walker stepped out before waiting' : ''}`).join('; ') || 'no signals',
      walkerAtTheKerbOfASignal: kerbOf ? 'yes' : 'no',
    });
  }, [route, waited, goalMet]);

  const add = (k, fromDown) => {
    const ch = at(k);
    if (ch === 'x') return;
    setRoute(R => {
      const ks = R.map(s => s.k);
      if (!ks.length) return k === home ? [{ k, onRed: false }] : R;
      const tail = ks[ks.length - 1];
      const i = ks.indexOf(k);
      if (i >= 0) return fromDown ? R.slice(0, i + 1) : R;
      if (tail === school) return R;
      if (!adj(tail, k)) return R;
      const hazard = waits[k] && !waited[k];
      return [...R, { k, onRed: !!hazard }];
    });
  };
  const tileAt = e => { const p = svgPoint(svgRef.current, e); const c = Math.floor((p.x - MX) / T), r = Math.floor((p.y - MY) / T); return r >= 0 && r < ROWS && c >= 0 && c < COLS ? r + '-' + c : null; };
  const down = e => { const k = tileAt(e); if (!k) return; drawing.current = true; add(k, true); };
  const move = e => { if (!drawing.current) return; const k = tileAt(e); if (k) add(k, false); };
  const up = () => { drawing.current = false; };

  const T = 64, W = 680;
  const MX = (W - COLS * T) / 2, MY = 16;
  const H = MY + ROWS * T + 16;
  const ctr = k => { const [r, c] = rc(k); return [MX + c * T + T / 2, MY + r * T + T / 2]; };
  const FILL = { '.': '#36455f', r: '#121a2a', z: '#121a2a', b: '#1c5637', H: '#23503a', S: '#23503a', x: '#0f172a' };

  const tiles = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const k = r + '-' + c, ch = at(k), x = MX + c * T, y = MY + r * T;
    tiles.push(<g key={k} id={'tile-' + k} style={{ cursor: ch === 'x' ? 'default' : 'pointer' }}>
      <rect x={x} y={y} width={T} height={T} fill={FILL[ch] || '#475569'} stroke={ch === '.' ? '#5b6d8d' : ch === 'H' || ch === 'S' ? '#4d8a63' : 'none'} strokeWidth="1" />
      {ch === '.' && <path d={`M${x + 2} ${y + T / 2} H${x + T - 2} M${x + T / 2} ${y + 2} V${y + T - 2}`} stroke="#1d293d" strokeOpacity="0.55" strokeWidth="1" />}
      {(ch === 'r' || ch === 'z') && <path d={`M${x} ${y + 1.5} H${x + T} M${x} ${y + T - 1.5} H${x + T}`} stroke="#a9b9d6" strokeWidth="3" />}
      {ch === 'r' && at((r) + '-' + (c + 1)) !== 'x' && <path d={`M${x + 8} ${y + T / 2} H${x + T - 8}`} stroke="#fbbf24" strokeWidth="3" strokeDasharray="12 10" />}
      {ch === 'z' && [0, 1, 2, 3, 4].map(i => <rect key={i} x={x + 6 + i * 11} y={y + 4} width="7" height={T - 8} fill="#f8fafc" />)}
      {ch === 'b' && <Drawn x={x + T / 2} y={y + T / 2} textAnchor="middle" dominantBaseline="central" lift fontSize="34" opacity="0.9">🚲</Drawn>}
      {ch === 'H' && <Drawn x={x + T / 2} y={y + T / 2} textAnchor="middle" dominantBaseline="central" lift fontSize="54">🏠</Drawn>}
      {ch === 'S' && <Drawn x={x + T / 2} y={y + T / 2} textAnchor="middle" dominantBaseline="central" lift fontSize="54">🏫</Drawn>}
    </g>);
  }
  const extras = Object.keys(waits).map(z => {
    const [r, c] = rc(z), kind = waits[z], done = !!waited[z];
    const sx = MX + (c + 1) * T + 6, sy = MY + (r - 1) * T + 6;
    const carX = done ? MX + (c - 3) * T + T / 2 : MX + (c + 2) * T + T / 2, carY = MY + r * T + T / 2;
    return <g key={'w' + z} style={{ pointerEvents: 'none' }}>
      {kind === 'signal' && <g>
        <rect x={sx} y={sy} width="34" height="50" rx="6" fill="#0b1220" /><rect x={sx} y={sy} width="34" height="50" rx="6" fill={Art.fill.shade} stroke="#c9d7ee" strokeWidth="2" />
        <Drawn x={sx + 17} y={sy + 25} textAnchor="middle" dominantBaseline="central" fontSize="30">{done ? '🚶' : '✋'}</Drawn>
        <rect x={sx + 3} y={sy + 3} width="28" height="44" rx="5" fill={done ? '#f8fafc' : '#ef4444'} opacity="0.25" />
      </g>}
      {kind === 'stop' && <Drawn x={sx + 18} y={sy + 26} textAnchor="middle" dominantBaseline="central" lift fontSize="40">🛑</Drawn>}
      {(kind === 'car' || kind === 'stop') && <Drawn x={carX} y={carY} textAnchor="middle" dominantBaseline="central" lift fontSize="50" style={{ transition: 'all 1.2s' }}>🚗</Drawn>}
    </g>;
  });

  const pts = keys.map(ctr);
  const end = pts[pts.length - 1];
  return (
    <Panel title="Walk to School" caption="Slide from home along the tiles to draw the walk. Tap a tile on the walk to go back to it.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        {tiles}
        {extras}
        {pts.length > 1 && <polyline points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke="#22d3ee" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" style={{ pointerEvents: 'none' }} />}
        {end && !reached && <Drawn x={end[0]} y={end[1]} textAnchor="middle" dominantBaseline="central" fontSize="48" style={{ pointerEvents: 'none' }}>🚶</Drawn>}
        {kerbOf && (() => { const [kx, ky] = ctr(last); const bx = kx - 118 >= MX ? kx - 118 : Math.min(W - 110, kx + 26), by = ky - 22; // left of the walker: the signal or stop sign is drawn on the right
          return <g id="wait" onPointerDown={e => { e.stopPropagation(); setWaited(W0 => ({ ...W0, [kerbOf]: true })); }} style={{ cursor: 'pointer' }}>
            <rect x={bx} y={by} width="92" height="44" rx="12" fill="#334155" stroke="#e2e8f0" strokeWidth="2" />
            <Drawn x={bx + 24} y={by + 23} textAnchor="middle" dominantBaseline="central" fontSize="28">✋</Drawn>
            <text x={bx + 58} y={by + 28} textAnchor="middle" fontSize="17" fill="#e2e8f0">wait</text>
          </g>; })()}
      </svg>
    </Panel>
  );
}
