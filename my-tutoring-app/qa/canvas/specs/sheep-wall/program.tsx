function Display({ params, lumina }) {
  // Sheep Wall (PK-K, engineering design): an open build. Hungry animals want the flowers; the child builds anything
  // that keeps them out. An animal walks along the tops and climbs a step no taller than its jump, so a wall must be
  // taller than the jump all the way up (a pile shaped like stairs lets it climb over). The kit's useBuild (board and
  // bin), settleBlocks (gravity) and buildTop (path: can the animal get from its field to the flowers) judge the build.
  // params.animals: who is in the field, each { kind: 'sheep' | 'goat', side: 'left' | 'right' }. A sheep jumps one
  // block, a goat two. params.flowers: the column the flower bed starts at (2 columns wide).
  const COLS = 14, ROWS = 6, CELL = 44, BX = 32, BY = 40, W = 680, H = 430;
  const JUMP = { sheep: 1, goat: 2 }, FACE = { sheep: '🐑', goat: '🐐' };
  const animals = (Array.isArray(params.animals) && params.animals.length ? params.animals : [{ kind: 'sheep', side: 'left' }]).slice(0, 2);
  const bed = Math.max(3, Math.min(COLS - 5, Number(params.flowers) || 11));
  const home = (a) => (a.side === 'right' ? COLS - 1 : 0);
  const KINDS = { small: { w: 1, h: 1 }, plank: { w: 2, h: 1 }, tall: { w: 1, h: 2, turn: true } };
  const svgRef = useRef(null);
  const b = useBuild({ svgRef, board: { x: BX, y: BY, cols: COLS, rows: ROWS, cell: CELL }, parts: KINDS, ground: 0, settle: (ps) => settleBlocks(ps, { ground: 0, cols: COLS }) });
  const t = buildTop(b.pieces, { ground: 0, cols: COLS });
  const bedClear = t.built[bed] === 0 && t.built[bed + 1] === 0;
  const homeClear = animals.every((a) => t.built[home(a)] === 0);
  // An animal reaches the flowers when it can walk from its corner to the bed, never climbing more than its jump.
  const gets = (a) => t.path(home(a), a.side === 'right' ? bed + 1 : bed, JUMP[a.kind]);
  const keptOut = bedClear && homeClear && animals.every((a) => !gets(a));
  const side = (s) => t.built.filter((_, c) => (s === 'left' ? c < bed : c > bed + 1));
  const fell = b.pieces.filter((p) => p.fell).length;

  useEffect(() => {
    lumina.goal(keptOut);
    lumina.scene({
      animals: animals.map((a) => `${a.kind} on the ${a.side}, jumps ${JUMP[a.kind]} block${JUMP[a.kind] > 1 ? 's' : ''} high`),
      tallestPileLeftOfFlowersBlocks: Math.max(0, ...side('left')), tallestPileRightOfFlowersBlocks: Math.max(0, ...side('right')),
      blocksStanding: b.standing.length, blocksFellOver: fell,
      standingByKind: Object.fromEntries(Object.keys(KINDS).map((k) => [k, b.standing.filter((p) => p.kind === k).length]).filter((e) => e[1])),
      flowersCovered: !bedClear,
    });
  }, [b.pieces]);

  // Let them go: each animal walks toward the flowers along the tops until a step is taller than its jump.
  const [walk, setWalk] = useState(null);
  const raf = useRef(0);
  const go = () => {
    cancelAnimationFrame(raf.current);
    const plan = animals.map((a) => {
      const d = a.side === 'right' ? -1 : 1, goal = a.side === 'right' ? bed + 1 : bed;
      let c = home(a);
      while (c !== goal && Math.abs(t.top[c + d] - t.top[c]) <= JUMP[a.kind]) c += d;
      return { from: home(a), to: c };
    });
    const steps = Math.max(1, ...plan.map((p) => Math.abs(p.to - p.from))), t0 = performance.now(), ms = 380 * steps;
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      setWalk(plan.map((p) => ({ x: p.from + (p.to - p.from) * k, done: k >= 1 })));
      if (k < 1) raf.current = requestAnimationFrame(tick); else playSound('boing');
    };
    playSound('whoosh');
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => { setWalk(null); }, [b.pieces]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const bottom = BY + ROWS * CELL, yOf = (row) => bottom - row * CELL;
  const WOOD = { plank: ['#a16207', '#ca8a04'], small: ['#9a3412', '#c2410c'], tall: ['#78350f', '#a16207'] };
  const D = 6;
  const block = (kind, x, y, w, h) => (
    <g>
      <path d={`M ${x} ${y} l ${D} ${-D} h ${w} v ${h} l ${-D} ${D} Z`} fill={WOOD[kind][1]} opacity="0.75" />
      <rect x={x} y={y} width={w} height={h} rx="4" fill={WOOD[kind][0]} stroke="#451a03" strokeWidth="2" />
      <path d={`M ${x + 6} ${y + h / 2} H ${x + w - 6}`} stroke="#fde68a" strokeOpacity="0.25" strokeWidth="3" />
    </g>
  );
  const binKinds = Object.keys(KINDS);
  const binX = (i) => 40 + binKinds.slice(0, i).reduce((s, k) => s + KINDS[k].w * CELL * 0.8 + 46, 0);

  return (
    <Panel title="Sheep Wall" caption="Drag blocks from the bin onto the grass. Drag a block back to the bin to take it off. Tap a tall block to turn it.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...b.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <g transform={`translate(${BX - 12} 12)`} style={{ pointerEvents: 'none' }}><Art.Scene w={COLS * CELL + 24} h={bottom - 12 + 26} place="meadow" ground={bottom - 12 + 26 - 34} life={false} decor={false} clouds={2} sun={false} /></g>
        <rect {...b.board()} x={BX} y={BY} width={COLS * CELL} height={ROWS * CELL} fill="transparent" />
        <rect x={BX} y={bottom} width={COLS * CELL} height="14" rx="3" fill="#2f7d46" style={{ pointerEvents: 'none' }} />
        {/* the flower bed */}
        <g style={{ pointerEvents: 'none' }}>
          <rect x={BX + bed * CELL + 2} y={bottom - 6} width={2 * CELL - 4} height="12" rx="4" fill={Art.fill.soil} />
          {[0, 1, 2].map((i) => <Drawn key={i} x={BX + bed * CELL + 4 + i * 28} y={bottom - 6} fontSize="38">🌷</Drawn>)}
        </g>
        {/* the animals, each with a dashed mark at how high it jumps */}
        {animals.map((a, i) => {
          const x = walk ? walk[i].x : home(a), cx = BX + x * CELL + CELL / 2;
          const top = t.top[Math.max(0, Math.min(COLS - 1, Math.round(x)))];
          const mx = BX + home(a) * CELL + (a.side === 'right' ? -10 : CELL + 10);
          return <g key={i} style={{ pointerEvents: 'none' }}>
            {!walk && <path d={`M ${mx} ${bottom} V ${yOf(JUMP[a.kind])} M ${mx - 12} ${yOf(JUMP[a.kind])} H ${mx + 12}`} stroke="#94a3b8" strokeWidth="3" strokeDasharray="6 5" />}
            <Drawn lift x={cx} y={yOf(top) - 6} textAnchor="middle" fontSize="46" transform={a.side === 'left' ? `translate(${2 * cx} 0) scale(-1 1)` : undefined}>{FACE[a.kind]}</Drawn>
          </g>;
        })}
        {Array.from({ length: COLS * ROWS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return <rect key={i} id={`c${c}-${r}`} x={BX + c * CELL} y={yOf(r + 1)} width={CELL} height={CELL} fill="none" style={{ pointerEvents: 'none' }} />; })}
        {b.ghost && <rect x={BX + b.ghost.col * CELL} y={yOf(b.ghost.row + b.ghost.h)} width={b.ghost.w * CELL} height={b.ghost.h * CELL} rx="4" fill="none" stroke="#94a3b8" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {b.pieces.map((p) => {
          if (b.held && b.held.id === p.id) return null;
          const r = b.rect(p);
          const tilt = p.fell ? `rotate(${(p.side || 1) * 24} ${r.x + r.w / 2} ${r.y + r.h})` : undefined;
          return <g key={p.id} {...b.piece(p.id)} transform={tilt}>{block(p.kind, r.x, r.y, r.w, r.h)}</g>;
        })}
        <g id="go" onClick={go} style={{ cursor: 'pointer' }}>
          <rect x={W / 2 - 80} y={20} width={160} height={46} rx="12" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <text x={W / 2} y={50} textAnchor="middle" fontSize="18" fill="#e2e8f0">Let them go</text>
        </g>
        <rect x={20} y={bottom + 30} width={W - 40} height={H - bottom - 40} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {binKinds.map((k, i) => {
          const s = 0.8, w = KINDS[k].w * CELL * s, h = KINDS[k].h * CELL * s, x = binX(i), y = bottom + 40 + (2 * CELL * s - h) / 2;
          return <g key={k} {...b.bin(k)}>
            <rect x={x - 8} y={bottom + 34} width={w + 16} height={2 * CELL * s + 14} fill="transparent" />
            {b.picked === k && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx="8" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="6 5" />}
            {block(k, x, y, w, h)}
          </g>;
        })}
        {b.held && <g style={{ pointerEvents: 'none' }} opacity="0.9">{block(b.held.kind, b.held.x - b.held.w / 2, b.held.y - b.held.h / 2, b.held.w, b.held.h)}</g>}
      </svg>
    </Panel>
  );
}
