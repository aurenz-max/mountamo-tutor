function Display({ params, lumina }) {
  // Shade Shelter (grades 1-3 science, K-PS3-2 / 1-PS4-3): an open build. Buddy's bed lies in a sunny park and the
  // child builds a shelter from posts and boards so the bed stays in shade at every time of day the problem lists.
  // Light travels in straight lines: sunlight comes in parallel rays at the sun's angle, and a point on the ground is in
  // shade when the ray from it toward the sun meets a board. Boards are wide (they reach across the whole bed, front to
  // back) so they make a shadow band; posts are thin poles whose shadow is a thin line, so they never shade the bed.
  // One rule judges the goal and draws the shadows: every point of the bed is in the shadow of some board for every
  // listed sun, and nothing stands on the bed where Buddy lies. Many shelters pass: a roof, a roof moved toward the sun,
  // a wall on the sunny side, walls with a roof on top. The kit's useBuild and settleBlocks place the pieces (a board
  // stays up only when posts or walls hold it under its middle).
  // params.times: the sun's times of day, in order ('morning' sun low on the left, 'noon' overhead, 'afternoon' low on
  // the right). params.low: how far a low sun's rays slant, squares across per square down (1 is 45 degrees).
  // params.bed: the square where the bed starts (from the left, 0 first). params.bedWidth: squares the bed covers.
  // params.parts: how many of each piece the pile holds (absent: no limit).
  const COLS = 14, ROWS = 5, CELL = 44, BX = 32, BY = 96, W = 680, H = 510, PUP = 2;
  const TIMES = ['morning', 'noon', 'afternoon'];
  const times = (Array.isArray(params.times) ? params.times : ['noon']).filter((t) => TIMES.includes(t));
  const sunTimes = times.length ? times : ['noon'];
  const low = Math.max(0.5, Math.min(2, Number(params.low) || 1));
  const bedW = Math.max(1, Math.min(4, Number(params.bedWidth) || 2));
  const bed = Math.max(1, Math.min(COLS - bedW - 1, params.bed == null ? 6 : Number(params.bed)));
  const KINDS = { post2: { w: 1, h: 2, turn: true }, post3: { w: 1, h: 3, turn: true }, board3: { w: 3, h: 1, turn: true }, board4: { w: 4, h: 1, turn: true } };
  const NAME = { post2: 'Post', post3: 'Tall post', board3: 'Board', board4: 'Long board' };
  const counts = params.parts || {};
  const parts = {};
  for (const k of Object.keys(KINDS)) if (counts[k] !== 0) parts[k] = Object.assign({}, KINDS[k], counts[k] == null ? {} : { count: counts[k] });
  const svgRef = useRef(null);
  const b = useBuild({ svgRef, board: { x: BX, y: BY, cols: COLS, rows: ROWS, cell: CELL }, parts, ground: 0, settle: (ps) => settleBlocks(ps, { ground: 0, cols: COLS }) });
  const up = b.standing;
  const isBoard = (p) => p.kind === 'board3' || p.kind === 'board4';

  // Straight-line light. s is how far the ray from a ground point moves sideways (toward the sun) for each square it
  // climbs: negative when the sun is on the left. A board shades the ground points whose rays pass through it.
  const slope = (t) => (t === 'morning' ? -low : t === 'afternoon' ? low : 0);
  const spans = (s) => up.filter(isBoard).map((p) => (s >= 0 ? [p.col - s * (p.row + p.h), p.col + p.w - s * p.row] : [p.col - s * p.row, p.col + p.w - s * (p.row + p.h)]));
  const covers = (list, L, R) => {
    let x = L;
    for (const [a, c] of list.slice().sort((m, n) => m[0] - n[0])) { if (a > x + 1e-9) break; x = Math.max(x, c); if (x >= R) return true; }
    return x >= R;
  };
  const onBed = up.filter((p) => p.row < PUP && p.col < bed + bedW && p.col + p.w > bed).length;
  const shadedAt = (t) => covers(spans(slope(t)), bed, bed + bedW);
  const met = onBed === 0 && sunTimes.every(shadedAt);

  const [shown, setShown] = useState(0);
  const [rays, setRays] = useState(false);
  const now = sunTimes[Math.min(shown, sunTimes.length - 1)], sNow = slope(now);
  const roofs = up.filter((p) => isBoard(p) && p.w > 1).map((p) => ({ fromSquare: p.col + 1, toSquare: p.col + p.w, squaresAboveGround: p.row })).sort((a, c) => a.fromSquare - c.fromSquare);
  const walls = up.filter((p) => isBoard(p) && p.w === 1).map((p) => ({ atSquare: p.col + 1, tallSquares: p.h })).sort((a, c) => a.atSquare - c.atSquare);

  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      sunTimesToShade: sunTimes, sunShownNow: now, bedSquares: Array.from({ length: bedW }, (_, i) => bed + i + 1),
      roofBoards: roofs, wallBoards: walls,
      posts: up.filter((p) => !isBoard(p)).map((p) => ({ atSquare: p.col + 1, tallSquares: Math.max(p.w, p.h), lyingDown: p.w > p.h })),
      piecesOnTheBed: onBed, piecesFallen: b.pieces.filter((p) => p.fell).length, lightRaysShown: rays,
      ...(Object.keys(counts).length ? { pileLeft: Object.fromEntries(Object.keys(parts).map((k) => [k, parts[k].count == null ? 'plenty' : b.left(k)])) } : {}),
    });
  }, [b.pieces, shown, rays]);

  const bottom = BY + ROWS * CELL, xOf = (col) => BX + col * CELL, yOf = (row) => bottom - row * CELL, D = 7, GROUND = 30;
  // Where a sun sits in the sky: along its rays from the middle of the bed.
  const sunAt = (t) => { const s = slope(t), R = 262, n = Math.hypot(s, 1); return { x: xOf(bed + bedW / 2) + (R * s) / n, y: bottom - R / n }; };
  const sun = sunAt(now);

  // The shadow in the air behind each board (the hull of the board and its outline on the ground), drawn as one shape.
  const hull = (pts) => {
    const p = pts.slice().sort((a, c) => a[0] - c[0] || a[1] - c[1]);
    const cr = (o, a, c) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]);
    const lo = [], hi = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of p.slice().reverse()) { while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  };
  const shadowShapes = up.filter(isBoard).map((p) => {
    const cs = [[p.col, p.row], [p.col + p.w, p.row], [p.col, p.row + p.h], [p.col + p.w, p.row + p.h]];
    const pts = cs.concat(cs.map(([x, y]) => [x - sNow * y, 0]));
    return { id: p.id, d: 'M ' + hull(pts).map(([x, y]) => `${xOf(x)} ${yOf(y)}`).join(' L ') + ' Z' };
  });
  const groundShade = spans(sNow);
  // The light rays: from the sky down toward the ground until they meet a board.
  const rayLines = [];
  if (rays) {
    for (let g = -4; g <= COLS + 4; g += 0.5) {
      const top = ROWS + 0.4;
      let stop = 0;
      for (let y = top; y > 0; y -= 0.04) {
        const x = g + sNow * y;
        if (up.some((p) => isBoard(p) && x > p.col && x < p.col + p.w && y > p.row && y < p.row + p.h)) { stop = y; break; }
      }
      const x0 = g + sNow * top, x1 = g + sNow * stop;
      if (Math.max(x0, x1) < 0 || Math.min(x0, x1) > COLS) continue;
      rayLines.push({ g, d: `M ${xOf(x0)} ${yOf(top)} L ${xOf(x1)} ${yOf(stop)}` });
    }
  }

  const LOOK = { post2: ['#92400e', '#b45309'], post3: ['#78350f', '#a16207'], board3: ['#a16207', '#ca8a04'], board4: ['#b45309', '#d97706'] };
  const piece = (kind, x, y, w, h) => {
    if (kind === 'post2' || kind === 'post3') {
      const upright = h >= w, pw = 12;
      const px = upright ? x + w / 2 - pw / 2 : x, py = upright ? y : y + h / 2 - pw / 2, ww = upright ? pw : w, hh = upright ? h : pw;
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} fill="transparent" />
          <path d={`M ${px} ${py} l ${D} ${-D} h ${ww} v ${hh} l ${-D} ${D} Z`} fill={LOOK[kind][1]} opacity="0.8" />
          <rect x={px} y={py} width={ww} height={hh} rx="3" fill={LOOK[kind][0]} stroke="#1c1917" strokeWidth="2" />
          <rect x={px} y={py} width={ww} height={hh} rx="3" fill="url(#ss-shade)" />
        </g>
      );
    }
    return (
      <g>
        <path d={`M ${x} ${y} l ${D} ${-D} h ${w} v ${h} l ${-D} ${D} Z`} fill={LOOK[kind][1]} opacity="0.8" />
        <rect x={x} y={y} width={w} height={h} rx="3" fill={LOOK[kind][0]} stroke="#1c1917" strokeWidth="2" />
        <rect x={x} y={y} width={w} height={h} rx="3" fill="url(#ss-shade)" />
        {w >= h
          ? [0.3, 0.62].map((f) => <path key={f} d={`M ${x + 8} ${y + h * f} H ${x + w - 8}`} stroke="#fde68a" strokeOpacity="0.28" strokeWidth="2.5" />)
          : [0.3, 0.62].map((f) => <path key={f} d={`M ${x + w * f} ${y + 8} V ${y + h - 8}`} stroke="#fde68a" strokeOpacity="0.28" strokeWidth="2.5" />)}
        {[0, 1].map((e) => <circle key={e} cx={w >= h ? x + (e ? w - 10 : 10) : x + w / 2} cy={w >= h ? y + h / 2 : y + (e ? h - 10 : 10)} r="3" fill="#451a03" />)}
      </g>
    );
  };
  const sunPic = (x, y, r, faint) => (
    <g style={{ pointerEvents: 'none' }} opacity={faint ? 0.45 : 1}>
      {!faint && <circle cx={x} cy={y} r={r * 2.4} fill="url(#ss-glow)" />}
      {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return <path key={i} d={`M ${x + Math.cos(a) * (r + 6)} ${y + Math.sin(a) * (r + 6)} L ${x + Math.cos(a) * (r + 14)} ${y + Math.sin(a) * (r + 14)}`} stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />; })}
      <circle cx={x} cy={y} r={r} fill={faint ? 'none' : '#fde047'} stroke="#f59e0b" strokeWidth="3" strokeDasharray={faint ? '6 5' : undefined} />
    </g>
  );
  const binKinds = Object.keys(parts);
  const binX = (i) => 52 + binKinds.slice(0, i).reduce((s, k) => s + parts[k].w * CELL * 0.75 + 96, 0);
  const many = sunTimes.length > 1;

  return (
    <Panel title="Shade Shelter" caption="Drag posts and boards onto the grass. Tap a piece to turn it. Tap the sun to see its light.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...b.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ss-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7dd3fc" /><stop offset="1" stopColor="#e0f2fe" /></linearGradient>
          <linearGradient id="ss-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.18" /><stop offset="1" stopColor="#000" stopOpacity="0.22" /></linearGradient>
          <clipPath id="ss-clip"><rect x={BX - 14} y={12} width={COLS * CELL + 28} height={bottom + GROUND - 12} rx="14" /></clipPath>
          <radialGradient id="ss-glow"><stop offset="0" stopColor="#fef9c3" stopOpacity="0.9" /><stop offset="1" stopColor="#fef9c3" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x={BX - 14} y={12} width={COLS * CELL + 28} height={bottom + GROUND - 12} rx="14" fill="url(#ss-sky)" />
        {/* far hills and trees in haze */}
        <path d={`M ${BX - 14} ${bottom - 40} q 110 -50 220 -14 t 210 -8 t 186 4 V ${bottom} H ${BX - 14} Z`} fill="#86efac" opacity="0.35" style={{ pointerEvents: 'none' }} />
        {[70, 600].map((x) => <text key={x} x={x} y={bottom - 6} fontSize="38" opacity="0.45" textAnchor="middle" style={{ pointerEvents: 'none' }}>🌳</text>)}
        {/* the sun's times of day for this problem, then the sun now */}
        {sunTimes.length > 1 && sunTimes.map((t, i) => { const p = sunAt(t); return <g key={t} style={{ pointerEvents: 'none' }}>
          {t !== now && sunPic(p.x, p.y, 18, true)}
          <text x={p.x} y={p.y + (t === 'noon' ? 6 : -38)} dx={t === 'noon' ? 58 : 0} textAnchor="middle" fontSize="15" fill="#0f172a" opacity={t === now ? 1 : 0.7}>{t}</text>
        </g>; })}
        {sunPic(sun.x, sun.y, 22, false)}
        <rect {...b.board()} x={BX} y={BY} width={COLS * CELL} height={ROWS * CELL} fill="transparent" />
        {/* tap the sun to see its light */}
        <circle id="sun" cx={sun.x} cy={sun.y} r="30" fill="transparent" onClick={() => setRays((v) => !v)} style={{ cursor: 'pointer' }} />
        {/* the light rays, when the child asks for them */}
        <g clipPath="url(#ss-clip)">{rayLines.map((r) => <path key={r.g} d={r.d} stroke="#facc15" strokeWidth="2.5" strokeOpacity="0.75" strokeDasharray="10 6" style={{ pointerEvents: 'none' }} />)}</g>
        {/* the ground, lit, with the shadow bands on it */}
        <rect x={BX - 14} y={bottom} width={COLS * CELL + 28} height={GROUND} fill="#65a30d" style={{ pointerEvents: 'none' }} />
        <rect x={BX - 14} y={bottom} width={COLS * CELL + 28} height="6" fill="#84cc16" style={{ pointerEvents: 'none' }} />
        {/* the bed and Buddy */}
        <g style={{ pointerEvents: 'none' }}>
          <ellipse cx={xOf(bed + bedW / 2)} cy={bottom + 8} rx={bedW * CELL / 2 + 4} ry="9" fill="#000" opacity="0.15" />
          <rect x={xOf(bed) + 3} y={bottom - 16} width={bedW * CELL - 6} height="24" rx="12" fill="#e11d48" />
          <rect x={xOf(bed) + 10} y={bottom - 12} width={bedW * CELL - 20} height="12" rx="6" fill="#fda4af" />
          <Buddy id="buddy" kind="dog" x={xOf(bed + bedW / 2)} y={bottom - 6} size={0.42} mood="sleepy" act="sleep" />
        </g>
        <g opacity="0.28" clipPath="url(#ss-clip)" style={{ pointerEvents: 'none' }}>{shadowShapes.map((h) => <path key={h.id} d={h.d} fill="#0f172a" />)}</g>
        <g opacity="0.45" clipPath="url(#ss-clip)" style={{ pointerEvents: 'none' }}>
          {groundShade.map(([a, c], i) => { const x0 = Math.max(BX - 14, xOf(a)), x1 = Math.min(BX + COLS * CELL + 14, xOf(c)); return x1 > x0 ? <rect key={i} x={x0} y={bottom} width={x1 - x0} height={GROUND} fill="#14532d" /> : null; })}
          {up.filter((p) => !isBoard(p)).map((p) => { const top = p.row + p.h, mid = p.col + p.w / 2; return <path key={p.id} d={`M ${xOf(mid)} ${bottom + 14} L ${xOf(mid - sNow * top)} ${bottom + 14}`} stroke="#14532d" strokeWidth="6" strokeLinecap="round" />; })}
        </g>
        {/* every board square, unseen, so a play can aim at it */}
        {Array.from({ length: COLS * ROWS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return <rect key={i} id={`c${c}-${r}`} x={xOf(c)} y={yOf(r + 1)} width={CELL} height={CELL} fill="none" style={{ pointerEvents: 'none' }} />; })}
        {b.ghost && <rect x={xOf(b.ghost.col)} y={yOf(b.ghost.row + b.ghost.h)} width={b.ghost.w * CELL} height={b.ghost.h * CELL} rx="4" fill="none" stroke="#475569" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {b.pieces.map((p, i) => {
          if (b.held && b.held.id === p.id) return null;
          const r = b.rect(p);
          const tilt = p.fell ? `rotate(${(p.side || 1) * 24} ${r.x + r.w / 2} ${r.y + r.h})` : undefined;
          return <g key={p.id} id={'p' + i}><g {...b.piece(p.id)} transform={tilt}>{piece(p.kind, r.x, r.y, r.w, r.h)}</g></g>;
        })}
        {many && <g id="move-sun" onClick={() => { setShown((i) => (i + 1) % sunTimes.length); setRays(true); playSound('whoosh'); }} style={{ cursor: 'pointer' }}>
          <rect x={W - 186} y={22} width={150} height={46} rx="12" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <text x={W - 111} y={51} textAnchor="middle" fontSize="17" fill="#e2e8f0">Move the sun</text>
        </g>}
        {/* the pile */}
        <rect x={20} y={bottom + GROUND + 10} width={W - 40} height={H - bottom - GROUND - 20} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {binKinds.map((k, i) => {
          const s = 0.75, w = parts[k].w * CELL * s, h = parts[k].h * CELL * s, x = binX(i), top = bottom + GROUND + 18, y = top + (3 * CELL * s - h) / 2 - 6, n = b.left(k);
          return <g key={k} {...b.bin(k)} opacity={n > 0 ? 1 : 0.3}>
            <rect x={x - 14} y={top - 4} width={w + 28} height={H - top - 6} fill="transparent" />
            {b.picked === k && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx="8" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="6 5" />}
            {piece(k, x, y, w, h)}
            <text x={x + w / 2} y={H - (n === Infinity ? 20 : 32)} textAnchor="middle" fontSize="15" fill="#cbd5e1">{NAME[k]}</text>
            {n !== Infinity && <text x={x + w / 2} y={H - 14} textAnchor="middle" fontSize="14" fill="#94a3b8">{n} left</text>}
          </g>;
        })}
        {b.held && <g style={{ pointerEvents: 'none' }} opacity="0.9">{piece(b.held.kind, b.held.x - b.held.w / 2, b.held.y - b.held.h / 2, b.held.w, b.held.h)}</g>}
      </svg>
    </Panel>
  );
}
