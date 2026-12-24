function Display({ params, lumina }) {
  // Wind Tower (grades 1-5 engineering design, K-2-ETS1 / 3-5-ETS1): an open build. The child builds a lookout tower
  // that reaches the flag and still stands when the wind blows. Blocks sit loose, as real blocks do, so the wind can
  // tip the whole tower over its downwind edge, or tip only the part above any joint. One rule judges both the goal and
  // the test: at every joint, the push of the wind on each row above it (stronger higher up) times its height above the
  // joint must be less than the weight above it times how far it sits upwind of the edge it would tip over. Stone
  // weighs three times what wood does. Many towers pass: a wide stepped tower, two posts tied by beams, stone at the
  // bottom. The kit's useBuild and settleBlocks place the pieces; buildTop reads how high the tower reaches.
  // params.height: squares the tower must reach. params.wind: 1-4, how strong the wind is. params.from: 'left',
  // 'right' or 'both' (a storm that turns). params.parts: how many of each piece the yard holds (absent: no limit).
  const COLS = 14, ROWS = 8, CELL = 44, BX = 32, BY = 56, W = 680, H = 560;
  const goalHeight = Math.max(2, Math.min(ROWS - 1, Number(params.height) || 4));
  const level = Math.max(1, Math.min(4, Number(params.wind) || 1));
  const from = params.from === 'right' || params.from === 'both' ? params.from : 'left';
  const PUSH = [0, 0.2, 0.3, 0.4, 0.5][level];
  const KINDS = { block: { w: 1, h: 1 }, beam: { w: 3, h: 1, turn: true }, stone: { w: 1, h: 1 } };
  const WEIGHT = { block: 1, beam: 1, stone: 3 };
  const NAME = { block: 'Wood block', beam: 'Wood beam', stone: 'Stone' };
  const counts = params.parts || {};
  const parts = {};
  for (const k of Object.keys(KINDS)) if (counts[k] !== 0) parts[k] = Object.assign({}, KINDS[k], counts[k] == null ? {} : { count: counts[k] });
  const svgRef = useRef(null);
  const b = useBuild({ svgRef, board: { x: BX, y: BY, cols: COLS, rows: ROWS, cell: CELL }, parts, ground: 0, settle: (ps) => settleBlocks(ps, { ground: 0, cols: COLS }) });
  const t = buildTop(b.pieces, { ground: 0, cols: COLS });
  const up = b.standing;

  // The wind rule. For each joint (the ground, and every row where a piece starts), the pieces at or above it that
  // touch each other top to bottom form one part that can tip as a whole about the downwind edge of what holds it.
  const tipOf = (dir) => {
    let worst = null;
    const levels = [...new Set([0].concat(up.map((p) => p.row)))];
    const touch = (a, q) => a.col < q.col + q.w && q.col < a.col + a.w && (a.row + a.h === q.row || q.row + q.h === a.row);
    const solidBelow = (c, k) => k === 0 || up.some((q) => c >= q.col && c < q.col + q.w && q.row + q.h === k);
    for (const k of levels) {
      const above = up.filter((p) => p.row >= k), group = new Map();
      let n = 0;
      for (const p of above) {
        if (group.has(p.id)) continue;
        const stack = [p]; group.set(p.id, n);
        while (stack.length) { const x = stack.pop(); for (const q of above) if (!group.has(q.id) && touch(x, q)) { group.set(q.id, n); stack.push(q); } }
        n++;
      }
      for (let g = 0; g < n; g++) {
        const part = above.filter((p) => group.get(p.id) === g), base = part.filter((p) => p.row === k);
        const held = [];
        for (const p of base) for (let c = p.col; c < p.col + p.w; c++) if (solidBelow(c, k)) held.push(c);
        if (!held.length) continue;
        const edge = dir > 0 ? Math.max(...held) + 1 : Math.min(...held);
        let hold = 0; const rows = new Set();
        for (const p of part) for (let c = p.col; c < p.col + p.w; c++) for (let r = p.row; r < p.row + p.h; r++) { hold += WEIGHT[p.kind] * dir * (edge - (c + 0.5)); rows.add(r); }
        let push = 0;
        for (const r of rows) push += PUSH * (1 + r / 6) * (r - k + 0.5);
        const ratio = hold <= 0 ? 99 : push / hold;
        if (!worst || ratio > worst.ratio) worst = { ratio, k, edge, dir, ids: part.map((p) => p.id) };
      }
    }
    return worst;
  };
  const dirs = from === 'both' ? [1, -1] : from === 'right' ? [-1] : [1];
  const tips = dirs.map(tipOf).filter((x) => x && x.ratio > 1).sort((a, c) => c.ratio - a.ratio);
  const tall = t.height >= goalHeight;
  const rowWidths = Array.from({ length: t.height }, (_, r) => t.top.filter((h, c) => t.filled(c, r)).length);

  useEffect(() => {
    lumina.goal(tall && tips.length === 0);
    lumina.scene({
      flagHeightSquares: goalHeight, towerHeightSquares: t.height, windStrength: ['', 'light', 'strong', 'very strong', 'storm'][level],
      windBlowsFrom: from === 'both' ? 'the left, then the right' : `the ${from}`,
      piecesStanding: Object.fromEntries(Object.keys(parts).map((k) => [k, up.filter((p) => p.kind === k).length]).filter((e) => e[1])),
      squaresFilledInEachRowFromTheBottom: rowWidths,
      ...(parts.stone ? { rowsWithStoneFromTheBottom: [...new Set(up.filter((p) => p.kind === 'stone').map((p) => p.row + 1))].sort((a, c) => a - c) } : {}),
      piecesFallen: b.pieces.filter((p) => p.fell).length,
      yardLeft: Object.fromEntries(Object.keys(parts).map((k) => [k, parts[k].count == null ? 'plenty' : b.left(k)])),
    });
  }, [b.pieces]);

  // The test: the wind blows from each side in turn. A part that the rule says tips swings over its edge.
  const [blow, setBlow] = useState(null);
  const raf = useRef(0);
  const go = () => {
    cancelAnimationFrame(raf.current);
    const plan = dirs.map((d) => ({ d, fail: (tipOf(d) || { ratio: 0 }).ratio > 1 ? tipOf(d) : null }));
    const t0 = performance.now(), STEP = 1800;
    const tick = (now) => {
      const e = Math.max(0, now - t0), i = Math.min(plan.length - 1, Math.floor(e / STEP)), k = Math.min(1, (e - i * STEP) / STEP);
      const failed = plan.slice(0, i + 1).find((s) => s.fail);
      setBlow({ d: plan[i].d, k, fail: failed ? failed.fail : null, swing: failed ? (failed === plan[i] ? Math.min(1, Math.max(0, (k - 0.35) / 0.4)) : 1) : 0 });
      if (failed && failed === plan[i] && k >= 0.35 && k < 0.4) playSound('boing');
      const done = e >= plan.length * STEP || (failed && e >= (plan.indexOf(failed) + 1) * STEP);
      if (!done) raf.current = requestAnimationFrame(tick);
      else { setBlow((s) => (s ? Object.assign({}, s, { k: 1, done: true }) : s)); if (!failed) playSound('chime'); }
    };
    playSound('whoosh');
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => { setBlow(null); }, [b.pieces]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const bottom = BY + ROWS * CELL, yOf = (row) => bottom - row * CELL, D = 7;
  const LOOK = { block: ['#b45309', '#d97706', '#fde68a'], beam: ['#a16207', '#ca8a04', '#fde68a'], stone: ['#57534e', '#a8a29e', '#e7e5e4'] };
  const block = (kind, x, y, w, h) => (
    <g>
      <path d={`M ${x} ${y} l ${D} ${-D} h ${w} v ${h} l ${-D} ${D} Z`} fill={LOOK[kind][1]} opacity="0.8" />
      <rect x={x} y={y} width={w} height={h} rx="3" fill={LOOK[kind][0]} stroke="#1c1917" strokeWidth="2" />
      <rect x={x} y={y} width={w} height={h} rx="3" fill="url(#wt-shade)" />
      {kind === 'stone'
        ? <path d={`M ${x + 6} ${y + h * 0.4} l ${w * 0.3} ${-4} M ${x + w * 0.5} ${y + h * 0.75} l ${w * 0.35} ${-3}`} stroke={LOOK.stone[2]} strokeOpacity="0.35" strokeWidth="2" />
        : (w >= h
          ? <path d={`M ${x + 6} ${y + h / 2} H ${x + w - 6}`} stroke={LOOK[kind][2]} strokeOpacity="0.3" strokeWidth="3" />
          : <path d={`M ${x + w / 2} ${y + 6} V ${y + h - 6}`} stroke={LOOK[kind][2]} strokeOpacity="0.3" strokeWidth="3" />)}
      {kind === 'beam' && [0.15, 0.85].map((f) => <circle key={f} cx={x + (w >= h ? w * f : w / 2)} cy={y + (w >= h ? h / 2 : h * f)} r="3" fill="#451a03" />)}
    </g>
  );
  const fail = blow && blow.fail, swing = blow ? blow.swing : 0;
  const pivot = fail ? { x: BX + fail.edge * CELL, y: yOf(fail.k) } : null;
  const streakDir = blow ? blow.d : (from === 'right' ? -1 : 1);
  const streaks = level + 2;
  const binKinds = Object.keys(parts);
  const binX = (i) => 44 + binKinds.slice(0, i).reduce((s, k) => s + parts[k].w * CELL * 0.75 + 92, 0);

  return (
    <Panel title="Wind Tower" caption="Drag pieces from the yard onto the hill. Tap a beam to stand it up. Drag a piece back to the yard to take it off.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...b.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="wt-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
          <linearGradient id="wt-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.18" /><stop offset="1" stopColor="#000" stopOpacity="0.22" /></linearGradient>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x={BX - 14} y={12} width={COLS * CELL + 28} height={bottom - 12 + 16} rx="14" fill="url(#wt-sky)" />
        <path d={`M ${BX - 14} ${bottom - 70} q 120 -60 230 -10 t 220 -20 t 194 10 V ${bottom} H ${BX - 14} Z`} fill="#94a3b8" opacity="0.35" style={{ pointerEvents: 'none' }} />
        <rect {...b.board()} x={BX} y={BY} width={COLS * CELL} height={ROWS * CELL} fill="transparent" />
        <rect x={BX - 14} y={bottom} width={COLS * CELL + 28} height="16" rx="4" fill="#2f7d46" style={{ pointerEvents: 'none' }} />
        <ellipse cx={BX + 7 * CELL} cy={bottom + 2} rx={150} ry={6} fill="#000" opacity="0.15" style={{ pointerEvents: 'none' }} />
        {/* the flag: how high the tower must reach */}
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M ${BX} ${yOf(goalHeight)} H ${BX + COLS * CELL}`} stroke="#94a3b8" strokeWidth="3" strokeDasharray="6 5" />
          <Drawn x={BX + COLS * CELL - 34} y={yOf(goalHeight) - 6} fontSize="40">🚩</Drawn>
        </g>
        {/* the wind: streaks on the side it blows from, more of them for a stronger wind */}
        {(from === 'both' ? [1, -1] : [streakDir]).map((d) => (
          <g key={d} style={{ pointerEvents: 'none' }} opacity={blow && blow.d !== d ? 0.35 : 1}>
            <g transform={`translate(${d > 0 ? BX + 2 : BX + COLS * CELL - 2} ${BY + 30}) scale(${d} 1)`} fill="none" stroke="#bae6fd" strokeWidth="4" strokeLinecap="round"><path d="M 2 -20 h 22 q 10 0 10 -8 q 0 -6 -6 -6 q -5 0 -5 5 M 2 -12 h 34 M 2 -4 h 18 q 9 0 9 7" /></g>
            {Array.from({ length: streaks }, (_, i) => {
              const y = BY + 50 + i * ((ROWS * CELL - 80) / streaks), shift = blow && blow.d === d && !blow.done ? ((blow.k * 600 + i * 37) % 120) : 0;
              const x0 = d > 0 ? BX + 4 + shift : BX + COLS * CELL - 4 - shift;
              return <path key={i} d={`M ${x0} ${y} h ${d * 46} m ${-d * 14} -6 l ${d * 14} 6 l ${-d * 14} 6`} stroke="#f8fafc" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.85" />;
            })}
          </g>
        ))}
        {Array.from({ length: COLS * ROWS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return <rect key={i} id={`c${c}-${r}`} x={BX + c * CELL} y={yOf(r + 1)} width={CELL} height={CELL} fill="none" style={{ pointerEvents: 'none' }} />; })}
        {b.ghost && <rect x={BX + b.ghost.col * CELL} y={yOf(b.ghost.row + b.ghost.h)} width={b.ghost.w * CELL} height={b.ghost.h * CELL} rx="4" fill="none" stroke="#94a3b8" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {b.pieces.map((p) => {
          if (b.held && b.held.id === p.id) return null;
          const r = b.rect(p);
          const tilt = p.fell ? `rotate(${(p.side || 1) * 24} ${r.x + r.w / 2} ${r.y + r.h})`
            : fail && fail.ids.includes(p.id) && swing > 0 ? `rotate(${fail.dir * 80 * swing} ${pivot.x} ${pivot.y})` : undefined;
          return <g key={p.id} {...b.piece(p.id)} transform={tilt}>{block(p.kind, r.x, r.y, r.w, r.h)}</g>;
        })}
        <g id="blow" onClick={go} style={{ cursor: 'pointer' }}>
          <rect x={W / 2 - 80} y={20} width={160} height={46} rx="12" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <text x={W / 2} y={50} textAnchor="middle" fontSize="18" fill="#e2e8f0">Blow the wind</text>
        </g>
        {/* the yard */}
        <rect x={20} y={bottom + 26} width={W - 40} height={H - bottom - 36} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {binKinds.map((k, i) => {
          const s = 0.75, w = parts[k].w * CELL * s, h = parts[k].h * CELL * s, x = binX(i), y = bottom + 44, n = b.left(k);
          return <g key={k} {...b.bin(k)} opacity={n > 0 ? 1 : 0.3}>
            <rect x={x - 10} y={bottom + 30} width={w + 20} height={H - bottom - 44} fill="transparent" />
            {b.picked === k && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx="8" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="6 5" />}
            {block(k, x, y, w, h)}
            <text x={x + w / 2} y={H - 38} textAnchor="middle" fontSize="15" fill="#cbd5e1">{NAME[k]}</text>
            <text x={x + w / 2} y={H - 18} textAnchor="middle" fontSize="14" fill="#94a3b8">{n === Infinity ? (k === 'stone' ? 'heavy' : 'light') : `${n} left${k === 'stone' ? ', heavy' : ''}`}</text>
          </g>;
        })}
        {b.held && <g style={{ pointerEvents: 'none' }} opacity="0.9">{block(b.held.kind, b.held.x - b.held.w / 2, b.held.y - b.held.h / 2, b.held.w, b.held.h)}</g>}
      </svg>
    </Panel>
  );
}
