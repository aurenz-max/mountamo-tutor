function Display({ params, lumina }) {
  // A Raft for Teddy (PK-K, engineering design and sink or float): an open build. A friend waits on the dock and wants
  // to get across the pond to the picnic. The child builds a raft in the water beside the dock. Wood floats and a stone
  // sinks; every square of wood holds up a little, so a heavier friend needs a bigger raft (wider, or two layers), and
  // two friends need room on top for both. The kit's useBuild (board and bin) and settleBlocks (gravity, with the water
  // as a floor for wood) judge what was built, so many rafts are right.
  // params.riders: who crosses, each 'teddy' (weight 2, 1 square wide) or 'elephant' (weight 5, 2 squares wide).
  // params.parts: how many of each piece (leave out for no limit; 0 to leave a kind out).
  const COLS = 14, ROWS = 6, CELL = 44, BX = 32, BY = 66, W = 680, H = 470;
  const DOCK = 3, WATER = 2, L = 3, R = 11; // the pond is columns L..R-1
  const RIDER = { teddy: { weight: 2, w: 1, face: '🧸', size: 46 }, elephant: { weight: 5, w: 2, face: '🐘', size: 72 } };
  const riders = (Array.isArray(params.riders) && params.riders.length ? params.riders : ['teddy']).filter((r) => RIDER[r]).slice(0, 3);
  const load = riders.reduce((s, r) => s + RIDER[r].weight, 0), room = riders.reduce((s, r) => s + RIDER[r].w, 0);
  const pond = (c) => c >= L && c < R;
  const ground = Array.from({ length: COLS }, (_, c) => (pond(c) ? WATER : DOCK));
  const KINDS = { log: { w: 1, h: 1 }, plank: { w: 2, h: 1 }, long: { w: 4, h: 1 }, stone: { w: 1, h: 1 } };
  const counts = params.parts || {};
  const parts = {};
  for (const k of Object.keys(KINDS)) if (counts[k] !== 0) parts[k] = Object.assign({}, KINDS[k], counts[k] == null ? {} : { count: counts[k] });
  // Gravity with the water as a floor, then the stones: a stone that comes to rest on the water sinks to the bottom,
  // and whatever it held up drops onto the water again.
  const settle = (ps) => {
    let out = settleBlocks(ps.map((p) => (p.fell || !p.sunk ? p : Object.assign({}, p, { sunk: false }))), { ground, cols: COLS });
    for (let k = 0; k < 6; k++) {
      const sink = out.filter((p) => !p.fell && p.kind === 'stone' && p.row === WATER && pond(p.col)).map((p) => p.id);
      if (!sink.length) break;
      out = settleBlocks(out.map((p) => (sink.includes(p.id) ? Object.assign({}, p, { fell: true, sunk: true, row: 0 }) : p)), { ground, cols: COLS });
    }
    return out;
  };
  const svgRef = useRef(null);
  const b = useBuild({ svgRef, board: { x: BX, y: BY, cols: COLS, rows: ROWS, cell: CELL }, parts, ground, settle });
  // The raft: the pieces lying on the water in one row from the dock out, and everything standing on them.
  const onWater = b.standing.filter((p) => p.row === WATER && pond(p.col) && pond(p.col + p.w - 1)).sort((a, c) => a.col - c.col);
  const raft = [];
  let reach = L;
  for (const p of onWater) { if (p.col > reach) break; raft.push(p); reach = Math.max(reach, p.col + p.w); }
  for (let k = 0; k < 8; k++) for (const p of b.standing) if (!raft.includes(p) && p.on.some((id) => raft.some((q) => q.id === id))) raft.push(p);
  const wood = raft.filter((p) => p.kind !== 'stone').reduce((s, p) => s + p.w * p.h, 0);
  const stones = raft.filter((p) => p.kind === 'stone').length;
  const floats = wood - 2 * stones; // how much load the raft holds up
  // The deck: the longest run of side-by-side squares at the raft's top.
  const tops = {};
  for (const p of raft) for (let c = p.col; c < p.col + p.w; c++) tops[c] = Math.max(tops[c] || 0, p.row + p.h);
  const high = Math.max(0, ...Object.values(tops));
  let deck = 0, run = 0;
  for (let c = L; c < R; c++) { run = tops[c] === high && high > 0 ? run + 1 : 0; deck = Math.max(deck, run); }
  const carries = raft.length > 0 && floats >= load && deck >= room;
  const where = (p) => `${p.kind} at column ${p.col + 1}${p.w > 1 ? `-${p.col + p.w}` : ''}, ${p.row === WATER && pond(p.col) ? 'on the water' : p.row > WATER ? `${p.row - WATER} up from the water` : 'on the bank'}`;

  useEffect(() => {
    lumina.goal(carries);
    lumina.scene({
      riders: riders.map((r) => (r === 'teddy' ? 'a teddy bear (light)' : 'an elephant (heavy, two squares wide)')),
      raftPieces: raft.map(where), raftWoodSquares: wood, stonesOnRaft: stones, raftTopSquaresSideBySide: deck,
      raftTouchesDock: raft.length > 0, stonesSunk: b.pieces.filter((p) => p.sunk).length,
      otherPieces: b.standing.filter((p) => !raft.includes(p)).map(where),
    });
  }, [b.pieces]);

  // Sail: a test the child may skip. The riders step on and the raft sets off; a raft too small sinks low and stops.
  const [sail, setSail] = useState(null);
  const raf = useRef(0);
  const go = () => {
    cancelAnimationFrame(raf.current);
    const t0 = performance.now(), ms = 2600;
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      setSail({ k, done: k >= 1 });
      if (k < 1) raf.current = requestAnimationFrame(tick);
      else playSound(raft.length && carries ? 'chime' : 'splash');
    };
    playSound('whoosh');
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => { setSail(null); }, [b.pieces]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const bottom = BY + ROWS * CELL, yOf = (row) => bottom - row * CELL, xOf = (col) => BX + col * CELL;
  const raftRight = raft.length ? Math.max(...raft.map((p) => p.col + p.w)) : L;
  const board = sail ? Math.min(1, sail.k / 0.3) : 0, go2 = sail ? Math.max(0, (sail.k - 0.3) / 0.7) : 0;
  const sinks = !!sail && raft.length > 0 && !carries;
  const dx = raft.length && !sinks ? go2 * (R - raftRight) * CELL : sinks ? go2 * CELL * 0.6 : 0;
  const dy = sinks ? Math.min(1, go2 * 2) * CELL * 0.9 : Math.sin((sail ? sail.k : 0) * 18) * 2;
  const COLOR = { log: ['#92400e', '#b45309'], plank: ['#a16207', '#ca8a04'], long: ['#b45309', '#d97706'] };
  const D = 6;
  const block = (kind, x, y, w, h) => kind === 'stone' ? (
    <g>
      <path d={`M ${x + 4} ${y + h} Q ${x - 2} ${y + h * 0.4} ${x + w * 0.35} ${y + 3} Q ${x + w * 0.7} ${y - 3} ${x + w - 3} ${y + h * 0.45} Q ${x + w + 3} ${y + h} ${x + w - 4} ${y + h} Z`} fill="#64748b" stroke="#6ea9ff" strokeWidth="2" />
      <circle cx={x + w * 0.4} cy={y + h * 0.4} r="3" fill="#94a3b8" />
    </g>
  ) : (
    <g>
      <path d={`M ${x} ${y} l ${D} ${-D} h ${w} v ${h} l ${-D} ${D} Z`} fill={COLOR[kind][1]} opacity="0.75" />
      <rect x={x} y={y} width={w} height={h} rx={h / 2.4} fill={COLOR[kind][0]} stroke="#451a03" strokeWidth="2" />
      {Array.from({ length: Math.max(1, Math.round(w / CELL)) }, (_, i) => <ellipse key={i} cx={x + (i + 0.5) * (w / Math.max(1, Math.round(w / CELL)))} cy={y + h / 2} rx="7" ry={h / 3.2} fill="none" stroke="#fde68a" strokeOpacity="0.35" strokeWidth="2" />)}
    </g>
  );
  const binKinds = Object.keys(parts);
  const binX = (i) => 44 + binKinds.slice(0, i).reduce((s, k) => s + parts[k].w * CELL * 0.8 + 40, 0);
  // Where the riders stand: on the dock, then on the raft's top as they board, then riding along.
  const deckX = raft.length ? xOf(raft.filter((p) => p.row + p.h === high).reduce((m, p) => Math.min(m, p.col), COLS)) : xOf(L);
  const riderSpots = (() => {
    let x = 0;
    return riders.map((r) => {
      const w = RIDER[r].w * CELL, home = { x: xOf(0) + 8 + x + w / 2, y: yOf(DOCK) };
      const on = { x: deckX + x + w / 2 + dx, y: yOf(raft.length ? high : WATER) + dy };
      x += w;
      const f = raft.length ? board : 0;
      return { r, x: home.x + (on.x - home.x) * f, y: home.y + (on.y - home.y) * f };
    });
  })();

  return (
    <Panel title="A Raft for Teddy" caption="Drag wood and stones from the bin into the water. Drag a piece back to the bin to take it off. Tap Sail to try it.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...b.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="tr-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
          <linearGradient id="tr-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a86c4" /><stop offset="1" stopColor="#173a8a" /></linearGradient>
          <style>{'@keyframes trWave{from{transform:translateX(0)}to{transform:translateX(-44px)}}.tr-wave{animation:trWave 3s linear infinite}'}</style>
          <clipPath id="tr-pond"><rect x={xOf(L)} y={yOf(WATER) - 10} width={(R - L) * CELL} height={WATER * CELL + 10} /></clipPath>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        <g transform={`translate(${BX - 12} 12)`} style={{ pointerEvents: 'none' }}><Art.Scene w={COLS * CELL + 24} h={bottom - 12 + 18} place="meadow" ground={bottom - 12 + 18 - 34} life={false} decor={false} clouds={2} sun={false} /></g>
        <Art.Sun x={BX + 60} y={48} r={18} />
        <rect {...b.board()} x={BX} y={BY} width={COLS * CELL} height={ROWS * CELL} fill="transparent" />
        {/* the pond: water, then the sunk stones on its floor */}
        <rect x={xOf(L)} y={yOf(WATER)} width={(R - L) * CELL} height={WATER * CELL} fill="url(#tr-water)" style={{ pointerEvents: 'none' }} />
        <g clipPath="url(#tr-pond)" style={{ pointerEvents: 'none' }}>
          <path className="tr-wave" d={`M ${xOf(L) - 44} ${yOf(WATER) + 4} ` + Array.from({ length: R - L + 3 }, () => 'q 11 -7 22 0 t 22 0').join(' ')} stroke="#e0f2fe" strokeWidth="3" fill="none" opacity="0.8" />
          <Drawn x={xOf(L) + 1.2 * CELL} y={yOf(0) - 12} fontSize="34" opacity="0.9">🐟</Drawn>
          <Drawn x={xOf(R) - 1.6 * CELL} y={yOf(1) - 4} fontSize="22" opacity="0.8">🪷</Drawn>
        </g>
        {/* the dock on the left, the picnic on the far bank */}
        <g style={{ pointerEvents: 'none' }}>
          <rect x={xOf(0)} y={yOf(DOCK)} width={L * CELL} height={DOCK * CELL} fill={Art.fill.wood} />
          {Array.from({ length: L * 2 }, (_, i) => <rect key={i} x={xOf(0) + i * 22} y={yOf(DOCK)} width="21" height="14" fill="#a16207" stroke="#ffc46e" />)}
          <rect x={xOf(R)} y={yOf(DOCK)} width={(COLS - R) * CELL} height={DOCK * CELL} fill={Art.fill.soil} />
          <rect x={xOf(R)} y={yOf(DOCK)} width={(COLS - R) * CELL} height="12" rx="3" fill="#2f7d46" />
          <Drawn x={xOf(R) + 22} y={yOf(DOCK) - 6} fontSize="46">🧺</Drawn>
          <Drawn x={xOf(R) + 76} y={yOf(DOCK) - 6} fontSize="34">🍓</Drawn>
        </g>
        {Array.from({ length: COLS * ROWS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return <rect key={i} id={`c${c}-${r}`} x={xOf(c)} y={yOf(r + 1)} width={CELL} height={CELL} fill="none" style={{ pointerEvents: 'none' }} />; })}
        {b.ghost && <rect x={xOf(b.ghost.col)} y={yOf(b.ghost.row + b.ghost.h)} width={b.ghost.w * CELL} height={b.ghost.h * CELL} rx="8" fill="none" stroke="#0f172a" strokeOpacity="0.5" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {b.pieces.map((p) => {
          if (b.held && b.held.id === p.id) return null;
          const r = b.rect(p), onRaft = raft.includes(p);
          const tilt = p.fell && !p.sunk ? `rotate(${(p.side || 1) * 24} ${r.x + r.w / 2} ${r.y + r.h})` : undefined;
          const move = onRaft && sail ? `translate(${dx} ${dy})` : undefined;
          return <g key={p.id} {...b.piece(p.id)} transform={move || tilt} opacity={p.sunk ? 0.75 : 1}>{block(p.kind, r.x, r.y, r.w, r.h)}</g>;
        })}
        {/* the top of the water in front of what floats, so a raft sits in the water, not on it */}
        <rect x={xOf(L)} y={yOf(WATER) - 12} width={(R - L) * CELL} height="12" fill="#38bdf8" opacity="0.55" style={{ pointerEvents: 'none' }} />
        {/* the riders */}
        {riderSpots.map((s, i) => <Drawn key={i} x={s.x} y={s.y - 2} textAnchor="middle" fontSize={RIDER[s.r].size} style={{ pointerEvents: 'none' }} transform={sinks && go2 > 0.4 ? `rotate(-10 ${s.x} ${s.y})` : undefined}>{RIDER[s.r].face}</Drawn>)}
        {sinks && go2 > 0.3 && <Drawn x={deckX + dx + CELL} y={yOf(WATER) - 6} fontSize="26" style={{ pointerEvents: 'none' }}>💦</Drawn>}
        {/* the bin, and the test button at its end */}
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
        <g id="sail" onClick={go} style={{ cursor: 'pointer' }}>
          <rect x={W - 110} y={bottom + 36} width={78} height={78} rx="12" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
          <Drawn x={W - 71} y={bottom + 72} textAnchor="middle" fontSize="36">⛵</Drawn>
          <text x={W - 71} y={bottom + 100} textAnchor="middle" fontSize="15" fill="#e2e8f0">Sail</text>
        </g>
        {b.held && <g style={{ pointerEvents: 'none' }} opacity="0.9">{block(b.held.kind, b.held.x - b.held.w / 2, b.held.y - b.held.h / 2, b.held.w, b.held.h)}</g>}
      </svg>
    </Panel>
  );
}
