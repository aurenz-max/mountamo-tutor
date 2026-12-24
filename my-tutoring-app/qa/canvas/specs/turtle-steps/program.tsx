function Display({ params, lumina }) {
  // Steps for Turtle (PK-K, engineering design and measurement): an open build. Turtle can climb up or down one block
  // at a time, never more. The child builds steps so Turtle gets from where it is to where it wants to go: up a big rock
  // to a strawberry, or down from the rock to the pond. A higher rock needs more steps; one big block is too tall a step.
  // The kit's useBuild (board and bin), settleBlocks (gravity) and buildTop (path: can Turtle walk along the tops, never
  // climbing more than one) judge the build, so stairs from any blocks, near the rock or far from it, all pass.
  // params.rock: { col, w, h } the rock (fixed). params.down: true when Turtle starts on the rock and goes down to the
  // pond on the right. params.parts: how many of each block (leave out for no limit; 0 to leave a kind out).
  const COLS = 14, ROWS = 6, CELL = 44, BX = 32, BY = 66, W = 680, H = 470;
  const rp = params.rock || {};
  const down = !!params.down;
  const rock = { w: Math.max(2, Math.min(4, Number(rp.w) || 3)), h: Math.max(1, Math.min(5, Number(rp.h) || 2)) };
  rock.col = Math.max(0, Math.min(COLS - rock.w, rp.col == null ? COLS - rock.w : Number(rp.col)));
  const ground = Array.from({ length: COLS }, (_, c) => (c >= rock.col && c < rock.col + rock.w ? rock.h : 0));
  const start = down ? rock.col : 0, end = down ? COLS - 1 : rock.col + rock.w - 1;
  const KINDS = { small: { w: 1, h: 1 }, tall: { w: 1, h: 2, turn: true }, plank: { w: 2, h: 1 }, long: { w: 4, h: 1 } };
  const counts = params.parts || {};
  const parts = {};
  for (const k of Object.keys(KINDS)) if (counts[k] !== 0) parts[k] = Object.assign({}, KINDS[k], counts[k] == null ? {} : { count: counts[k] });
  const svgRef = useRef(null);
  const b = useBuild({ svgRef, board: { x: BX, y: BY, cols: COLS, rows: ROWS, cell: CELL }, parts, ground, settle: (ps) => settleBlocks(ps, { ground, cols: COLS }) });
  const t = buildTop(b.pieces, { ground, cols: COLS });
  const clear = t.built[start] === 0 && t.built[end] === 0; // Turtle's spot and the strawberry or the pond are left open
  const gets = clear && t.path(start, end, 1);
  const way = (a, z) => { const out = []; for (let c = a; c !== z + (a <= z ? 1 : -1); c += a <= z ? 1 : -1) out.push(t.top[c]); return out; };
  const where = (p) => `${p.kind} at column ${p.col + 1}${p.w > 1 ? `-${p.col + p.w}` : ''}, ${p.row ? `${p.row} up` : 'on the grass'}`;

  useEffect(() => {
    lumina.goal(gets);
    lumina.scene({
      turtle: down ? `on top of the rock, ${rock.h} blocks high, wants the pond` : `on the grass, wants the strawberry on the rock ${rock.h} blocks high`,
      blocksStanding: b.standing.map(where), blocksFellOver: b.pieces.filter((p) => p.fell).length,
      heightsAlongTheWay: way(start, end),
      biggestStepAlongTheWay: way(start, end).reduce((m, h, i, a) => (i ? Math.max(m, Math.abs(h - a[i - 1])) : m), 0),
    });
  }, [b.pieces]);

  // Go, Turtle: a test the child may skip. Turtle walks along the tops until a step is more than one block.
  const [walk, setWalk] = useState(null);
  const raf = useRef(0);
  const go = () => {
    cancelAnimationFrame(raf.current);
    const d = start <= end ? 1 : -1;
    let stop = start;
    while (stop !== end && Math.abs(t.top[stop + d] - t.top[stop]) <= 1) stop += d;
    const t0 = performance.now(), ms = 420 * Math.max(1, Math.abs(stop - start));
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      setWalk({ x: start + (stop - start) * k, done: k >= 1, stuck: stop !== end });
      if (k < 1) raf.current = requestAnimationFrame(tick); else playSound(stop !== end ? 'boing' : 'munch');
    };
    playSound('pop');
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => { setWalk(null); }, [b.pieces]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const bottom = BY + ROWS * CELL, yOf = (row) => bottom - row * CELL, xOf = (col) => BX + col * CELL;
  const WOOD = { small: ['#9a3412', '#c2410c'], tall: ['#78350f', '#a16207'], plank: ['#a16207', '#ca8a04'], long: ['#b45309', '#d97706'] };
  const D = 6;
  const block = (kind, x, y, w, h) => (
    <g>
      <path d={`M ${x} ${y} l ${D} ${-D} h ${w} v ${h} l ${-D} ${D} Z`} fill={WOOD[kind][1]} opacity="0.75" />
      <rect x={x} y={y} width={w} height={h} rx="4" fill={WOOD[kind][0]} stroke="#451a03" strokeWidth="2" />
      <path d={`M ${x + 6} ${y + h / 2} H ${x + w - 6}`} stroke="#fde68a" strokeOpacity="0.25" strokeWidth="3" />
    </g>
  );
  const binKinds = Object.keys(parts);
  const binX = (i) => 44 + binKinds.slice(0, i).reduce((s, k) => s + parts[k].w * CELL * 0.8 + 40, 0);
  const tx = walk ? walk.x : start, tc = Math.max(0, Math.min(COLS - 1, Math.round(tx)));
  const ty = yOf(t.top[tc]), turtleX = xOf(tx) + CELL / 2;

  return (
    <Panel title="Steps for Turtle" caption="Drag blocks from the bin onto the grass. Drag a block back to the bin to take it off. Tap a tall block to turn it.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...b.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ts-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
          <linearGradient id="ts-rock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a8a29e" /><stop offset="1" stopColor="#57534e" /></linearGradient>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x={BX - 12} y={12} width={COLS * CELL + 24} height={bottom - 12 + 18} rx="14" fill="url(#ts-sky)" />
        {/* a hedge and two trees far back */}
        <g style={{ pointerEvents: 'none' }} opacity="0.55">
          <ellipse cx={BX + 120} cy={bottom - 6} rx="140" ry="34" fill="#153423" stroke="#4ade80" strokeWidth="2.5" />
          <ellipse cx={BX + 420} cy={bottom - 4} rx="170" ry="28" fill="#153423" stroke="#4ade80" strokeWidth="2.5" />
          <rect x={BX + 250} y={bottom - 150} width="14" height="150" fill="#92400e" /><circle cx={BX + 257} cy={bottom - 160} r="46" fill="#22c55e" />
        </g>
        <rect {...b.board()} x={BX} y={BY} width={COLS * CELL} height={ROWS * CELL} fill="transparent" />
        <rect x={BX} y={bottom} width={COLS * CELL} height="14" fill="#4d7c0f" style={{ pointerEvents: 'none' }} />
        {/* the rock */}
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M ${xOf(rock.col)} ${bottom} V ${yOf(rock.h) + 10} Q ${xOf(rock.col)} ${yOf(rock.h)} ${xOf(rock.col) + 12} ${yOf(rock.h)} H ${xOf(rock.col + rock.w) - 12} Q ${xOf(rock.col + rock.w)} ${yOf(rock.h)} ${xOf(rock.col + rock.w)} ${yOf(rock.h) + 10} V ${bottom} Z`} fill="url(#ts-rock)" stroke="#44403c" strokeWidth="2" />
          {Array.from({ length: rock.h }, (_, r) => <path key={r} d={`M ${xOf(rock.col) + 10 + (r % 2) * 18} ${yOf(r) - 16} q 14 -6 26 0`} stroke="#d6d3d1" strokeWidth="2" fill="none" opacity="0.6" />)}
          <rect x={xOf(rock.col) + 4} y={yOf(rock.h) - 4} width={rock.w * CELL - 8} height="8" rx="4" fill="#65a30d" />
        </g>
        {/* where Turtle wants to go */}
        {!down && <text x={xOf(end) + CELL / 2} y={yOf(rock.h) - 4} textAnchor="middle" fontSize="32" style={{ pointerEvents: 'none' }}>🍓</text>}
        {down && <g style={{ pointerEvents: 'none' }}>
          <ellipse cx={xOf(end) + CELL / 2 - 10} cy={bottom + 4} rx={CELL * 1.1} ry="9" fill="#38bdf8" />
          <text x={xOf(end) + CELL / 2 - 8} y={bottom + 2} textAnchor="middle" fontSize="22">🪷</text>
        </g>}
        {Array.from({ length: COLS * ROWS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return <rect key={i} id={`c${c}-${r}`} x={xOf(c)} y={yOf(r + 1)} width={CELL} height={CELL} fill="none" style={{ pointerEvents: 'none' }} />; })}
        {b.ghost && <rect x={xOf(b.ghost.col)} y={yOf(b.ghost.row + b.ghost.h)} width={b.ghost.w * CELL} height={b.ghost.h * CELL} rx="4" fill="none" stroke="#334155" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {b.pieces.map((p) => {
          if (b.held && b.held.id === p.id) return null;
          const r = b.rect(p);
          const tilt = p.fell ? `rotate(${(p.side || 1) * 24} ${r.x + r.w / 2} ${r.y + r.h})` : undefined;
          return <g key={p.id} {...b.piece(p.id)} transform={tilt}>{block(p.kind, r.x, r.y, r.w, r.h)}</g>;
        })}
        {/* Turtle, facing the way it wants to go */}
        <g style={{ pointerEvents: 'none' }} transform={walk && walk.done && walk.stuck ? `rotate(-8 ${turtleX} ${ty})` : undefined}>
          <text x={turtleX} y={ty - 2} textAnchor="middle" fontSize="38" transform={`translate(${2 * turtleX} 0) scale(-1 1)`}>🐢</text>
        </g>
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
        <g id="go" onClick={go} style={{ cursor: 'pointer' }}>
          <rect x={W - 110} y={bottom + 36} width={78} height={78} rx="12" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
          <text x={W - 71} y={bottom + 72} textAnchor="middle" fontSize="28">🐢</text>
          <text x={W - 71} y={bottom + 100} textAnchor="middle" fontSize="15" fill="#e2e8f0">Go!</text>
        </g>
        {b.held && <g style={{ pointerEvents: 'none' }} opacity="0.9">{block(b.held.kind, b.held.x - b.held.w / 2, b.held.y - b.held.h / 2, b.held.w, b.held.h)}</g>}
      </svg>
    </Panel>
  );
}
