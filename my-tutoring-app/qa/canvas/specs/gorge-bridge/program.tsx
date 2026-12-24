function Display({ params, lumina }) {
  // Supply Gorge Crossing (grade 3-5 engineering design, 3-5-ETS1): an open build. The child builds a bridge from
  // wood beams, steel beams and concrete piers to carry a truck of a given weight across a gorge, within a budget.
  // A beam holds the truck when the longest stretch of it with nothing underneath is short enough for its material and
  // the truck's weight (wood: 2 squares under 12 t, 1 under 20 t, none under 30 t; steel: 2 squares under any of
  // them); a beam hanging past its last support counts double. Many bridges pass: steel on two piers, wood on more.
  // The kit's useBuild, settleBlocks (gravity) and buildTop (a road from bank to bank) read the build.
  // params.truckWeight: tons. params.budget: dollars (absent: no limit). params.tests: test drives (absent: no limit).
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  const tyre = (cx, cy, r, key) => (
    <g key={key} transform={`translate(${cx} ${cy})`} style={{ pointerEvents: 'none' }}>
      <circle r={r} fill="#141b2b" stroke="#8ea3c7" strokeWidth={Math.max(1.2, r * 0.07)} />
      <circle r={r * 0.86} fill="none" stroke="#33415c" strokeWidth={r * 0.16} strokeDasharray={`${r * 0.2} ${r * 0.14}`} />
      <circle r={r * 0.6} fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1" />
      <circle r={r * 0.42} fill="#475569" />
      {r > 8 ? [0, 72, 144, 216, 288].map(a => <circle key={a} cy={-r * 0.3} r={r * 0.07} fill="#e2e8f0" transform={`rotate(${a})`} />) : null}
      <circle r={r * 0.15} fill="#e2e8f0" />
    </g>
  );
  // A lorry's cab facing right: raked windscreen, door, lamp and bumper. (x, y) is its top left corner.
  const cab = (x, y, w, h, color = '#2563eb') => (
    <g transform={`translate(${x} ${y})`}>
      {paint(color, <path d={`M 0 ${h} V 6 Q 0 0 6 0 H ${w * 0.62} Q ${w * 0.7} 0 ${w * 0.74} 5 L ${w * 0.88} ${h * 0.46} L ${w * 0.96} ${h * 0.52} Q ${w} ${h * 0.55} ${w} ${h * 0.62} V ${h} Z`} />)}
      <path d={`M ${w * 0.2} ${h * 0.46} V ${h * 0.14} H ${w * 0.6} Q ${w * 0.65} ${h * 0.14} ${w * 0.67} ${h * 0.18} L ${w * 0.78} ${h * 0.46} Z`} fill="#17466b" stroke="#a5dcff" strokeWidth="1.6" strokeLinejoin="round" />
      <path d={`M ${w * 0.27} ${h * 0.42} L ${w * 0.4} ${h * 0.18} H ${w * 0.5} L ${w * 0.37} ${h * 0.42} Z`} fill="#e0f2fe" opacity="0.45" />
      <path d={`M ${w * 0.16} ${h * 0.1} V ${h * 0.92} M ${w * 0.56} ${h * 0.46} V ${h * 0.92}`} stroke="#0b1224" strokeOpacity="0.45" strokeWidth="1.4" fill="none" />
      <rect x={w * 0.4} y={h * 0.55} width={w * 0.11} height={Math.max(1.6, h * 0.045)} rx="1" fill="#e2e8f0" />
      <circle cx={w * 0.92} cy={h * 0.7} r={h * 0.075} fill="#fff3b0" stroke="#fde68a" strokeWidth="1" />
      <rect x={w * 0.8} y={h * 0.88} width={w * 0.26} height={h * 0.12} rx="2" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="0.8" />
    </g>
  );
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
  // A wooden crate: planks, a frame round them, a brace and nails.
  const crate = (x, y, w, h, key) => { const t = Math.min(w, h) * 0.14; return (
    <g key={key} style={{ pointerEvents: 'none' }}>
      <rect x={x} y={y} width={w} height={h} rx={t * 0.4} fill="#7a4317" stroke="#f0b574" strokeWidth={Math.max(1.4, w * 0.03)} />
      {[0.25, 0.5, 0.75].map(f => <path key={f} d={`M ${x + t} ${y + h * f} H ${x + w - t}`} stroke="#43210a" strokeWidth={Math.max(1, h * 0.025)} />)}
      <path d={`M ${x + t} ${y + h - t} L ${x + w - t} ${y + t}`} stroke="#43210a" strokeWidth={t * 1.25} /><path d={`M ${x + t} ${y + h - t} L ${x + w - t} ${y + t}`} stroke="#b06a2c" strokeWidth={t * 0.9} />
      <rect x={x + t / 2} y={y + t / 2} width={w - t} height={h - t} fill="none" stroke="#b06a2c" strokeWidth={t} />
      <rect x={x + t} y={y + t} width={w - 2 * t} height={h - 2 * t} fill="none" stroke="#43210a" strokeWidth={Math.max(0.8, w * 0.015)} />
      <rect x={x} y={y} width={w} height={h} rx={t * 0.4} fill={Art.fill.shade} />
      {w > 26 ? [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => <circle key={a + '-' + b} cx={x + t / 2 + a * (w - t)} cy={y + t / 2 + b * (h - t)} r={t * 0.17} fill="#f3d9b8" />) : null}
    </g>
  ); };

  const truckWeight = Number(params?.truckWeight) || 12;
  const budget = params?.budget == null ? null : Number(params.budget);
  const testLimit = typeof params?.tests === 'number' ? params.tests : null;
  const COLS = 14, ROWS = 5, CELL = 44, BX = 32, BY = 44, W = 680, H = 446;
  const BANK = 2, L = 4, GAP = 6;
  const ground = Array.from({ length: COLS }, (_, c) => (c >= L && c < L + GAP ? 0 : BANK));
  const KINDS = { wood: { w: 4, h: 1, cost: 1 }, steel: { w: 4, h: 1, cost: 2 }, pier: { w: 1, h: 2, cost: 1 } };
  const NAME = { wood: 'Wood beam', steel: 'Steel beam', pier: 'Concrete pier' };
  const svgRef = useRef(null);
  const b = useBuild({ svgRef, board: { x: BX, y: BY, cols: COLS, rows: ROWS, cell: CELL }, parts: KINDS, ground, settle: (ps) => settleBlocks(ps, { ground, cols: COLS }) });
  const t = buildTop(b.pieces, { ground, cols: COLS });
  // How far a beam reaches with nothing under it: the longest gap between two supports, or twice an overhang.
  const reachOf = (p) => {
    const held = [];
    for (let c = p.col; c < p.col + p.w; c++) if (p.row === 0 || t.filled(c, p.row - 1)) held.push(c);
    if (!held.length) return 99;
    let worst = 2 * Math.max(held[0] - p.col, p.col + p.w - 1 - held[held.length - 1]);
    for (let i = 1; i < held.length; i++) worst = Math.max(worst, held[i] - held[i - 1] - 1);
    return worst;
  };
  const limit = (kind) => (kind === 'steel' ? 2 : truckWeight >= 30 ? 0 : truckWeight >= 20 ? 1 : 2);
  const beams = b.standing.filter((p) => p.kind !== 'pier');
  const weak = beams.filter((p) => reachOf(p) > limit(p.kind));
  const cost = b.pieces.reduce((s, p) => s + KINDS[p.kind].cost, 0);
  const road = t.path(0, COLS - 1, 1);
  const holds = road && !weak.length && (budget === null || cost <= budget);

  const [testsUsed, setTestsUsed] = useState(0);
  const testsLeft = testLimit === null ? null : Math.max(0, testLimit - testsUsed);
  useEffect(() => {
    lumina.goal(holds);
    lumina.scene({
      truckTons: truckWeight, ...(budget === null ? {} : { budgetDollars: budget }),
      piersStanding: b.standing.filter((p) => p.kind === 'pier').length,
      beamsStanding: beams.map((p) => `${p.kind} beam, longest stretch with nothing under it: ${reachOf(p)} square${reachOf(p) === 1 ? '' : 's'}`),
      piecesFellIn: b.pieces.filter((p) => p.fell).length,
      gorgeColumnsWithAPier: Array.from({ length: GAP }, (_, i) => L + i).filter((c) => b.standing.some((p) => p.kind === 'pier' && p.col === c)).map((c) => c - L + 1),
      ...(testLimit === null ? {} : { testDrivesLeft: testsLeft }),
    });
  }, [b.pieces, testsUsed]);

  // A test drive: the truck rolls along the road until it reaches a gap, a step, or a beam that gives way.
  const [drive, setDrive] = useState(null);
  const raf = useRef(0);
  const go = () => {
    if (testsLeft !== null && testsLeft <= 0) return;
    if (testLimit !== null) setTestsUsed((n) => n + 1);
    cancelAnimationFrame(raf.current);
    let stop = COLS - 1, broke = null;
    for (let c = 0; c < COLS - 1; c++) {
      const under = weak.find((p) => c + 1 >= p.col && c + 1 < p.col + p.w && p.row + 1 === t.top[c + 1]);
      if (under) { stop = c + 1; broke = under.id; break; }
      if (Math.abs(t.top[c + 1] - t.top[c]) > 1) { stop = c; break; }
    }
    const t0 = performance.now(), ms = 420 * (stop + 1);
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      setDrive({ x: k * stop, broke: k >= 1 ? broke : null, done: k >= 1 });
      if (k < 1) raf.current = requestAnimationFrame(tick); else playSound(broke || stop < COLS - 1 ? 'boing' : 'chime');
    };
    playSound('whoosh');
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => { setDrive(null); }, [b.pieces]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const bottom = BY + ROWS * CELL, yOf = (row) => bottom - row * CELL, D = 6;
  const LOOK = { wood: ['#8a4d1a', '#b06a2c', '#f0b574'], steel: ['#3f4d68', '#7f8fab', '#dbe5f5'], pier: ['#6d7482', '#98a1b2', '#e2e8f0'] };
  const block = (kind, x, y, w, h, cracked) => (
    <g>
      <path d={`M ${x} ${y} l ${D} ${-D} h ${w} v ${h} l ${-D} ${D} Z`} fill={LOOK[kind][1]} opacity="0.75" />
      <rect x={x} y={y} width={w} height={h} rx="3" fill={LOOK[kind][0]} stroke={LOOK[kind][2]} strokeWidth="1.8" /><rect x={x} y={y} width={w} height={h} rx="3" fill={Art.fill.shade} />
      {kind === 'steel' && <g><path d={`M ${x + 2} ${y + 4} H ${x + w - 2} M ${x + 2} ${y + h - 4} H ${x + w - 2}`} stroke={LOOK.steel[2]} strokeOpacity="0.7" strokeWidth="2.4" />{Array.from({ length: Math.round(w / 22) }, (_, i) => <path key={i} d={`M ${x + i * 22 + 2} ${y + h - 5} L ${x + i * 22 + 11} ${y + 5} L ${x + i * 22 + 20} ${y + h - 5}`} fill="none" stroke={LOOK.steel[2]} strokeOpacity="0.55" strokeWidth="2.6" />)}</g>}
      {kind === 'wood' && <path d={`M ${x + 6} ${y + h * 0.35} H ${x + w * 0.7} M ${x + w * 0.3} ${y + h * 0.65} H ${x + w - 6}`} stroke="#4e270b" strokeWidth="2" strokeLinecap="round" />}
      {kind === 'pier' && Array.from({ length: Math.max(1, Math.round(h / 16)) }, (_, i) => <circle key={i} cx={x + w * (0.3 + 0.4 * (i % 2))} cy={y + 8 + i * 16} r="2" fill="#475569" />)}
      {cracked && <path d={`M ${x + w / 2 - 8} ${y} l 10 ${h / 2} l -8 4 l 10 ${h / 2 - 4}`} stroke="#0f172a" strokeWidth="3" fill="none" />}
    </g>
  );
  const truckX = drive ? drive.x : 0, truckC = Math.min(COLS - 1, Math.floor(truckX + 0.5));
  const binKinds = Object.keys(KINDS);
  const binX = (i) => 40 + binKinds.slice(0, i).reduce((s, k) => s + KINDS[k].w * CELL * 0.7 + 54, 0);
  const canDrive = testsLeft === null || testsLeft > 0;

  return (
    <Panel title="Supply Gorge Crossing" caption="Drag beams and piers from the yard onto the gorge. Drag a piece back to the yard to take it off.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...b.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0b1224" />
        <rect x={BX - 12} y={12} width={COLS * CELL + 24} height={bottom - 12 + 14} rx="14" fill="#0b1224" stroke="#33476e" strokeWidth="2" />
        <clipPath id="gorge-sky"><rect x={BX - 12} y={12} width={COLS * CELL + 24} height={bottom - 12 + 14} rx="14" /></clipPath><g clipPath="url(#gorge-sky)">{night(W, bottom + 14, yOf(BANK))}<rect x={BX + L * CELL} y={yOf(BANK)} width={GAP * CELL} height={BANK * CELL + 14} fill="#0a1020" /></g>
        <rect {...b.board()} x={BX} y={BY} width={COLS * CELL} height={ROWS * CELL} fill="transparent" />
        <rect x={BX + L * CELL} y={bottom - 10} width={GAP * CELL} height="10" fill="#3a465e" style={{ pointerEvents: 'none' }} />
        {[0, 1].map((s) => {
          const x0 = s ? BX + (L + GAP) * CELL : BX, w = s ? (COLS - L - GAP) * CELL : L * CELL;
          return <g key={s} style={{ pointerEvents: 'none' }}>
            {earth(x0, yOf(BANK), w, BANK * CELL, { color: '#5e3020', stone: '#8a5a44' })}
          </g>;
        })}
        <Drawn thing="crane-truck" x={BX + (COLS - 1) * CELL + 2} y={yOf(BANK) - 9} fontSize="56" textAnchor="middle" style={{ pointerEvents: 'none' }} />
        {budget !== null && <g style={{ pointerEvents: 'none' }}>
          <rect x={BX + 6} y={22} width={150} height={40} rx="10" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          <text x={BX + 81} y={48} textAnchor="middle" fontSize="18" fill="#e2e8f0">Budget ${budget}</text>
        </g>}
        {Array.from({ length: COLS * ROWS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return <rect key={i} id={`c${c}-${r}`} x={BX + c * CELL} y={yOf(r + 1)} width={CELL} height={CELL} fill="none" style={{ pointerEvents: 'none' }} />; })}
        {b.ghost && <rect x={BX + b.ghost.col * CELL} y={yOf(b.ghost.row + b.ghost.h)} width={b.ghost.w * CELL} height={b.ghost.h * CELL} rx="4" fill="none" stroke="#475569" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {b.pieces.map((p) => {
          if (b.held && b.held.id === p.id) return null;
          const r = b.rect(p), broken = drive && drive.broke === p.id;
          const tilt = p.fell ? `rotate(${(p.side || 1) * 24} ${r.x + r.w / 2} ${r.y + r.h})` : broken ? `rotate(8 ${r.x} ${r.y})` : undefined;
          return <g key={p.id} {...b.piece(p.id)} transform={tilt}>{block(p.kind, r.x, r.y, r.w, r.h, broken)}</g>;
        })}
        <g transform={`translate(${BX + truckX * CELL + CELL / 2}, ${yOf(t.top[truckC]) + (drive && drive.broke ? 18 : 0)})`} style={{ pointerEvents: 'none' }}>
          {crate(-22, -34, 16, 16, 1)}{crate(-7, -30, 12, 12, 2)}{paint('#d98a10', <rect x="-25" y="-19" width="32" height="8" rx="2" />)}{cab(7, -36, 19, 27)}{tyre(-15, -7, 7, 3)}{tyre(14, -7, 7, 4)}
          <rect x="-22" y="-66" width="44" height="22" rx="6" fill="#1e293b" />
          <text x="0" y="-50" textAnchor="middle" fontSize="14" fill="#e2e8f0">{truckWeight} t</text>
        </g>
        {canDrive && <g id="test-btn" onClick={go} style={{ cursor: 'pointer' }}>
          <rect x={W - 200} y={20} width={170} height={46} rx="12" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <text x={W - 115} y={50} textAnchor="middle" fontSize="17" fill="#e2e8f0">{testsLeft === null ? 'Drive the truck' : `Drive (${testsLeft} left)`}</text>
        </g>}
        <rect x={20} y={bottom + 20} width={W - 40} height={H - bottom - 30} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {binKinds.map((k, i) => {
          const s = 0.7, w = KINDS[k].w * CELL * s, h = KINDS[k].h * CELL * s, x = binX(i), y = bottom + 32 + (2 * CELL * s - h) / 2;
          return <g key={k} {...b.bin(k)}>
            <rect x={x - 8} y={bottom + 26} width={w + 16} height={H - bottom - 42} fill="transparent" />
            {b.picked === k && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx="8" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="6 5" />}
            {block(k, x, y, w, h)}
            <text x={x + w / 2} y={H - 18} textAnchor="middle" fontSize="15" fill="#cbd5e1">{NAME[k]} ${KINDS[k].cost}</text>
          </g>;
        })}
        {b.held && <g style={{ pointerEvents: 'none' }} opacity="0.9">{block(b.held.kind, b.held.x - b.held.w / 2, b.held.y - b.held.h / 2, b.held.w, b.held.h)}</g>}
      </svg>
    </Panel>
  );
}
