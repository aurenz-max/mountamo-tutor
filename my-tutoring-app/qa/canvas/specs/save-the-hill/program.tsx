function Display({ params, lumina }) {
  // Save the Hill (grade 2): an open build against erosion. Rain washes bare soil down a slope, and wind blows loose
  // sand off a dune. The child builds anything that holds the land: plants whose roots hold the soil, rocks that keep
  // the rain off it, logs laid flat as steps, a tall fence that stops the wind. Many builds are right. The goal reads
  // what the build does (every step of the slope that faces the weather is covered, or a windbreak stands between the
  // dune and the road), never one layout. A log laid across a step has nothing under its middle and falls off (the
  // kit's settleBlocks), so logs only hold on flat steps.
  // params.world: 'hill' (rain on a hill with a house on top) | 'dune' (wind on a sand dune beside a road).
  // params.ground: soil height per column, left to right (14 columns; the hill's first column holds the house).
  // params.parts: how many of each part the bin holds ({ plant, rock, log, fence }; leave one out for none, null for no limit).
  const COLS = 14, ROWS = 6, CELL = 44, BX = 32, BY = 34, W = 680, H = 480;
  const world = params.world === 'dune' ? 'dune' : 'hill';
  const raw = Array.isArray(params.ground) && params.ground.length ? params.ground : [3, 3, 2, 1, 0];
  const soil = Array.from({ length: COLS }, (_, c) => Math.max(0, Math.min(4, Number(raw[c]) || 0)));
  // The house stands on the hill's first column, two squares tall, so nothing is built inside it.
  const ground = soil.map((g, c) => (world === 'hill' && c === 0 ? g + 2 : g));
  const KINDS = { plant: { w: 1, h: 1 }, rock: { w: 1, h: 1 }, log: { w: 2, h: 1 }, fence: { w: 1, h: 2, turn: true } };
  const counts = params.parts || { plant: null, rock: null };
  const parts = {};
  for (const k of Object.keys(KINDS)) if (k in counts) parts[k] = Object.assign({}, KINDS[k], counts[k] == null ? {} : { count: counts[k] });
  const svgRef = useRef(null);
  const b = useBuild({ svgRef, board: { x: BX, y: BY, cols: COLS, rows: ROWS, cell: CELL }, parts, ground, settle: ps => settleBlocks(ps, { ground, cols: COLS }) });
  const t = buildTop(b.pieces, { ground, cols: COLS });

  // The steps of the slope that face the weather: a column whose soil drops to the next one.
  const first = world === 'hill' ? 1 : 0;
  const steps = soil.map((g, c) => c).filter(c => c >= first && c < COLS - 1 && soil[c] > soil[c + 1]);
  const coverOf = c => b.standing.find(p => c >= p.col && c < p.col + p.w && p.row === ground[c]);
  const covered = steps.filter(c => coverOf(c));
  const duneEnd = soil.findIndex((g, c) => c > 0 && g === 0 && soil[c - 1] > 0);
  const ROAD = [9, 12];
  const windbreak = world === 'dune' && Array.from({ length: ROAD[0] - duneEnd }, (_, i) => duneEnd + i).some(c => t.built[c] >= 2);
  const held = covered.length === steps.length;
  const met = world === 'dune' ? held || windbreak : held;
  const fell = b.pieces.filter(p => p.fell).length;

  const stepName = c => `step ${steps.indexOf(c) + 1}`;
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      world: world === 'hill' ? 'a hill with a house on top; rain is coming' : 'a sand dune beside a road; wind blows from the dune toward the road',
      stepsDownTheSlope: steps.length,
      coveredSteps: covered.map(c => `${stepName(c)} has a ${coverOf(c).kind} on it`),
      bareSteps: steps.filter(c => !coverOf(c)).map(stepName),
      piecesStanding: Object.fromEntries(Object.keys(parts).map(k => [k, b.standing.filter(p => p.kind === k).length]).filter(e => e[1])),
      piecesThatFellOff: fell,
      ...(world === 'dune' ? { tallestThingBetweenDuneAndRoadSquares: Math.max(0, ...Array.from({ length: ROAD[0] - duneEnd }, (_, i) => t.built[duneEnd + i])) } : {}),
    });
  }, [b.pieces]);

  // A test the child may run: rain on the hill, or wind on the dune. The verdict is Check's.
  const [test, setTest] = useState(null);
  const run = () => { setTest({ at: Date.now(), bare: steps.filter(c => !coverOf(c)), wall: windbreak, held }); playSound(world === 'hill' ? 'splash' : 'whoosh'); };
  useEffect(() => { setTest(null); }, [b.pieces]);
  const [now, setNow] = useState(0);
  useEffect(() => { if (!test) return; const id = setInterval(() => setNow(Date.now()), 80); return () => clearInterval(id); }, [test]);
  const k = test ? Math.max(0, Math.min(1, (now - test.at) / 2200)) : 0;
  const washed = test && world === 'hill' ? test.bare : [];
  const sanded = test && world === 'dune' && !test.wall && !test.held;

  const bottom = BY + ROWS * CELL, yOf = r => bottom - r * CELL;
  const xOf = c => BX + c * CELL;
  const SOIL = world === 'hill' ? ['#92400e', '#78350f'] : ['#fcd34d', '#f59e0b'];
  const D = 6;
  const piece = (kind, x, y, w, h) => {
    if (kind === 'plant') return <g>
      <path d={`M ${x + 8} ${y + h} q 4 10 0 18 M ${x + w / 2} ${y + h} q -3 12 2 22 M ${x + w - 8} ${y + h} q -4 10 0 16`} stroke="#a16207" strokeWidth="2" fill="none" />
      <ellipse cx={x + w / 2} cy={y + h - 4} rx={w / 2 - 2} ry="7" fill="#15803d" />
      {[-12, -4, 4, 12].map((dx, i) => <path key={i} d={`M ${x + w / 2 + dx} ${y + h - 6} q ${dx * 0.4} -16 ${dx * 0.9} -${22 + (i % 2) * 8}`} stroke="#22c55e" strokeWidth="5" strokeLinecap="round" fill="none" />)}
      <circle cx={x + w / 2 + 6} cy={y + 8} r="4" fill="#facc15" />
    </g>;
    if (kind === 'rock') return <g>
      <path d={`M ${x + 3} ${y + h} L ${x + 2} ${y + 14} Q ${x + 8} ${y + 3} ${x + w / 2} ${y + 4} Q ${x + w - 4} ${y + 4} ${x + w - 2} ${y + 16} L ${x + w - 3} ${y + h} Z`} fill="#94a3b8" stroke="#334155" strokeWidth="2" />
      <path d={`M ${x + 10} ${y + 14} q 8 -6 16 -2`} stroke="#e2e8f0" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>;
    if (kind === 'log') return <g>
      <path d={`M ${x} ${y + 4} l ${D} ${-D} h ${w - 6} v ${h - 8} l ${-D} ${D} Z`} fill="#ca8a04" opacity="0.7" />
      <rect x={x} y={y + 4} width={w - 4} height={h - 8} rx={(h - 8) / 2} fill="#a16207" stroke="#451a03" strokeWidth="2" />
      <ellipse cx={x + w - 6} cy={y + h / 2} rx="6" ry={(h - 8) / 2} fill="#fde68a" stroke="#451a03" strokeWidth="2" />
      <path d={`M ${x + 8} ${y + h / 2 - 3} H ${x + w - 20}`} stroke="#78350f" strokeWidth="2" />
    </g>;
    return <g>{/* a fence: posts and rails, standing or lying */}
      {(w < h ? [x + 6, x + w - 10] : [x + 4, x + w / 2 - 2, x + w - 8]).map((px, i) => w < h
        ? <rect key={i} x={px} y={y + 2} width="6" height={h - 2} rx="2" fill="#d6d3d1" stroke="#57534e" strokeWidth="1.5" />
        : <rect key={i} x={px} y={y + 4} width="5" height={h - 6} rx="2" fill="#d6d3d1" stroke="#57534e" strokeWidth="1.5" />)}
      {w < h
        ? [0.2, 0.5, 0.8].map(f => <rect key={f} x={x + 2} y={y + h * f} width={w - 4} height="6" rx="2" fill="#e7e5e4" stroke="#57534e" strokeWidth="1.5" />)
        : <rect x={x + 2} y={y + h / 2 - 3} width={w - 4} height="6" rx="2" fill="#e7e5e4" stroke="#57534e" strokeWidth="1.5" />}
    </g>;
  };

  const binKinds = Object.keys(parts);
  const binX = i => 70 + i * 120;
  return (
    <Panel title={world === 'hill' ? 'Save the Hill' : 'Stop the Sand'} caption={`Drag parts from the bin onto the land. Drag one back to the bin to take it off.${parts.fence ? ' Tap a fence to stand it up or lay it down.' : ''} ${world === 'hill' ? 'Rain' : 'Wind'} tries it out.`}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...b.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="shSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={test && world === 'hill' ? '#1b2436' : '#081228'} /><stop offset="1" stopColor="#123a6e" /></linearGradient>
          <linearGradient id="shSoil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={SOIL[0]} /><stop offset="1" stopColor={SOIL[1]} /></linearGradient>
          <filter id="shSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>
        <style>{`.shRain{animation:shRain .6s linear infinite}@keyframes shRain{from{transform:translateY(-40px)}to{transform:translateY(260px)}}
.shSand{animation:shSand 1.2s linear infinite}@keyframes shSand{from{transform:translateX(0);opacity:.9}to{transform:translateX(var(--go));opacity:0}}
.shCloud{animation:shDrift 20s ease-in-out infinite alternate}@keyframes shDrift{to{transform:translateX(40px)}}`}</style>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x="12" y="12" width={W - 24} height={bottom - 12 + 16} rx="14" fill="url(#shSky)" />
        <g className="shCloud" fill={test && world === 'hill' ? '#cbd5e1' : '#fff'} opacity="0.9" style={{ pointerEvents: 'none' }}>
          <circle cx="400" cy="46" r="18" /><circle cx="424" cy="36" r="24" /><circle cx="450" cy="48" r="16" /><rect x="396" y="46" width="58" height="18" rx="9" />
        </g>
        <rect {...b.board()} x={BX} y={BY} width={COLS * CELL} height={ROWS * CELL} fill="transparent" />
        {/* the land, step by step */}
        <g style={{ pointerEvents: 'none' }}>
          <rect x="12" y={bottom} width={W - 24} height="16" rx="4" fill={world === 'hill' ? '#65a30d' : '#fde68a'} />
          {soil.map((g, c) => g > 0 && <g key={c}>
            <rect x={xOf(c)} y={yOf(g)} width={CELL + 0.5} height={g * CELL} fill="url(#shSoil)" />
            {Array.from({ length: g }, (_, r) => <circle key={r} cx={xOf(c) + 10 + ((c * 7 + r * 13) % 22)} cy={yOf(r) - 12} r="2.5" fill={world === 'hill' ? '#451a03' : '#b45309'} opacity="0.5" />)}
            {world === 'hill' && <rect x={xOf(c)} y={yOf(g)} width={CELL + 0.5} height="5" fill="#a3e635" opacity="0.6" />}
          </g>)}
          {/* the washed out gullies after a rain test */}
          {washed.map(c => <path key={c} d={`M ${xOf(c) + 6} ${yOf(soil[c])} q 10 ${12 * k} 4 ${CELL * soil[c] * 0.6 * k} M ${xOf(c) + 24} ${yOf(soil[c])} q -6 ${10 * k} 2 ${CELL * soil[c] * 0.5 * k}`} stroke="#451a03" strokeWidth="6" fill="none" strokeLinecap="round" />)}
          {washed.length > 0 && <ellipse cx={xOf(Math.max(...washed) + 1) + 40} cy={bottom - 4} rx={30 * k * washed.length} ry={8 * k + 2} fill="#78350f" />}
          {world === 'dune' && <g>
            <rect x={xOf(ROAD[0])} y={bottom - 6} width={(ROAD[1] - ROAD[0] + 1) * CELL} height="12" rx="3" fill="#475569" />
            {[0, 1, 2].map(i => <rect key={i} x={xOf(ROAD[0]) + 16 + i * 52} y={bottom - 1} width="24" height="3" fill="#fef08a" />)}
            <text x={xOf(ROAD[1]) + 4} y={bottom - 10} fontSize="30">🚌</text>
            {sanded && <path d={`M ${xOf(ROAD[0])} ${bottom - 4} Q ${xOf(ROAD[0]) + 60} ${bottom - 4 - 22 * k} ${xOf(ROAD[0]) + 140} ${bottom - 4} Z`} fill="#fcd34d" />}
          </g>}
        </g>
        {world === 'hill' && <g transform={`translate(${xOf(0) + CELL / 2} ${yOf(soil[0])}) rotate(${washed.includes(1) ? 10 * k : 0})`} style={{ pointerEvents: 'none' }}>
          <rect x="-18" y="-54" width="36" height="54" fill="#fef3c7" stroke="#92400e" strokeWidth="2" />
          <path d="M -24 -52 L 0 -80 L 24 -52 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
          <rect x="-6" y="-24" width="12" height="24" fill="#92400e" /><rect x="-14" y="-46" width="10" height="10" fill="#7dd3fc" />
        </g>}
        {Array.from({ length: COLS * ROWS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return <rect key={i} id={`c${c}-${r}`} x={xOf(c)} y={yOf(r + 1)} width={CELL} height={CELL} fill="none" style={{ pointerEvents: 'none' }} />; })}
        {b.ghost && <rect x={xOf(b.ghost.col)} y={yOf(b.ghost.row + b.ghost.h)} width={b.ghost.w * CELL} height={b.ghost.h * CELL} rx="4" fill="none" stroke="#94a3b8" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {b.pieces.map(p => {
          if (b.held && b.held.id === p.id) return null;
          const r = b.rect(p);
          const tilt = p.fell ? `rotate(${(p.side || 1) * 24} ${r.x + r.w / 2} ${r.y + r.h})` : undefined;
          return <g key={p.id} {...b.piece(p.id)} transform={tilt}><rect x={r.x} y={r.y} width={r.w} height={r.h} fill="transparent" />{piece(p.kind, r.x, r.y, r.w, r.h)}</g>;
        })}
        {test && world === 'hill' && k < 1 && <g style={{ pointerEvents: 'none' }}>{Array.from({ length: 30 }, (_, i) => <line key={i} className="shRain" x1={BX + ((i * 47) % (COLS * CELL))} y1={BY + (i % 5) * 10} x2={BX + ((i * 47) % (COLS * CELL)) - 3} y2={BY + (i % 5) * 10 + 14} stroke="#bfdbfe" strokeWidth="2.5" strokeLinecap="round" style={{ animationDelay: (i * 0.04).toFixed(2) + 's' }} />)}</g>}
        {test && world === 'dune' && k < 1 && <g style={{ pointerEvents: 'none' }}>{Array.from({ length: 18 }, (_, i) => <circle key={i} className="shSand" cx={xOf(i % 4)} cy={yOf(soil[i % 4]) - 6 - (i % 3) * 8} r="3" fill="#f59e0b" style={{ '--go': `${(test.wall ? (ROAD[0] - 3) * CELL - 60 : 9 * CELL)}px`, animationDelay: (i * 0.07).toFixed(2) + 's' }} />)}</g>}
        {/* the test button */}
        <g id="test" onClick={run} style={{ cursor: 'pointer' }}>
          <rect x={W - 150} y={22} width={118} height={46} rx="12" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <text x={W - 91} y={52} textAnchor="middle" fontSize="18" fill="#e2e8f0">{world === 'hill' ? 'Rain 🌧️' : 'Wind 🌬️'}</text>
        </g>
        {/* the bin */}
        <rect x="20" y={bottom + 30} width={W - 40} height={H - bottom - 42} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {binKinds.map((kd, i) => {
          const w = parts[kd].w * CELL, h = parts[kd].h * CELL, x = binX(i), y = bottom + 44 + (2 * CELL - h) / 2, n = b.left(kd);
          return <g key={kd} {...b.bin(kd)} opacity={n > 0 ? 1 : 0.3}>
            <rect x={x - 10} y={bottom + 36} width={w + 20} height={2 * CELL + 20} fill="transparent" />
            {b.picked === kd && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx="8" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="6 5" />}
            {piece(kd, x, y, w, h)}
            {n !== Infinity && <text x={x + w / 2} y={H - 18} textAnchor="middle" fontSize="15" fill="#cbd5e1">{n} left</text>}
          </g>;
        })}
        {b.held && <g style={{ pointerEvents: 'none' }} opacity="0.9">{piece(b.held.kind, b.held.x - b.held.w / 2, b.held.y - b.held.h / 2, b.held.w, b.held.h)}</g>}
      </svg>
    </Panel>
  );
}
