function Display({ params, lumina }) {
  // Marble Run (PK-K, engineering design and forces): an open build. A marble waits on a shelf; the child builds a run
  // that takes it into the cup. A marble rolls along and drops down, but never rolls up, so the run may stay level or go
  // down step by step, never up, and it must still be higher than the cup's rim when it gets there. The kit's useBuild
  // (board and bin), settleBlocks (gravity) and buildTop (the height of each column) judge what was built, so a long
  // level road, stairs going down, or a high road on posts all pass.
  // params.shelf: how high the shelf is. params.cup: { col, stool } the cup's column and how high it stands.
  // params.box: { col, w, h } a toy box in the way (optional). params.parts: how many of each block (leave out for no limit).
  const COLS = 14, ROWS = 7, CELL = 42, BX = 46, BY = 30, W = 680, H = 478;
  const shelf = Math.max(2, Math.min(ROWS - 1, Number(params.shelf) || 3));
  const cp = params.cup || {};
  const cup = { col: Math.max(5, Math.min(COLS - 2, Number(cp.col) || 11)), stool: Math.max(0, Math.min(shelf - 2, Number(cp.stool) || 0)) };
  const bp = params.box || null;
  const box = bp ? { col: Math.max(3, Math.min(cup.col - 2, Number(bp.col) || 6)), w: Math.max(1, Math.min(3, Number(bp.w) || 2)), h: Math.max(1, Math.min(shelf - 1, Number(bp.h) || 2)) } : null;
  const inBox = (c) => !!box && c >= box.col && c < box.col + box.w;
  const RIM = cup.stool + 1; // the cup stands on its stool; the marble must come in above the rim
  const ground = Array.from({ length: COLS }, (_, c) => (c < 2 ? shelf : c === cup.col ? RIM : c > cup.col ? 0 : inBox(c) ? box.h : 0));
  const KINDS = { small: { w: 1, h: 1 }, tall: { w: 1, h: 2, turn: true }, plank: { w: 2, h: 1 }, long: { w: 4, h: 1 } };
  const counts = params.parts || {};
  const parts = {};
  for (const k of Object.keys(KINDS)) if (counts[k] !== 0) parts[k] = Object.assign({}, KINDS[k], counts[k] == null ? {} : { count: counts[k] });
  const svgRef = useRef(null);
  const b = useBuild({ svgRef, board: { x: BX, y: BY, cols: COLS, rows: ROWS, cell: CELL }, parts, ground, settle: (ps) => settleBlocks(ps, { ground, cols: COLS }) });
  const t = buildTop(b.pieces, { ground, cols: COLS });
  // Roll the marble: from the shelf to the right, dropping down any step and stopping where the next column is higher.
  const roll = () => {
    let h = shelf, c = 1;
    while (c + 1 < cup.col && t.top[c + 1] <= h) { c += 1; h = t.top[c]; }
    return { stop: c, height: h, inCup: c + 1 === cup.col && h >= RIM };
  };
  const r = roll();
  const heights = Array.from({ length: cup.col - 2 }, (_, i) => t.top[i + 2]);
  const where = (p) => `${p.kind} at column ${p.col + 1}${p.w > 1 ? `-${p.col + p.w}` : ''}, ${p.row ? `${p.row} up` : 'on the floor'}`;

  useEffect(() => {
    lumina.goal(r.inCup);
    lumina.scene({
      shelfHeight: shelf, cupRimHeight: RIM, ...(box ? { toyBoxInTheWay: `${box.h} high at column ${box.col + 1}${box.w > 1 ? `-${box.col + box.w}` : ''}` } : {}),
      blocksStanding: b.standing.map(where), blocksFellOver: b.pieces.filter((p) => p.fell).length,
      heightsFromShelfToCup: heights,
    });
  }, [b.pieces]);

  // Let go: a test the child may skip. The marble rolls along the tops, drops down steps, and stops at a step up.
  const [run, setRun] = useState(null);
  const raf = useRef(0);
  const go = () => {
    cancelAnimationFrame(raf.current);
    const end = r.inCup ? cup.col : r.stop, t0 = performance.now(), ms = 300 * Math.max(1, end - 1);
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      setRun({ x: 1 + (end - 1) * k, done: k >= 1 });
      if (k < 1) raf.current = requestAnimationFrame(tick); else playSound(r.inCup ? 'chime' : 'boing');
    };
    playSound('whoosh');
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => { setRun(null); }, [b.pieces]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const bottom = BY + ROWS * CELL, yOf = (row) => bottom - row * CELL, xOf = (col) => BX + col * CELL;
  const COLOR = { small: ['#be123c', '#f43f5e'], tall: ['#1d4ed8', '#3b82f6'], plank: ['#15803d', '#22c55e'], long: ['#a16207', '#eab308'] };
  const D = 5;
  const block = (kind, x, y, w, h) => (
    <g>
      <path d={`M ${x} ${y} l ${D} ${-D} h ${w} v ${h} l ${-D} ${D} Z`} fill={COLOR[kind][1]} opacity="0.7" />
      <rect x={x} y={y} width={w} height={h} rx="5" fill={COLOR[kind][0]} stroke="#0f172a" strokeWidth="2" />
      <rect x={x + 4} y={y + 4} width={w - 8} height="5" rx="2.5" fill="#ffffff" opacity="0.25" />
    </g>
  );
  const binKinds = Object.keys(parts);
  const binX = (i) => 44 + binKinds.slice(0, i).reduce((s, k) => s + parts[k].w * CELL * 0.8 + 40, 0);
  // Where the marble is drawn: on the shelf at rest; while rolling, on the top under it (falling into the cup at the end).
  const mx = run ? run.x : 1, mc = Math.min(COLS - 1, Math.round(mx));
  const mTop = run && run.done && r.inCup ? cup.stool + 0.35 : mc <= 1 ? shelf : t.top[mc];
  const mxPx = xOf(mx) + CELL / 2, myPx = yOf(mTop) - 13;

  return (
    <Panel title="Marble Run" caption="Drag blocks from the bin onto the floor. Drag a block back to the bin to take it off. Tap a tall block to turn it. Tap Let go to roll the marble.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...b.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="mr-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1c2b4a" /><stop offset="1" stopColor="#2a3a63" /></linearGradient>
          <radialGradient id="mr-ball" cx="0.35" cy="0.35"><stop offset="0" stopColor="#e0f2fe" /><stop offset="0.35" stopColor="#38bdf8" /><stop offset="1" stopColor="#1e3a8a" /></radialGradient>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x={BX - 14} y={12} width={COLS * CELL + 28} height={bottom - 12 + 16} rx="14" fill="url(#mr-wall)" />
        {/* a playroom: a window and wallpaper dots */}
        <g style={{ pointerEvents: 'none' }} opacity="0.5">
          {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={BX + 20 + (i % 10) * 60 + (Math.floor(i / 10) % 2) * 30} cy={36 + Math.floor(i / 10) * 70} r="4" fill="#60a5fa" opacity="0.5" />)}
        </g>
        <rect {...b.board()} x={BX} y={BY} width={COLS * CELL} height={ROWS * CELL} fill="transparent" />
        <rect x={BX - 14} y={bottom} width={COLS * CELL + 28} height="16" fill="#92400e" style={{ pointerEvents: 'none' }} />
        {/* the shelf, the toy box and the cup on its stool */}
        <g style={{ pointerEvents: 'none' }}>
          <rect x={xOf(0)} y={yOf(shelf)} width={2 * CELL} height={shelf * CELL} fill="#7c2d12" />
          <rect x={xOf(0) - 6} y={yOf(shelf)} width={2 * CELL + 6} height="10" rx="3" fill="#c2410c" />
          {box && <g>
            <rect x={xOf(box.col) + 2} y={yOf(box.h)} width={box.w * CELL - 4} height={box.h * CELL} rx="6" fill="#7c3aed" stroke="#a36eff" strokeWidth="2" />
            <Drawn x={xOf(box.col) + box.w * CELL / 2} y={yOf(box.h) + 30} textAnchor="middle" fontSize="42">🧸</Drawn>
          </g>}
          {cup.stool > 0 && <g>
            <rect x={xOf(cup.col) + 4} y={yOf(cup.stool)} width={CELL - 8} height="8" fill="#b45309" />
            <rect x={xOf(cup.col) + 8} y={yOf(cup.stool) + 8} width="5" height={cup.stool * CELL - 8} fill="#b45309" />
            <rect x={xOf(cup.col) + CELL - 13} y={yOf(cup.stool) + 8} width="5" height={cup.stool * CELL - 8} fill="#b45309" />
          </g>}
          <path d={`M ${xOf(cup.col) + 2} ${yOf(RIM)} L ${xOf(cup.col) + 8} ${yOf(cup.stool)} H ${xOf(cup.col) + CELL - 8} L ${xOf(cup.col) + CELL - 2} ${yOf(RIM)} Z`} fill="#f472b6" stroke="#ff6eba" strokeWidth="2" />
          <ellipse cx={xOf(cup.col) + CELL / 2} cy={yOf(RIM)} rx={CELL / 2 - 2} ry="5" fill="#831843" />
        </g>
        {Array.from({ length: COLS * ROWS }, (_, i) => { const c = i % COLS, rr = Math.floor(i / COLS); return <rect key={i} id={`c${c}-${rr}`} x={xOf(c)} y={yOf(rr + 1)} width={CELL} height={CELL} fill="none" style={{ pointerEvents: 'none' }} />; })}
        {b.ghost && <rect x={xOf(b.ghost.col)} y={yOf(b.ghost.row + b.ghost.h)} width={b.ghost.w * CELL} height={b.ghost.h * CELL} rx="5" fill="none" stroke="#475569" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {b.pieces.map((p) => {
          if (b.held && b.held.id === p.id) return null;
          const rc = b.rect(p);
          const tilt = p.fell ? `rotate(${(p.side || 1) * 24} ${rc.x + rc.w / 2} ${rc.y + rc.h})` : undefined;
          return <g key={p.id} {...b.piece(p.id)} transform={tilt}>{block(p.kind, rc.x, rc.y, rc.w, rc.h)}</g>;
        })}
        {/* the marble */}
        <circle cx={mxPx} cy={myPx} r="12" fill="url(#mr-ball)" stroke="#0c4a6e" strokeWidth="1.5" style={{ pointerEvents: 'none' }} />
        {/* the bin, and the test button at its end */}
        <rect x={20} y={bottom + 26} width={W - 40} height={H - bottom - 34} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {binKinds.map((k, i) => {
          const s = 0.8, w = parts[k].w * CELL * s, h = parts[k].h * CELL * s, x = binX(i), y = bottom + 36 + (2 * CELL * s - h) / 2, n = b.left(k);
          return <g key={k} {...b.bin(k)} opacity={n > 0 ? 1 : 0.3}>
            <rect x={x - 8} y={bottom + 30} width={w + 16} height={2 * CELL * s + 14} fill="transparent" />
            {b.picked === k && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx="8" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="6 5" />}
            {block(k, x, y, w, h)}
            {n !== Infinity && <text x={x + w / 2} y={H - 12} textAnchor="middle" fontSize="15" fill="#cbd5e1">{n} left</text>}
          </g>;
        })}
        <g id="go" onClick={go} style={{ cursor: 'pointer' }}>
          <rect x={W - 116} y={bottom + 34} width={84} height={78} rx="12" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
          <circle cx={W - 74} cy={bottom + 62} r="12" fill="url(#mr-ball)" />
          <text x={W - 74} y={bottom + 100} textAnchor="middle" fontSize="15" fill="#e2e8f0">Let go</text>
        </g>
        {b.held && <g style={{ pointerEvents: 'none' }} opacity="0.9">{block(b.held.kind, b.held.x - b.held.w / 2, b.held.y - b.held.h / 2, b.held.w, b.held.h)}</g>}
      </svg>
    </Panel>
  );
}
