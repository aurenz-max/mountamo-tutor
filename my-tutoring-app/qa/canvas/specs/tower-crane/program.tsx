function Display({ params, lumina }) {
  // Tower Crane (grades 3-5, forces and balance / engineering design): an open build. A tower crane stands on a
  // concrete base. Its jib reaches right and lifts a load hanging a set number of squares out; its counter-jib reaches
  // left. The child builds the counterweight: concrete blocks of 1, 2 or 3 tonnes put on any square of the counter-jib,
  // stacked if they like. Many counterweights are right: a little far out, more close in, or a mix.
  //
  // The rule (real moments, in tonnes x squares; one rule for the goal and the Lift test):
  // The base is 2 squares wide, so the crane can tip over its front edge (1 square right of the mast) or its back edge
  // (1 square left). The mast and base weigh 4 t on the mast line, the jib 2 t at 4 squares out, the counter-jib 1 t at
  // 3 squares back. A block of w tonnes on square x of the counter-jib (x squares left of the mast) turns the crane
  // back by w x (x + 1) about the front edge and by w x (x - 1) about the back edge.
  //   Holding the load (tips FORWARD unless): sum of w x (x + 1)  +  4x1 + 1x4 - 2x3  >  load x (out - 1)
  //     i.e. sum of w x (x + 1) + 2 > load x (out - 1).
  //   After it sets the load down (tips BACKWARD unless): sum of w x (x - 1) + 1x2 <= 4x1 + 2x5
  //     i.e. sum of w x (x - 1) <= 12.
  // So the counterweight must turn hard enough to hold the load, but not so hard that the empty crane falls back.
  // params.load: the load's weight in tonnes. params.out: squares from the mast to the hook. params.kind: 'beam',
  // 'tub' or 'bricks' (the picture of the load). params.yard: how many of each block the yard holds ({ one, two,
  // three }; a count of 0 leaves that block out; absent: as many as they like).
  const S = 44, X0 = 318, GY = 440, DY = 214, W = 680, H = 560, COLS = 6, ROWS = 3, D = 7;
  const load = Math.max(1, Math.min(9, Number(params.load) || 2));
  const out = Math.max(2, Math.min(7, Number(params.out) || 5));
  const kind = params.kind === 'tub' || params.kind === 'bricks' ? params.kind : 'beam';
  const LOAD_NAME = { beam: 'steel beam', tub: 'hot tub', bricks: 'pallet of bricks' }[kind];
  const TONS = { one: 1, two: 2, three: 3 };
  const counts = params.yard || { three: 0 };
  const parts = {};
  for (const k of Object.keys(TONS)) if (counts[k] !== 0) parts[k] = Object.assign({ w: 1, h: 1 }, counts[k] == null ? {} : { count: counts[k] });
  const svgRef = useRef(null);
  const b = useBuild({ svgRef, board: { x: X0 - 6.5 * S, y: DY - ROWS * S, cols: COLS, rows: ROWS, cell: S }, parts, ground: 0, settle: (ps) => settleBlocks(ps, { ground: 0, cols: COLS }) });
  const up = b.standing;
  const sq = (p) => COLS - p.col; // squares from the mast to the block's middle

  // The rule, from what is built.
  const holdTurn = up.reduce((s, p) => s + TONS[p.kind] * (sq(p) + 1), 0) + 2;
  const backTurn = up.reduce((s, p) => s + TONS[p.kind] * (sq(p) - 1), 0);
  const tipsForward = holdTurn <= load * (out - 1);
  const tipsBack = backTurn > 12;

  useEffect(() => {
    lumina.goal(!tipsForward && !tipsBack);
    const list = up.slice().sort((a, c) => sq(a) - sq(c) || a.row - c.row).map((p) => `${TONS[p.kind]} t on square ${sq(p)}${p.row ? ` (stacked ${p.row + 1} high)` : ''}`);
    lumina.scene({
      load: LOAD_NAME, loadTonnes: load, loadSquaresOutFromMast: out,
      counterweightBlocks: list.length ? list : 'none', counterweightTonnes: up.reduce((s, p) => s + TONS[p.kind], 0),
      counterJibSquaresNumberedFromMast: COLS,
      yardLeft: Object.fromEntries(Object.keys(parts).map((k) => [`${TONS[k]} t blocks`, parts[k].count == null ? 'plenty' : b.left(k)])),
    });
  }, [b.pieces]);

  // The Lift test: hoist the load, hold it, set it down, unhook. The crane tips where the rule says it does.
  const [test, setTest] = useState(null);
  const raf = useRef(0);
  const lift = () => {
    cancelAnimationFrame(raf.current);
    const fwd = tipsForward, back = !fwd && tipsBack, t0 = performance.now(), END = fwd ? 1300 : 3600;
    let rang = false;
    const tick = (now) => {
      const t = Math.min(END, now - t0);
      let rise = 0, hook = 0, ang = 0;
      if (fwd) {
        rise = t < 300 ? 14 * t / 300 : Math.max(0, 14 - 14 * (t - 300) / 300);
        ang = 14 * Math.min(1, Math.max(0, (t - 300) / 600)) ** 2;
        if (t >= 300 && !rang) { rang = true; playSound('boing'); }
      } else {
        rise = t < 1000 ? 90 * t / 1000 : t < 1500 ? 90 : t < 2500 ? 90 * (1 - (t - 1500) / 1000) : 0;
        hook = t < 2500 ? 0 : Math.min(1, (t - 2500) / 400);
        if (back) { ang = -8 * Math.min(1, Math.max(0, (t - 2900) / 600)) ** 2; if (t >= 2900 && !rang) { rang = true; playSound('boing'); } }
      }
      setTest({ rise, hook, ang, done: t >= END });
      if (t < END) raf.current = requestAnimationFrame(tick);
      else if (!fwd && !back) playSound('chime');
    };
    playSound('whoosh');
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => { cancelAnimationFrame(raf.current); setTest(null); }, [b.pieces]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const ang = test ? test.ang : 0, pivot = ang >= 0 ? { x: X0 + S, y: GY } : { x: X0 - S, y: GY };
  const rot = (x, y) => { const a = ang * Math.PI / 180, dx = x - pivot.x, dy = y - pivot.y; return { x: pivot.x + dx * Math.cos(a) - dy * Math.sin(a), y: pivot.y + dx * Math.sin(a) + dy * Math.cos(a) }; };
  const LX = X0 + out * S, rise = test ? test.rise : 0, loadBottom = GY - rise;
  const LOAD_H = { beam: 24, tub: 40, bricks: 46 }[kind], loadTop = loadBottom - LOAD_H;
  const hookFree = test ? test.hook : 0;
  const trolley = rot(LX, 232);
  const hookPt = hookFree > 0 ? rot(LX, loadTop - 34 - hookFree * 70) : { x: LX, y: loadTop - 34 };

  const LOOK = { one: ['#a8a29e', '#d6d3d1', '#1c1917'], two: ['#78716c', '#a8a29e', '#f5f5f4'], three: ['#44403c', '#78716c', '#f5f5f4'] };
  const block = (k, x, y, w, h, fs) => (
    <g>
      <path d={`M ${x} ${y} l ${D} ${-D} h ${w} v ${h} l ${-D} ${D} Z`} fill={LOOK[k][1]} />
      <rect x={x} y={y} width={w} height={h} rx="3" fill={LOOK[k][0]} stroke="#1c1917" strokeWidth="2" />
      <rect x={x} y={y} width={w} height={h} rx="3" fill="url(#tc-shade)" />
      {k === 'three' && <path d={`M ${x} ${y + h * 0.22} h ${w} M ${x} ${y + h * 0.78} h ${w}`} stroke="#a8a29e" strokeOpacity="0.5" strokeWidth="2" />}
      <circle cx={x + 6} cy={y + 6} r="1.8" fill={LOOK[k][2]} opacity="0.5" /><circle cx={x + w - 6} cy={y + 6} r="1.8" fill={LOOK[k][2]} opacity="0.5" />
      <text x={x + w / 2} y={y + h / 2 + 1} textAnchor="middle" dominantBaseline="middle" fontSize={fs || 15} fontWeight="700" fill={LOOK[k][2]}>{TONS[k]} t</text>
    </g>
  );
  // a lattice girder between x0 and x1, top chord at y, bottom chord at y + h
  const lattice = (x0, x1, y, h, key) => {
    const n = Math.max(1, Math.round((x1 - x0) / 26)), step = (x1 - x0) / n;
    const zig = Array.from({ length: n }, (_, i) => `M ${x0 + i * step} ${i % 2 ? y : y + h} L ${x0 + (i + 1) * step} ${i % 2 ? y + h : y}`).join(' ');
    return (
      <g key={key}>
        <path d={`M ${x0 + D} ${y - D} H ${x1 + D} M ${x0 + D} ${y + h - D} H ${x1 + D}`} stroke="#ca8a04" strokeWidth="2.5" opacity="0.55" />
        <path d={zig} stroke="#eab308" strokeWidth="2.5" fill="none" />
        <rect x={x0} y={y - 2} width={x1 - x0} height="5" rx="2" fill="#facc15" stroke="#713f12" strokeWidth="1" />
        <rect x={x0} y={y + h - 2} width={x1 - x0} height="5" rx="2" fill="#facc15" stroke="#713f12" strokeWidth="1" />
      </g>
    );
  };
  const mastTop = 232, mastBot = GY - 26;
  const mastRungs = Array.from({ length: Math.round((mastBot - mastTop) / 30) }, (_, i) => mastTop + i * 30);
  const loadPic = () => {
    const x = LX, y = loadTop;
    const slings = <path d={`M ${x} ${y - 34} L ${x - 34} ${y + 2} M ${x} ${y - 34} L ${x + 34} ${y + 2}`} stroke="#334155" strokeWidth="2.5" fill="none" />;
    if (kind === 'beam') return (<g>{slings}
      <rect x={x - 48} y={y} width="96" height="5" fill="#9a3412" stroke="#431407" strokeWidth="1" />
      <rect x={x - 48} y={y + 5} width="96" height="14" fill="#c2410c" /><rect x={x - 48} y={y + 5} width="96" height="14" fill="url(#tc-shade)" />
      <rect x={x - 48} y={y + 19} width="96" height="5" fill="#9a3412" stroke="#431407" strokeWidth="1" />
      <path d={`M ${x - 48} ${y} l ${D} ${-D} h 96 l ${-D} ${D} Z`} fill="#ea580c" />
      <rect x={x - 17} y={y + 4} width="34" height="16" rx="3" fill="#f8fafc" stroke="#334155" />
      <text x={x} y={y + 13} textAnchor="middle" dominantBaseline="middle" fontSize="14" fontWeight="700" fill="#0f172a">{load} t</text>
    </g>);
    if (kind === 'tub') return (<g>{slings}
      <path d={`M ${x - 42} ${y} l ${D} ${-D} h 84 l ${-D} ${D} Z`} fill="#38bdf8" />
      <rect x={x - 42} y={y} width="84" height="40" rx="8" fill="#e7e5e4" stroke="#57534e" strokeWidth="2" />
      <rect x={x - 42} y={y} width="84" height="40" rx="8" fill="url(#tc-shade)" />
      <path d={`M ${x - 36} ${y + 10} h 72`} stroke="#a8a29e" strokeWidth="2" />
      <rect x={x - 17} y={y + 16} width="34" height="18" rx="3" fill="#f8fafc" stroke="#334155" />
      <text x={x} y={y + 26} textAnchor="middle" dominantBaseline="middle" fontSize="14" fontWeight="700" fill="#0f172a">{load} t</text>
    </g>);
    return (<g>{slings}
      <rect x={x - 42} y={y + 36} width="84" height="10" fill="#a16207" stroke="#451a03" />
      {[0, 1, 2].map((r) => <rect key={r} x={x - 38} y={y + r * 12} width="76" height="12" fill="#b91c1c" stroke="#7f1d1d" />)}
      <path d={`M ${x - 38} ${y} l ${D} ${-D} h 76 l ${-D} ${D} Z`} fill="#dc2626" />
      <rect x={x - 38} y={y} width="76" height="36" fill="url(#tc-shade)" />
      <rect x={x - 17} y={y + 9} width="34" height="18" rx="3" fill="#f8fafc" stroke="#334155" />
      <text x={x} y={y + 19} textAnchor="middle" dominantBaseline="middle" fontSize="14" fontWeight="700" fill="#0f172a">{load} t</text>
    </g>);
  };
  const binKinds = Object.keys(parts);
  const busy = test && !test.done;

  return (
    <Panel title="Tower Crane" caption="Drag concrete blocks from the yard onto the counter-jib. Drag a block back to the yard to take it off. Tap Lift to try it.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...b.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="tc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
          <linearGradient id="tc-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.2" /><stop offset="1" stopColor="#000" stopOpacity="0.25" /></linearGradient>
          <clipPath id="tc-clip"><rect x="10" y="10" width={W - 20} height={GY + 14} rx="14" /></clipPath>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        <g clipPath="url(#tc-clip)">
          <rect x="10" y="10" width={W - 20} height={GY} fill="url(#tc-sky)" />
          {/* far hills and a half-built block of flats in the haze */}
          <path d={`M 10 ${GY - 60} q 120 -50 240 -12 t 230 -18 t 190 14 V ${GY} H 10 Z`} fill="#94a3b8" opacity="0.3" style={{ pointerEvents: 'none' }} />
          <g opacity="0.35" style={{ pointerEvents: 'none' }}>
            <rect x="440" y="300" width="120" height={GY - 300} fill="#64748b" />
            {[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => <rect key={r + '-' + c} x={452 + c * 28} y={312 + r * 32} width="16" height="18" fill="#cbd5e1" />))}
            <path d="M 440 300 v -30 M 470 300 v -30 M 500 300 v -30 M 530 300 v -30 M 560 300 v -30 M 440 282 h 120" stroke="#475569" strokeWidth="3" />
          </g>
          {/* the site: dirt, a fence */}
          <rect x="10" y={GY} width={W - 20} height="14" fill="#a16207" />
          <rect x="10" y={GY} width={W - 20} height="4" fill="#ca8a04" />
          <g style={{ pointerEvents: 'none' }}>
            {Array.from({ length: 6 }, (_, i) => <rect key={i} x={20 + i * 34} y={GY - 30} width="4" height="30" fill="#94a3b8" />)}
            <path d={`M 20 ${GY - 26} H 194 M 20 ${GY - 12} H 194`} stroke="#f97316" strokeWidth="3" />
          </g>
          <ellipse cx={X0} cy={GY + 2} rx="70" ry="6" fill="#000" opacity="0.2" style={{ pointerEvents: 'none' }} />
          <ellipse cx={LX} cy={GY + 2} rx="48" ry="5" fill="#000" opacity={Math.max(0.05, 0.2 - rise / 600)} style={{ pointerEvents: 'none' }} />
        </g>

          {/* the crane: everything in this group tips together about the edge of the base */}
          <g transform={ang ? `rotate(${ang} ${pivot.x} ${pivot.y})` : undefined}>
            {/* base */}
            <path d={`M ${X0 - S} ${GY - 26} l ${D} ${-D} h ${2 * S} v 26 l ${-D} ${D} Z`} fill="#d6d3d1" />
            <rect x={X0 - S} y={GY - 26} width={2 * S} height="26" fill="#a8a29e" stroke="#44403c" strokeWidth="2" />
            <rect x={X0 - S} y={GY - 26} width={2 * S} height="26" fill="url(#tc-shade)" />
            {/* mast */}
            <path d={`M ${X0 - 22 + D} ${mastTop - D} V ${mastBot - D} M ${X0 + 22 + D} ${mastTop - D} V ${mastBot - D}`} stroke="#ca8a04" strokeWidth="3" opacity="0.55" />
            {mastRungs.map((y, i) => <path key={i} d={`M ${X0 - 22} ${y} L ${X0 + 22} ${y + 30} M ${X0 - 22} ${y + 30} H ${X0 + 22}`} stroke="#eab308" strokeWidth="2.5" />)}
            <rect x={X0 - 24} y={mastTop} width="5" height={mastBot - mastTop} fill="#facc15" stroke="#713f12" strokeWidth="1" />
            <rect x={X0 + 19} y={mastTop} width="5" height={mastBot - mastTop} fill="#facc15" stroke="#713f12" strokeWidth="1" />
            {/* ladder */}
            <path d={`M ${X0 - 6} ${mastTop} V ${mastBot} M ${X0 + 6} ${mastTop} V ${mastBot}`} stroke="#475569" strokeWidth="1.5" opacity="0.7" />
            {/* tower head and pendant lines */}
            <path d={`M ${X0 - 20} ${DY} L ${X0} 64 L ${X0 + 20} ${DY - 14}`} stroke="#eab308" strokeWidth="5" fill="none" strokeLinejoin="round" />
            <path d={`M ${X0} 64 L ${X0 + 6.8 * S} ${DY - 14} M ${X0} 64 L ${X0 - 6.2 * S} ${DY}`} stroke="#334155" strokeWidth="2" />
            <circle cx={X0} cy="64" r="5" fill="#f87171" />
            {/* counter-jib deck with its squares numbered out from the mast */}
            <path d={`M ${X0 - 6.5 * S} ${DY} l ${D} ${-D} h ${6 * S + 22} l ${-D} ${D} Z`} fill="#94a3b8" />
            <rect x={X0 - 6.5 * S} y={DY} width={6 * S + 22} height="24" fill="#475569" stroke="#1e293b" strokeWidth="2" />
            <rect x={X0 - 6.5 * S} y={DY} width={6 * S + 22} height="24" fill="url(#tc-shade)" />
            {Array.from({ length: COLS }, (_, i) => (
              <g key={i} style={{ pointerEvents: 'none' }}>
                <path d={`M ${X0 - (i + 1.5) * S} ${DY} v 24`} stroke="#1e293b" strokeWidth="1.5" />
                <text x={X0 - (i + 1) * S} y={DY + 13} textAnchor="middle" dominantBaseline="middle" fontSize="14" fontWeight="700" fill="#e2e8f0">{i + 1}</text>
              </g>
            ))}
            {/* jib with its squares numbered out from the mast */}
            {lattice(X0 + 22, X0 + 7.6 * S, DY - 14, 30, 'jib')}
            {Array.from({ length: 7 }, (_, i) => (
              <g key={i} style={{ pointerEvents: 'none' }}>
                <rect x={X0 + (i + 1) * S - 11} y={DY - 42} width="22" height="20" rx="4" fill="#f8fafc" stroke="#94a3b8" />
                <text x={X0 + (i + 1) * S} y={DY - 31} textAnchor="middle" dominantBaseline="middle" fontSize="14" fontWeight="700" fill="#1e293b">{i + 1}</text>
              </g>
            ))}
            {/* cab */}
            <path d={`M ${X0 + 24} ${DY + 18} l ${D} ${-D} h 40 v 34 l ${-D} ${D} Z`} fill="#e2e8f0" />
            <rect x={X0 + 24} y={DY + 18} width="40" height="34" rx="3" fill="#f8fafc" stroke="#334155" strokeWidth="2" />
            <rect x={X0 + 34} y={DY + 23} width="26" height="16" rx="2" fill="#0ea5e9" opacity="0.8" />
            {/* trolley on the jib */}
            <rect x={LX - 16} y={DY + 14} width="32" height="10" rx="2" fill="#334155" />
            <circle cx={LX - 9} cy={DY + 14} r="3" fill="#94a3b8" /><circle cx={LX + 9} cy={DY + 14} r="3" fill="#94a3b8" />
            {/* the board's cells, unseen, so plays can aim */}
            <rect {...b.board()} x={X0 - 6.5 * S} y={DY - ROWS * S} width={COLS * S} height={ROWS * S} fill="transparent" />
            {Array.from({ length: COLS * ROWS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return <rect key={i} id={`c${c}-${r}`} x={X0 - 6.5 * S + c * S} y={DY - (r + 1) * S} width={S} height={S} fill="none" style={{ pointerEvents: 'none' }} />; })}
            {b.ghost && <rect x={X0 - 6.5 * S + b.ghost.col * S} y={DY - (b.ghost.row + 1) * S} width={S} height={S} rx="4" fill="none" stroke="#94a3b8" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
            {b.pieces.map((p) => {
              if (b.held && b.held.id === p.id) return null;
              const r = b.rect(p);
              return <g key={p.id} {...b.piece(p.id)}>{block(p.kind, r.x + 2, r.y + 2, r.w - 4, r.h - 4)}</g>;
            })}
          </g>
          {/* cable and hook */}
          <path d={`M ${trolley.x} ${trolley.y} L ${hookPt.x} ${hookPt.y}`} stroke="#1e293b" strokeWidth="2.5" />
          <g style={{ pointerEvents: 'none' }}>
            <rect x={hookPt.x - 9} y={hookPt.y - 14} width="18" height="14" rx="3" fill="#facc15" stroke="#713f12" />
            <path d={`M ${hookPt.x} ${hookPt.y} v 6 a 6 6 0 1 1 -6 6`} stroke="#334155" strokeWidth="3" fill="none" />
          </g>
          {loadPic()}
        <g id="lift" onClick={busy ? undefined : lift} style={{ cursor: busy ? 'default' : 'pointer' }} opacity={busy ? 0.5 : 1}>
          <rect x={520} y={22} width={140} height={46} rx="12" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <text x={590} y={52} textAnchor="middle" fontSize="18" fill="#e2e8f0">Lift</text>
        </g>
        {/* the yard of concrete blocks */}
        <rect x={20} y={GY + 22} width={W - 40} height={H - GY - 32} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {binKinds.map((k, i) => {
          const x = 70 + i * 130, y = GY + 38, n = b.left(k);
          return <g key={k} {...b.bin(k)}>
            <rect x={x - 30} y={GY + 26} width={100} height={H - GY - 40} fill="transparent" />
            {b.picked === k && <rect x={x - 6} y={y - 12} width={52} height={52} rx="8" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="6 5" />}
            <g opacity={n > 0 ? 1 : 0.3}>{block(k, x, y, 40, 40)}</g>
            <text x={x + 20} y={H - 32} textAnchor="middle" fontSize="15" fill="#cbd5e1">concrete</text>
            <text x={x + 20} y={H - 14} textAnchor="middle" fontSize="14" fill="#94a3b8">{n === Infinity ? 'plenty' : `${n} left`}</text>
          </g>;
        })}
        {b.held && <g style={{ pointerEvents: 'none' }} opacity="0.9">{block(b.held.kind, b.held.x - b.held.w / 2 + 2, b.held.y - b.held.h / 2 + 2, b.held.w - 4, b.held.h - 4)}</g>}
      </svg>
    </Panel>
  );
}
