function Display({ params, lumina }) {
  // Pen for the Chicks (PK-K, geometry: a closed shape has an inside): an open build, seen from above. Chicks peck in
  // the yard and a fox is coming. The child puts fence pieces anywhere to make a pen all the way round the chicks, with
  // no gap: the fox can walk through any gap, but not over a fence or through the pond. The kit's useBuild (board and
  // bin, with no gravity: the yard is flat) places the pieces; the goal asks whether any open square path leads from a
  // chick to the edge of the yard, so a small pen, a big pen, or a pen that uses the pond as one side all pass.
  // params.chicks: the chicks' squares, [[col, row], ...] (row 0 at the bottom). params.pond: { col, row, w, h } water
  // the fox cannot cross (optional). params.parts: how many of each fence piece (leave out for no limit).
  const COLS = 13, ROWS = 7, CELL = 44, BX = 54, BY = 22, W = 680, H = 470;
  const chicks = (Array.isArray(params.chicks) && params.chicks.length ? params.chicks : [[6, 3]]).slice(0, 4)
    .map(([c, r]) => [Math.max(1, Math.min(COLS - 2, Number(c))), Math.max(1, Math.min(ROWS - 2, Number(r)))]);
  const pp = params.pond || null;
  const pond = pp ? { col: Number(pp.col) || 0, row: Number(pp.row) || 0, w: Number(pp.w) || 2, h: Number(pp.h) || 2 } : null;
  const inPond = (c, r) => !!pond && c >= pond.col && c < pond.col + pond.w && r >= pond.row && r < pond.row + pond.h;
  const isChick = (c, r) => chicks.some(([x, y]) => x === c && y === r);
  const KINDS = { post: { w: 1, h: 1 }, across: { w: 3, h: 1 }, up: { w: 1, h: 3 } };
  const counts = params.parts || {};
  const parts = {};
  for (const k of Object.keys(KINDS)) if (counts[k] !== 0) parts[k] = Object.assign({}, KINDS[k], counts[k] == null ? {} : { count: counts[k] });
  // A fence cannot stand on a chick or in the pond: such a piece goes back to the bin.
  const covers = (p, test) => { for (let c = p.col; c < p.col + p.w; c++) for (let r = p.row; r < p.row + p.h; r++) if (test(c, r)) return true; return false; };
  // (The yard is flat, so no settle: a settle would also show the ghost dropping to the bottom row.)
  const svgRef = useRef(null);
  const b = useBuild({ svgRef, board: { x: BX, y: BY, cols: COLS, rows: ROWS, cell: CELL }, parts });
  useEffect(() => { const bad = b.pieces.find((p) => covers(p, isChick) || covers(p, inPond)); if (bad) { b.remove(bad.id); playSound('boing'); } }, [b.pieces]);
  const fence = (c, r) => b.pieces.some((p) => c >= p.col && c < p.col + p.w && r >= p.row && r < p.row + p.h);
  // The fox's way in: open squares joined side to side, from any chick out to the edge of the yard.
  const reach = (() => {
    const seen = new Set(), prev = {}, queue = [];
    for (const [c, r] of chicks) { seen.add(c + ',' + r); queue.push([c, r]); }
    while (queue.length) {
      const [c, r] = queue.shift();
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr, key = nc + ',' + nr;
        if (seen.has(key)) continue;
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) { const way = [[c, r]]; let k = c + ',' + r; while (prev[k]) { way.push(prev[k]); k = prev[k].join(','); } return { out: true, way, inside: seen.size }; }
        if (fence(nc, nr) || inPond(nc, nr)) continue;
        seen.add(key); prev[key] = [c, r]; queue.push([nc, nr]);
      }
    }
    return { out: false, way: null, inside: seen.size };
  })();
  const where = (p) => `${p.kind === 'post' ? 'post' : p.kind === 'across' ? 'fence going across' : 'fence going up and down'} at column ${p.col + 1}, row ${p.row + 1}`;

  useEffect(() => {
    lumina.goal(!reach.out);
    lumina.scene({
      chicks: chicks.length, ...(pond ? { pond: 'a pond the fox cannot cross' } : {}),
      fencePieces: b.pieces.map(where), fencePiecesUsed: b.pieces.length,
      ...(reach.out ? {} : { squaresInsideThePen: reach.inside }),
    });
  }, [b.pieces]);

  // Here comes the fox: a test the child may skip. The fox runs in along the gap if there is one, or prowls outside.
  const [fox, setFox] = useState(null);
  const raf = useRef(0);
  const go = () => {
    cancelAnimationFrame(raf.current);
    const t0 = performance.now(), ms = 2400;
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      setFox({ k, done: k >= 1 });
      if (k < 1) raf.current = requestAnimationFrame(tick); else playSound(reach.out ? 'boing' : 'snore');
    };
    playSound('whoosh');
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => { setFox(null); }, [b.pieces]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const bottom = BY + ROWS * CELL, xOf = (c) => BX + c * CELL, yOf = (r) => bottom - (r + 1) * CELL; // top of row r
  const mid = (c, r) => ({ x: xOf(c) + CELL / 2, y: yOf(r) + CELL / 2 });
  // The fox: from outside the yard, along the way in (walked from the edge to the chick), or round the outside.
  const foxAt = (() => {
    const home = { x: BX - 26, y: BY + 30 };
    if (!fox) return home;
    if (reach.out) {
      const way = reach.way.map(([c, r]) => mid(c, r));
      const pts = [home].concat(way);
      if (pts.length < 2) return home;
      const f = fox.k * (pts.length - 1), i = Math.max(0, Math.min(pts.length - 2, Math.floor(f))), u = f - i;
      return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * u, y: pts[i].y + (pts[i + 1].y - pts[i].y) * u };
    }
    const a = fox.k * Math.PI * 1.2;
    return { x: BX + COLS * CELL / 2 - Math.cos(a) * (COLS * CELL / 2 + 22), y: BY + ROWS * CELL / 2 - Math.sin(a) * (ROWS * CELL / 2 + 10) };
  })();
  const rail = (x, y, w, h) => {
    const across = w >= h;
    return <g>
      {across
        ? <g><rect x={x + 3} y={y + h / 2 - 9} width={w - 6} height="6" rx="3" fill="#a16207" stroke="#ffc46e" strokeWidth="1.5" /><rect x={x + 3} y={y + h / 2 + 3} width={w - 6} height="6" rx="3" fill="#a16207" stroke="#ffc46e" strokeWidth="1.5" /></g>
        : <g><rect x={x + w / 2 - 9} y={y + 3} width="6" height={h - 6} rx="3" fill="#a16207" stroke="#ffc46e" strokeWidth="1.5" /><rect x={x + w / 2 + 3} y={y + 3} width="6" height={h - 6} rx="3" fill="#a16207" stroke="#ffc46e" strokeWidth="1.5" /></g>}
      {Array.from({ length: Math.round(Math.max(w, h) / CELL) }, (_, i) => {
        const cx = across ? x + (i + 0.5) * (w / Math.round(w / CELL)) : x + w / 2, cy = across ? y + h / 2 : y + (i + 0.5) * (h / Math.round(h / CELL));
        return <circle key={i} cx={cx} cy={cy} r="9" fill="#78350f" stroke="#ffa26e" strokeWidth="2" />;
      })}
    </g>;
  };
  const binKinds = Object.keys(parts);
  const binX = (i) => 44 + binKinds.slice(0, i).reduce((s, k) => s + parts[k].w * CELL * 0.8 + 44, 0);

  return (
    <Panel title="Pen for the Chicks" caption="Drag fence pieces from the bin into the yard. Drag a piece back to the bin to take it off. Tap Fox! to see if the fox can get in.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...b.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <pattern id="cp-grass" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#1f5a40" /><path d="M 4 16 l 2 -6 l 2 6 M 14 8 l 2 -6 l 2 6" stroke="#2f8a5c" strokeWidth="2" fill="none" /></pattern>
        </defs>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" />
        <rect x={BX - 12} y={BY - 12} width={COLS * CELL + 24} height={ROWS * CELL + 24} rx="14" fill="#1c4a32" stroke="#4ade80" strokeOpacity="0.7" strokeWidth="3" />
        <rect {...b.board()} x={BX} y={BY} width={COLS * CELL} height={ROWS * CELL} fill="url(#cp-grass)" />
        {/* faint squares so a child can see where a piece will go */}
        <g style={{ pointerEvents: 'none' }} opacity="0.18">
          {Array.from({ length: COLS + 1 }, (_, i) => <path key={'v' + i} d={`M ${xOf(i)} ${BY} V ${bottom}`} stroke="#14532d" />)}
          {Array.from({ length: ROWS + 1 }, (_, i) => <path key={'h' + i} d={`M ${BX} ${BY + i * CELL} H ${BX + COLS * CELL}`} stroke="#14532d" />)}
        </g>
        {pond && <g style={{ pointerEvents: 'none' }}>
          <rect x={xOf(pond.col) + 2} y={yOf(pond.row + pond.h - 1) + 2} width={pond.w * CELL - 4} height={pond.h * CELL - 4} rx="22" fill={Art.fill.water} stroke="#6ed2ff" strokeWidth="3" />
          <Drawn lift x={xOf(pond.col) + pond.w * CELL / 2} y={yOf(pond.row + pond.h - 1) + pond.h * CELL / 2 + 8} textAnchor="middle" fontSize="54">🦆</Drawn>
        </g>}
        {chicks.map(([c, r], i) => { const m = mid(c, r); return <Drawn lift key={i} x={m.x} y={m.y + 11} textAnchor="middle" fontSize="42" style={{ pointerEvents: 'none' }}>🐥</Drawn>; })}
        {Array.from({ length: COLS * ROWS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return <rect key={i} id={`c${c}-${r}`} x={xOf(c)} y={yOf(r)} width={CELL} height={CELL} fill="none" style={{ pointerEvents: 'none' }} />; })}
        {b.ghost && <rect x={xOf(b.ghost.col)} y={yOf(b.ghost.row + b.ghost.h - 1)} width={b.ghost.w * CELL} height={b.ghost.h * CELL} rx="6" fill="none" stroke="#14532d" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {b.pieces.map((p) => {
          if (b.held && b.held.id === p.id) return null;
          const r = b.rect(p);
          return <g key={p.id} {...b.piece(p.id)}><rect x={r.x} y={r.y} width={r.w} height={r.h} fill="transparent" />{rail(r.x, r.y, r.w, r.h)}</g>;
        })}
        <Drawn lift x={Math.max(foxAt.x, 32)} y={foxAt.y + 12} textAnchor="middle" fontSize="46" style={{ pointerEvents: 'none' }}>🦊</Drawn>
        {/* the bin */}
        <rect x={20} y={bottom + 22} width={W - 40} height={H - bottom - 30} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {binKinds.map((k, i) => {
          const s = k === 'up' ? 0.6 : 0.8, w = parts[k].w * CELL * s, h = parts[k].h * CELL * s, x = binX(i), y = bottom + 22 + (H - bottom - 30 - h) / 2, n = b.left(k);
          return <g key={k} {...b.bin(k)} opacity={n > 0 ? 1 : 0.3}>
            <rect x={x - 8} y={bottom + 26} width={w + 16} height={H - bottom - 38} fill="transparent" />
            {b.picked === k && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx="8" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="6 5" />}
            {rail(x, y, w, h)}
            {n !== Infinity && <text x={x + w + 24} y={y + h / 2 + 5} textAnchor="middle" fontSize="15" fill="#cbd5e1">{n} left</text>}
          </g>;
        })}
        <g id="fox" onClick={go} style={{ cursor: 'pointer' }}>
          <rect x={W - 110} y={bottom + 30} width={78} height={78} rx="12" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
          <Drawn lift x={W - 71} y={bottom + 66} textAnchor="middle" fontSize="46">🦊</Drawn>
          <text x={W - 71} y={bottom + 94} textAnchor="middle" fontSize="15" fill="#e2e8f0">Fox!</text>
        </g>
        {b.held && <g style={{ pointerEvents: 'none' }} opacity="0.9">{rail(b.held.x - b.held.w / 2, b.held.y - b.held.h / 2, b.held.w, b.held.h)}</g>}
      </svg>
    </Panel>
  );
}
