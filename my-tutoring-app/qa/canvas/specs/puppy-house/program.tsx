function Display({ params, lumina }) {
  // Puppy's Rain House (PK-K engineering design): an open build. Rain is coming and a puppy sleeps on its cushion. The
  // child builds anything that keeps every puppy dry: a roof over it, held up at both ends, with room for the puppy
  // under it. The kit's useBuild (board and bin), settleBlocks (gravity) and buildTop (is anything over the puppy) judge
  // what was built, so a roof on two posts, a plank on two towers or one big roof over two puppies all pass.
  // A block put down on a puppy's head is shaken off: the puppy needs room. A roof held at one end tips off.
  // params.pups: the puppies, each { col, size: 'small' | 'big' } (small: 1 square wide and high; big: 2 and 2).
  // params.parts: how many of each block the bin holds (leave out for no limit; 0 to leave a kind out).
  const COLS = 14, ROWS = 6, CELL = 44, BX = 32, BY = 74, W = 680, H = 470;
  const SIZE = { small: { w: 1, h: 1 }, big: { w: 2, h: 2 } };
  const pups = (Array.isArray(params.pups) && params.pups.length ? params.pups : [{ col: 6, size: 'small' }]).slice(0, 3)
    .map((p) => Object.assign({ col: Math.max(1, Math.min(COLS - 3, Number(p.col) || 6)) }, SIZE[p.size] || SIZE.small, { size: SIZE[p.size] ? p.size : 'small' }));
  const pupAt = (c) => pups.find((p) => c >= p.col && c < p.col + p.w);
  const ground = Array.from({ length: COLS }, (_, c) => (pupAt(c) ? pupAt(c).h : 0));
  const KINDS = { small: { w: 1, h: 1 }, tall: { w: 1, h: 2, turn: true }, plank: { w: 2, h: 1 }, long: { w: 4, h: 1 }, roof: { w: 3, h: 1, cap: true } };
  const counts = params.parts || {};
  const parts = {};
  for (const k of Object.keys(KINDS)) if (counts[k] !== 0) parts[k] = Object.assign({}, KINDS[k], counts[k] == null ? {} : { count: counts[k] });
  // Gravity, then the puppies: a block that comes to rest on a puppy's head is shaken off and lands beside it, and
  // whatever it held up falls again. Repeat until nothing more moves.
  const settle = (ps) => {
    let out = settleBlocks(ps.map((p) => (p.fell || !p.shaken ? p : Object.assign({}, p, { shaken: false }))), { ground, cols: COLS });
    for (let k = 0; k < 6; k++) {
      const onPup = out.filter((p) => !p.fell && Array.from({ length: p.w }, (_, i) => p.col + i).some((c) => pupAt(c) && p.row === pupAt(c).h));
      if (!onPup.length) break;
      const ids = onPup.map((p) => p.id);
      out = settleBlocks(out.map((p) => {
        if (!ids.includes(p.id)) return p;
        const pup = pupAt(Array.from({ length: p.w }, (_, i) => p.col + i).find((c) => pupAt(c)));
        const side = p.col + p.w / 2 < pup.col + pup.w / 2 ? -1 : 1;
        const col = Math.max(0, Math.min(COLS - p.w, side < 0 ? pup.col - p.w : pup.col + pup.w));
        return Object.assign({}, p, { fell: true, shaken: true, side, col, row: 0 });
      }), { ground, cols: COLS });
    }
    return out;
  };
  const svgRef = useRef(null);
  const b = useBuild({ svgRef, board: { x: BX, y: BY, cols: COLS, rows: ROWS, cell: CELL }, parts, ground, settle });
  const t = buildTop(b.pieces, { ground, cols: COLS });
  // Rain falls straight down: a puppy stays dry when something stands over every square of it.
  const dry = (p) => Array.from({ length: p.w }, (_, i) => p.col + i).every((c) => t.built[c] > 0);
  const allDry = pups.every(dry);
  const where = (p) => `${p.kind} at column ${p.col + 1}${p.w > 1 ? `-${p.col + p.w}` : ''}, ${p.row ? `${p.row} up` : 'on the grass'}`;

  useEffect(() => {
    lumina.goal(allDry);
    lumina.scene({
      puppies: pups.map((p) => `${p.size} puppy at column ${p.col + 1}${p.w > 1 ? `-${p.col + p.w}` : ''}, ${p.h} block${p.h > 1 ? 's' : ''} tall`),
      blocksStanding: b.standing.map(where),
      blocksOverEachPuppy: pups.map((p) => b.standing.filter((q) => q.col < p.col + p.w && p.col < q.col + q.w).length),
      blocksShakenOffAPuppy: b.pieces.filter((p) => p.shaken).length,
      blocksFellOver: b.pieces.filter((p) => p.fell && !p.shaken).length,
    });
  }, [b.pieces]);

  // Make it rain: a test the child may skip. Drops fall to whatever is under them; a puppy that gets wet shakes.
  const [rain, setRain] = useState(0);
  const timer = useRef(0);
  const go = () => {
    clearTimeout(timer.current);
    setRain((r) => r + 1);
    playSound('splash');
    timer.current = setTimeout(() => setRain(0), 3200);
  };
  useEffect(() => { setRain(0); }, [b.pieces]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const bottom = BY + ROWS * CELL, yOf = (row) => bottom - row * CELL;
  const WOOD = { small: ['#9a3412', '#c2410c'], tall: ['#78350f', '#a16207'], plank: ['#a16207', '#ca8a04'], long: ['#b45309', '#d97706'], roof: ['#b91c1c', '#ef4444'] };
  const D = 6;
  const block = (kind, x, y, w, h) => kind === 'roof' ? (
    <g>
      <path d={`M ${x - 4} ${y + h} L ${x + w / 2} ${y - 4} L ${x + w + 4} ${y + h} Z`} fill={WOOD.roof[0]} stroke="#450a0a" strokeWidth="2" strokeLinejoin="round" />
      <path d={`M ${x + 10} ${y + h - 8} L ${x + w / 2} ${y + 8} L ${x + w - 10} ${y + h - 8}`} fill="none" stroke="#fecaca" strokeOpacity="0.35" strokeWidth="3" />
    </g>
  ) : (
    <g>
      <path d={`M ${x} ${y} l ${D} ${-D} h ${w} v ${h} l ${-D} ${D} Z`} fill={WOOD[kind][1]} opacity="0.75" />
      <rect x={x} y={y} width={w} height={h} rx="4" fill={WOOD[kind][0]} stroke="#451a03" strokeWidth="2" />
      <path d={`M ${x + 6} ${y + h / 2} H ${x + w - 6}`} stroke="#fde68a" strokeOpacity="0.25" strokeWidth="3" />
    </g>
  );
  const binKinds = Object.keys(parts);
  const binX = (i) => 44 + binKinds.slice(0, i).reduce((s, k) => s + parts[k].w * CELL * 0.8 + 40, 0);
  // Rain streaks, one every half square, each falling to the first solid thing under it.
  const drops = [];
  for (let k = 0; k < COLS * 2; k++) {
    const c = Math.floor(k / 2), x = BX + (k + 0.5) * CELL / 2;
    drops.push({ x, y: yOf(t.top[c]), pup: !!pupAt(c) && t.built[c] === 0 });
  }

  return (
    <Panel title="Puppy's Rain House" caption="Drag blocks from the bin onto the grass. Drag a block back to the bin to take it off. Tap a tall block to turn it.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...b.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ph-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#141d30" /><stop offset="1" stopColor="#3b4a63" /></linearGradient>
          <style>{'@keyframes phFall{from{stroke-dashoffset:0}to{stroke-dashoffset:-40}}.ph-drop{animation:phFall .35s linear infinite}@keyframes phShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}.ph-wet{animation:phShake .25s linear infinite}'}</style>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x={BX - 12} y={12} width={COLS * CELL + 24} height={bottom - 12 + 18} rx="14" fill="url(#ph-sky)" />
        {/* the clouds */}
        {[70, 210, 360, 520].map((x, i) => <g key={i} style={{ pointerEvents: 'none' }} opacity="0.95">
          <ellipse cx={x} cy={38 + (i % 2) * 6} rx="54" ry="18" fill="#475569" />
          <ellipse cx={x - 26} cy={30 + (i % 2) * 6} rx="26" ry="18" fill="#475569" />
          <ellipse cx={x + 18} cy={24 + (i % 2) * 6} rx="30" ry="20" fill="#526077" />
        </g>)}
        <rect {...b.board()} x={BX} y={BY} width={COLS * CELL} height={ROWS * CELL} fill="transparent" />
        <rect x={BX} y={bottom} width={COLS * CELL} height="14" fill="#4d7c0f" style={{ pointerEvents: 'none' }} />
        <ellipse cx={BX + 1.2 * CELL} cy={bottom + 6} rx="30" ry="5" fill="#93c5fd" opacity="0.7" style={{ pointerEvents: 'none' }} />
        <ellipse cx={BX + 12.4 * CELL} cy={bottom + 6} rx="34" ry="5" fill="#93c5fd" opacity="0.7" style={{ pointerEvents: 'none' }} />
        {/* the puppies on their cushions */}
        {pups.map((p, i) => {
          const wet = rain > 0 && !dry(p), cx = BX + (p.col + p.w / 2) * CELL;
          return <g key={i} style={{ pointerEvents: 'none' }}>
            <rect x={BX + p.col * CELL + 2} y={bottom - 8} width={p.w * CELL - 4} height="12" rx="6" fill="#7c3aed" />
            <g className={wet ? 'ph-wet' : undefined}>
              <Buddy kind="dog" x={cx} y={bottom - 4} size={p.h * CELL / 170} mood={wet ? 'sad' : 'calm'} act={rain ? null : 'sleep'} />
            </g>
          </g>;
        })}
        {/* every board square, unseen, so a play can aim at it */}
        {Array.from({ length: COLS * ROWS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return <rect key={i} id={`c${c}-${r}`} x={BX + c * CELL} y={yOf(r + 1)} width={CELL} height={CELL} fill="none" style={{ pointerEvents: 'none' }} />; })}
        {b.ghost && <rect x={BX + b.ghost.col * CELL} y={yOf(b.ghost.row + b.ghost.h)} width={b.ghost.w * CELL} height={b.ghost.h * CELL} rx="4" fill="none" stroke="#334155" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {b.pieces.map((p) => {
          if (b.held && b.held.id === p.id) return null;
          const r = b.rect(p);
          const tilt = p.fell ? `rotate(${(p.side || 1) * 24} ${r.x + r.w / 2} ${r.y + r.h})` : undefined;
          return <g key={p.id} {...b.piece(p.id)} transform={tilt}>{block(p.kind, r.x, r.y, r.w, r.h)}</g>;
        })}
        {/* the rain, only while the child tests it */}
        {rain > 0 && <g style={{ pointerEvents: 'none' }}>
          {drops.map((d, i) => <line key={i} className="ph-drop" x1={d.x} y1={BY - 18} x2={d.x} y2={d.y - 2} stroke="#bfdbfe" strokeWidth="2.5" strokeDasharray="10 30" strokeLinecap="round" style={{ animationDelay: `${(i % 5) * -0.07}s` }} />)}
          {drops.filter((d) => d.pup).map((d, i) => <text key={i} x={d.x} y={d.y - 2} textAnchor="middle" fontSize="16">💧</text>)}
        </g>}
        <g id="rain" onClick={go} style={{ cursor: 'pointer' }}>
          <rect x={W - 186} y={20} width={150} height={46} rx="12" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
          <text x={W - 111} y={50} textAnchor="middle" fontSize="18" fill="#e2e8f0">Make it rain ☔</text>
        </g>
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
        {b.held && <g style={{ pointerEvents: 'none' }} opacity="0.9">{block(b.held.kind, b.held.x - b.held.w / 2, b.held.y - b.held.h / 2, b.held.w, b.held.h)}</g>}
      </svg>
    </Panel>
  );
}
