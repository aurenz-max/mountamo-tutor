function Display({ params, lumina }) {
  // Shade for the Snowman (PK-K, K-PS3-2: a structure that cuts the sun's warming of a spot): an open build. A snowman
  // stands in the sun; the child builds anything that keeps the sunlight off him. Light comes in straight lines from
  // where the sun is: a high sun needs something over him, a low sun on one side needs something on that side, and a
  // sun that moves across the sky needs both. The kit's useBuild (board and bin), settleBlocks (gravity) and buildTop
  // (what stands where) judge the build: every square of the snowman must have a block between it and every sun.
  // params.suns: where the sun shines from today, each 'left' (low, morning), 'top' (high, noon) or 'right' (low,
  // afternoon). params.at: the snowman's column. params.parts: how many of each block (leave out for no limit).
  const COLS = 14, ROWS = 6, CELL = 44, BX = 32, BY = 74, W = 680, H = 470;
  const DIR = { left: -1, top: 0, right: 1 };
  const suns = (Array.isArray(params.suns) && params.suns.length ? params.suns : ['top']).filter((s) => s in DIR).slice(0, 3);
  const at = Math.max(2, Math.min(COLS - 3, Number(params.at) || 6)), SH = 2;
  const ground = Array.from({ length: COLS }, (_, c) => (c === at ? SH : 0));
  const KINDS = { small: { w: 1, h: 1 }, tall: { w: 1, h: 2, turn: true }, plank: { w: 2, h: 1 }, long: { w: 4, h: 1 }, roof: { w: 3, h: 1, cap: true } };
  const counts = params.parts || {};
  const parts = {};
  for (const k of Object.keys(KINDS)) if (counts[k] !== 0) parts[k] = Object.assign({}, KINDS[k], counts[k] == null ? {} : { count: counts[k] });
  // Gravity, then the snowman: a block that comes to rest on his head knocks off and lands beside him.
  const settle = (ps) => {
    let out = settleBlocks(ps.map((p) => (p.fell || !p.knocked ? p : Object.assign({}, p, { knocked: false }))), { ground, cols: COLS });
    for (let k = 0; k < 6; k++) {
      const hit = out.filter((p) => !p.fell && p.row === SH && p.col <= at && at < p.col + p.w).map((p) => p.id);
      if (!hit.length) break;
      out = settleBlocks(out.map((p) => {
        if (!hit.includes(p.id)) return p;
        const side = p.col + p.w / 2 < at + 0.5 ? -1 : 1;
        return Object.assign({}, p, { fell: true, knocked: true, side, row: 0, col: Math.max(0, Math.min(COLS - p.w, side < 0 ? at - p.w : at + 1)) });
      }), { ground, cols: COLS });
    }
    return out;
  };
  const svgRef = useRef(null);
  const b = useBuild({ svgRef, board: { x: BX, y: BY, cols: COLS, rows: ROWS, cell: CELL }, parts, ground, settle });
  const t = buildTop(b.pieces, { ground, cols: COLS });
  const solid = (c, r) => b.standing.some((p) => c >= p.col && c < p.col + p.w && r >= p.row && r < p.row + p.h);
  // Sunlight comes in a straight line: up from each square of the snowman toward the sun, does it hit a block first?
  const shadedFrom = (sun, r) => {
    for (let k = 1; ; k++) {
      const c = at + DIR[sun] * k, rr = r + k;
      if (c < 0 || c >= COLS || rr >= ROWS) return false;
      if (solid(c, rr)) return true;
    }
  };
  const inShade = suns.every((s) => Array.from({ length: SH }, (_, r) => shadedFrom(s, r)).every(Boolean));
  const where = (p) => `${p.kind} at column ${p.col + 1}${p.w > 1 ? `-${p.col + p.w}` : ''}, ${p.row ? `${p.row} up` : 'on the snow'}`;
  const SUN_WORDS = { left: 'low on the left (morning)', top: 'high overhead (noon)', right: 'low on the right (afternoon)' };

  useEffect(() => {
    lumina.goal(inShade);
    lumina.scene({
      snowman: `at column ${at + 1}, ${SH} blocks tall`,
      sunShinesFrom: suns.map((s) => SUN_WORDS[s]),
      blocksStanding: b.standing.map(where),
      blocksKnockedOffTheSnowman: b.pieces.filter((p) => p.knocked).length,
      blocksFellOver: b.pieces.filter((p) => p.fell && !p.knocked).length,
      tallestBlockLeftOfSnowman: Math.max(0, ...t.built.slice(0, at)), tallestBlockRightOfSnowman: Math.max(0, ...t.built.slice(at + 1)),
    });
  }, [b.pieces]);

  // Sunshine: a test the child may skip. Rays come from each sun; where they reach the snowman he drips.
  const [shine, setShine] = useState(0);
  const timer = useRef(0);
  const go = () => { clearTimeout(timer.current); setShine((s) => s + 1); playSound('whoosh'); timer.current = setTimeout(() => setShine(0), 3200); };
  useEffect(() => { setShine(0); }, [b.pieces]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const bottom = BY + ROWS * CELL, yOf = (row) => bottom - row * CELL, xOf = (col) => BX + col * CELL;
  const SUN_AT = { left: { x: BX + 30, y: 52 }, top: { x: BX + (at + 0.5) * CELL, y: 40 }, right: { x: BX + COLS * CELL - 30, y: 52 } };
  // Ray lines: from beyond the board, straight along the sun's line, to the first block or the snow.
  const rays = [];
  for (const s of suns) {
    const dx = -DIR[s];
    for (let k = -COLS; k < COLS * 2; k++) {
      // a ray through the middle of column k at the top row, going down and across by dx each square
      let c = k, r = ROWS - 1, hitSnowman = false, endC = c, endR = r;
      while (r >= 0) {
        if (c >= 0 && c < COLS && (solid(c, r) || r < (c === at ? SH : 0))) { hitSnowman = c === at && r < SH && !solid(c, r); break; }
        endC = c; endR = r; c += dx; r -= 1;
      }
      const x2 = BX + (c + 0.5 - dx * 0.5) * CELL, y2 = yOf(r + 1);
      const x1 = BX + (k + 0.5 - dx * 0.5) * CELL - dx * 1.6 * CELL, y1 = yOf(ROWS) - 1.6 * CELL;
      if (Math.max(x1, x2) < BX - 10 || Math.min(x1, x2) > BX + COLS * CELL + 10) continue;
      if (r < 0 && (c < 0 || c >= COLS)) continue;
      rays.push({ x1, y1, x2, y2, hot: hitSnowman, sun: s });
      void endC; void endR;
    }
  }
  const melting = shine > 0 && !inShade;
  const WOOD = { small: ['#9a3412', '#c2410c'], tall: ['#78350f', '#a16207'], plank: ['#a16207', '#ca8a04'], long: ['#b45309', '#d97706'], roof: ['#0e7490', '#22d3ee'] };
  const D = 6;
  const block = (kind, x, y, w, h) => kind === 'roof' ? (
    <g>
      <path d={`M ${x - 6} ${y + h} Q ${x + w / 2} ${y - 22} ${x + w + 6} ${y + h} Z`} fill={WOOD.roof[0]} stroke="#083344" strokeWidth="2" />
      {[1, 2, 3].map((i) => <path key={i} d={`M ${x + (w * i) / 4} ${y + h} L ${x + w / 2} ${y - 8}`} stroke="#a5f3fc" strokeOpacity="0.5" strokeWidth="2" />)}
    </g>
  ) : (
    <g>
      <path d={`M ${x} ${y} l ${D} ${-D} h ${w} v ${h} l ${-D} ${D} Z`} fill={WOOD[kind][1]} opacity="0.75" />
      <rect x={x} y={y} width={w} height={h} rx="4" fill={WOOD[kind][0]} stroke="#451a03" strokeWidth="2" />
      <path d={`M ${x + 6} ${y + h / 2} H ${x + w - 6}`} stroke="#fde68a" strokeOpacity="0.25" strokeWidth="3" />
    </g>
  );
  const binKinds = Object.keys(parts);
  const binX = (i) => 44 + binKinds.slice(0, i).reduce((s, k) => s + parts[k].w * CELL * 0.8 + 34, 0);
  const sx = xOf(at) + CELL / 2, squash = melting ? 0.9 : 1;

  return (
    <Panel title="Shade for the Snowman" caption="Drag blocks from the bin onto the snow. Drag a block back to the bin to take it off. Tap a tall block to turn it. Tap Shine to see the sunlight.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...b.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ss-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f4c9e" /><stop offset="0.6" stopColor="#2474c6" /><stop offset="1" stopColor="#69b1e6" /></linearGradient>
          <radialGradient id="ss-sun"><stop offset="0" stopColor="#fef08a" /><stop offset="0.6" stopColor="#facc15" /><stop offset="1" stopColor="#f59e0b" /></radialGradient>
          <clipPath id="ss-clip"><rect x={BX - 12} y={12} width={COLS * CELL + 24} height={bottom - 12 + 18} rx="14" /></clipPath>
          <style>{'@keyframes ssRay{from{stroke-dashoffset:0}to{stroke-dashoffset:-36}}.ss-ray{animation:ssRay .5s linear infinite}@keyframes ssSpin{to{transform:rotate(360deg)}}'}</style>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x={BX - 12} y={12} width={COLS * CELL + 24} height={bottom - 12 + 18} rx="14" fill="url(#ss-sky)" />
        {/* the sun's path across the sky, and the sun where it shines from today */}
        {suns.length > 1 && <path d={`M ${SUN_AT.left.x} ${SUN_AT.left.y + 14} Q ${BX + COLS * CELL / 2} ${-20} ${SUN_AT.right.x} ${SUN_AT.right.y + 14}`} fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="4 8" opacity="0.7" style={{ pointerEvents: 'none' }} />}
        {suns.map((s) => <g key={s} transform={`translate(${SUN_AT[s].x} ${SUN_AT[s].y})`} style={{ pointerEvents: 'none' }}>
          {Array.from({ length: 10 }, (_, i) => <path key={i} d="M 0 -30 V -40" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" transform={`rotate(${i * 36})`} />)}
          <circle r="24" fill="url(#ss-sun)" stroke="#f59e0b" strokeWidth="2" />
        </g>)}
        <rect {...b.board()} x={BX} y={BY} width={COLS * CELL} height={ROWS * CELL} fill="transparent" />
        <path d={`M ${BX - 12} ${bottom} Q ${BX + 120} ${bottom - 10} ${BX + 260} ${bottom} T ${BX + COLS * CELL + 12} ${bottom} V ${bottom + 18} H ${BX - 12} Z`} fill="#cbd8ec" style={{ pointerEvents: 'none' }} />
        {/* the sunlight, only while the child tests it */}
        {shine > 0 && <g clipPath="url(#ss-clip)" style={{ pointerEvents: 'none' }}>
          {rays.map((r, i) => <line key={i} className="ss-ray" x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} stroke={r.hot ? '#f97316' : '#fde047'} strokeOpacity={r.hot ? 0.95 : 0.6} strokeWidth={r.hot ? 4 : 3} strokeDasharray="14 22" strokeLinecap="round" />)}
        </g>}
        {/* the snowman */}
        <g style={{ pointerEvents: 'none' }} transform={`translate(${sx} ${bottom}) scale(${1 / squash} ${squash}) translate(${-sx} ${-bottom})`}>
          <ellipse cx={sx} cy={bottom - 2} rx={CELL * 0.55} ry="5" fill={melting ? '#93c5fd' : '#e2e8f0'} />
          <circle cx={sx} cy={bottom - 22} r="22" fill="#ffffff" stroke="#94a3b8" strokeWidth="2" />
          <circle cx={sx} cy={bottom - 60} r="17" fill="#ffffff" stroke="#94a3b8" strokeWidth="2" />
          <circle cx={sx - 6} cy={bottom - 64} r="2.5" fill="#1e293b" /><circle cx={sx + 6} cy={bottom - 64} r="2.5" fill="#1e293b" />
          <path d={`M ${sx} ${bottom - 59} l 12 3 l -12 3 Z`} fill="#f97316" />
          <path d={`M ${sx - 16} ${bottom - 44} q 16 8 32 0`} stroke="#dc2626" strokeWidth="5" fill="none" strokeLinecap="round" />
          <rect x={sx - 12} y={bottom - 84} width="24" height="8" rx="2" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" />
          <rect x={sx - 8} y={bottom - 96} width="16" height="13" rx="2" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" />
          {melting && <Drawn x={sx + 14} y={bottom - 30} fontSize="22">💧</Drawn>}
          {melting && <Drawn x={sx - 30} y={bottom - 52} fontSize="20">💧</Drawn>}
        </g>
        {/* every board square, unseen, so a play can aim at it */}
        {Array.from({ length: COLS * ROWS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return <rect key={i} id={`c${c}-${r}`} x={xOf(c)} y={yOf(r + 1)} width={CELL} height={CELL} fill="none" style={{ pointerEvents: 'none' }} />; })}
        {b.ghost && <rect x={xOf(b.ghost.col)} y={yOf(b.ghost.row + b.ghost.h)} width={b.ghost.w * CELL} height={b.ghost.h * CELL} rx="4" fill="none" stroke="#475569" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {b.pieces.map((p) => {
          if (b.held && b.held.id === p.id) return null;
          const r = b.rect(p);
          const tilt = p.fell ? `rotate(${(p.side || 1) * 24} ${r.x + r.w / 2} ${r.y + r.h})` : undefined;
          return <g key={p.id} {...b.piece(p.id)} transform={tilt}>{block(p.kind, r.x, r.y, r.w, r.h)}</g>;
        })}
        {/* the bin */}
        <rect x={20} y={bottom + 26} width={W - 40} height={H - bottom - 36} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {binKinds.map((k, i) => {
          const s = 0.8, w = parts[k].w * CELL * s, h = parts[k].h * CELL * s, x = binX(i), y = bottom + 38 + (2 * CELL * s - h) / 2, n = b.left(k);
          return <g key={k} {...b.bin(k)} opacity={n > 0 ? 1 : 0.3}>
            <rect x={x - 8} y={bottom + 30} width={w + 16} height={2 * CELL * s + 18} fill="transparent" />
            {b.picked === k && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx="8" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="6 5" />}
            {block(k, x, y, w, h)}
            {n !== Infinity && <text x={x + w / 2} y={H - 14} textAnchor="middle" fontSize="15" fill="#cbd5e1">{n} left</text>}
          </g>;
        })}
        {/* the test button, at the end of the bin, out of the sky */}
        <g id="sun" onClick={go} style={{ cursor: 'pointer' }}>
          <rect x={W - 96} y={bottom + 36} width={64} height={78} rx="12" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
          <Drawn x={W - 64} y={bottom + 72} textAnchor="middle" fontSize="38">☀️</Drawn>
          <text x={W - 64} y={bottom + 100} textAnchor="middle" fontSize="15" fill="#e2e8f0">Shine</text>
        </g>
        {b.held && <g style={{ pointerEvents: 'none' }} opacity="0.9">{block(b.held.kind, b.held.x - b.held.w / 2, b.held.y - b.held.h / 2, b.held.w, b.held.h)}</g>}
      </svg>
    </Panel>
  );
}
