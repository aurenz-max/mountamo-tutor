function Display({ params, lumina }) {
  // Supply Gorge Crossing (grade 3-5 engineering design, 3-5-ETS1): an open build. The child builds a bridge from
  // wood beams, steel beams and concrete piers to carry a truck of a given weight across a gorge, within a budget.
  // A beam holds the truck when the longest stretch of it with nothing underneath is short enough for its material and
  // the truck's weight (wood: 2 squares under 12 t, 1 under 20 t, none under 30 t; steel: 2 squares under any of
  // them); a beam hanging past its last support counts double. Many bridges pass: steel on two piers, wood on more.
  // The kit's useBuild, settleBlocks (gravity) and buildTop (a road from bank to bank) read the build.
  // params.truckWeight: tons. params.budget: dollars (absent: no limit). params.tests: test drives (absent: no limit).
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
  const LOOK = { wood: ['#a16207', '#ca8a04', '#fde68a'], steel: ['#475569', '#94a3b8', '#e2e8f0'], pier: ['#78716c', '#a8a29e', '#e7e5e4'] };
  const block = (kind, x, y, w, h, cracked) => (
    <g>
      <path d={`M ${x} ${y} l ${D} ${-D} h ${w} v ${h} l ${-D} ${D} Z`} fill={LOOK[kind][1]} opacity="0.75" />
      <rect x={x} y={y} width={w} height={h} rx="3" fill={LOOK[kind][0]} stroke="#1f2937" strokeWidth="2" />
      {kind === 'steel' && Array.from({ length: Math.round(w / 22) }, (_, i) => <path key={i} d={`M ${x + i * 22 + 4} ${y + h - 4} L ${x + i * 22 + 15} ${y + 4}`} stroke={LOOK.steel[2]} strokeOpacity="0.45" strokeWidth="3" />)}
      {kind === 'wood' && <path d={`M ${x + 6} ${y + h / 2} H ${x + w - 6}`} stroke={LOOK.wood[2]} strokeOpacity="0.3" strokeWidth="3" />}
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
        <rect width={W} height={H} fill="#0f172a" />
        <rect x={BX - 12} y={12} width={COLS * CELL + 24} height={bottom - 12 + 14} rx="14" fill="#fde68a" opacity="0.25" />
        <rect {...b.board()} x={BX} y={BY} width={COLS * CELL} height={ROWS * CELL} fill="transparent" />
        <rect x={BX + L * CELL} y={bottom - 10} width={GAP * CELL} height="10" fill="#57534e" style={{ pointerEvents: 'none' }} />
        {[0, 1].map((s) => {
          const x0 = s ? BX + (L + GAP) * CELL : BX, w = s ? (COLS - L - GAP) * CELL : L * CELL;
          return <g key={s} style={{ pointerEvents: 'none' }}>
            <rect x={x0} y={yOf(BANK)} width={w} height={BANK * CELL} fill="#9a3412" />
            <rect x={x0} y={yOf(BANK)} width={w} height="10" fill="#c2410c" />
          </g>;
        })}
        <text x={BX + (COLS - 1) * CELL - 10} y={yOf(BANK) - 10} fontSize="36" style={{ pointerEvents: 'none' }}>🏗️</text>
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
          <text x="-24" y="-6" fontSize="40">🚚</text>
          <rect x="-22" y="-62" width="44" height="22" rx="6" fill="#1e293b" />
          <text x="0" y="-46" textAnchor="middle" fontSize="14" fill="#e2e8f0">{truckWeight} t</text>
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
