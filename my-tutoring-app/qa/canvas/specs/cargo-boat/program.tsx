function Display({ params, lumina }) {
  // Cargo Boat (grades 2-5 science: floating and sinking, K-2-ETS1 / 3-5-ETS1 engineering): an open build. The child
  // builds a boat in a dry dock from air boxes, wood planks and steel plates, loads the cargo, and Launch floods the dock
  // and sails the boat to the quay. Many boats are right; one rule (real Archimedes, judged in code) decides each one:
  // - The boat is every standing piece joined to the cargo, side by side or one on another.
  // - It pushes aside water: in each row of squares, its hull (air boxes, planks, steel) from its leftmost to its
  //   rightmost hull square, counting empty squares that are closed in by hull below and at both sides (air in a hold),
  //   plus any cargo square outside that hull. A part row counts by the part that is under water.
  // - It settles until the water it pushes aside weighs as much as the whole boat. It SINKS when, with the water only a
  //   quarter square below the top of its lowest side, it still cannot push aside its weight (the water comes over the
  //   side). The lowest side is the lowest top of hull over any column (an open hold's walls, a raft's edge).
  // - It TIPS when the centre of all its weight is not over the middle third of its bottom (the middle-third rule an
  //   engineer uses for anything that rests on a base): the side with too much weight goes under.
  // A square of water weighs 1. An air box weighs 1/4, wood 1/2 and steel 5/4 a square (steel alone sinks); a crate 1,
  // the engine 2 a square, the crane 1 a square. The water fills the dock 4 squares deep; a boat that needs more is aground.
  // params.cargo: the load ({ crate: 2 } or { engine: 1 }). params.parts: how many of each part the yard holds (0: none,
  // absent: plenty). params.fixed: pieces already in the dock that the child cannot move ({ kind, col, row }), e.g. a crane
  // bolted to the left end of a short barge.
  const COLS = 12, ROWS = 8, CELL = 44, BX = 32, BY = 64, W = 680, H = 580, WL = 4, FB = 0.25;
  const KINDS = { hull: { w: 1, h: 1 }, plank: { w: 3, h: 1, turn: true }, steel: { w: 3, h: 1, turn: true }, crate: { w: 1, h: 1 }, engine: { w: 2, h: 1 }, crane: { w: 1, h: 2 }, base: { w: 1, h: 1 } };
  const WEIGHT = { hull: 0.25, base: 0.25, plank: 0.5, steel: 1.25, crate: 1, engine: 2, crane: 1 };
  const HULL = { hull: true, base: true, plank: true, steel: true };
  const NAME = { hull: 'Air box', plank: 'Wood plank', steel: 'Steel plate', crate: 'Crate', engine: 'Engine' };
  const NOTE = { hull: 'hollow, sealed', plank: 'solid wood', steel: 'solid steel', crate: 'cargo', engine: 'cargo' };
  const cargo = params.cargo && typeof params.cargo === 'object' ? params.cargo : { crate: 2 };
  const counts = params.parts || {};
  const fixed = Array.isArray(params.fixed) ? params.fixed : [];
  const parts = {};
  for (const k of ['hull', 'plank', 'steel']) if (counts[k] !== 0) parts[k] = Object.assign({}, KINDS[k], counts[k] == null ? {} : { count: counts[k] });
  for (const k of ['crate', 'engine']) if (cargo[k]) parts[k] = Object.assign({}, KINDS[k], { count: cargo[k] });
  for (const f of fixed) parts[f.kind] = Object.assign({}, KINDS[f.kind] || { w: 1, h: 1 }, { count: 0 });
  const yard = Object.keys(parts).filter((k) => NAME[k]);
  const isFixed = (p) => p.kind === 'crane' || p.kind === 'base';
  const cargoTotal = Object.values(cargo).reduce((s, n) => s + (Number(n) || 0), 0);

  const svgRef = useRef(null);
  const b = useBuild({ svgRef, board: { x: BX, y: BY, cols: COLS, rows: ROWS, cell: CELL }, parts, ground: 0, start: fixed.map((f) => ({ kind: f.kind, col: f.col, row: f.row || 0 })), settle: (ps) => settleBlocks(ps, { ground: 0, cols: COLS }) });
  const up = b.standing;

  // Boats: standing pieces that touch, side by side or one on another, are bolted into one boat.
  const touch = (a, q) => (a.col < q.col + q.w && q.col < a.col + a.w && (a.row + a.h === q.row || q.row + q.h === a.row))
    || (a.row < q.row + q.h && q.row < a.row + a.h && (a.col + a.w === q.col || q.col + q.w === a.col));
  const boats = [];
  { const seen = new Set();
    for (const p of up) {
      if (seen.has(p.id)) continue;
      const g = [p], st = [p]; seen.add(p.id);
      while (st.length) { const x = st.pop(); for (const q of up) if (!seen.has(q.id) && touch(x, q)) { seen.add(q.id); g.push(q); st.push(q); } }
      boats.push(g);
    } }

  // The float rule (see the top): what one boat does when the dock fills.
  const judge = (g) => {
    const cell = new Map();
    for (const p of g) for (let c = p.col; c < p.col + p.w; c++) for (let r = p.row; r < p.row + p.h; r++) cell.set(c + ',' + r, p.kind);
    let weight = 0, moment = 0;
    for (const [key, k] of cell) { const c = +key.split(',')[0]; weight += WEIGHT[k]; moment += WEIGHT[k] * (c + 0.5); }
    const bot = Math.min(...g.map((p) => p.row)), top = Math.max(...g.map((p) => p.row + p.h));
    const hull = new Set(), width = [];
    let air = 0;
    for (let r = bot; r < top; r++) {
      const hx = [...cell].filter(([s, k]) => HULL[k] && +s.split(',')[1] === r).map(([s]) => +s.split(',')[0]);
      let n = 0;
      if (hx.length) for (let c = Math.min(...hx); c <= Math.max(...hx); c++) {
        const k = cell.get(c + ',' + r);
        if (HULL[k] || (r > bot && hull.has(c + ',' + (r - 1)))) { hull.add(c + ',' + r); n++; if (!k) air++; }
      }
      for (const [s, k] of cell) if (+s.split(',')[1] === r && !HULL[k] && !hull.has(s)) n++;
      width.push(n);
    }
    let rim = 0;
    if (hull.size) {
      rim = 99;
      for (const c of new Set([...hull].map((s) => +s.split(',')[0]))) { let r = bot; while (!hull.has(c + ',' + r)) r++; while (hull.has(c + ',' + r)) r++; rim = Math.min(rim, r - bot); }
    }
    const pushed = (d) => width.reduce((s, w, r) => s + w * Math.max(0, Math.min(1, d - r)), 0);
    let draft = null;
    for (let d = 0; d <= rim + 1e-9; d += 0.01) if (pushed(d) >= weight) { draft = d; break; }
    const sinks = draft === null || draft > rim - FB, aground = !sinks && draft >= WL;
    const base = [...cell.keys()].map((s) => s.split(',').map(Number)).filter((x) => x[1] === bot).map((x) => x[0]);
    const L = Math.min(...base), R = Math.max(...base) + 1, xg = moment / weight;
    const tipSide = xg < L + (R - L) / 3 ? -1 : xg > R - (R - L) / 3 ? 1 : 0;
    return { weight, draft, sinks, aground, tipSide, L, R, air, top: top - bot, ok: !sinks && !aground && tipSide === 0 };
  };
  const isCargo = (p) => p.kind === 'crate' || p.kind === 'engine';
  const cargoIn = (g) => g.filter(isCargo).length;
  const main = boats.slice().sort((a, c) => cargoIn(c) - cargoIn(a))[0] || null;
  const mainJ = main && cargoIn(main) ? judge(main) : null;
  const met = !!mainJ && cargoIn(main) === cargoTotal && mainJ.ok;

  useEffect(() => {
    lumina.goal(met);
    const kindsOf = (g) => Object.fromEntries(Object.keys(KINDS).map((k) => [k, g.filter((p) => p.kind === k).length]).filter((e) => e[1]));
    lumina.scene({
      cargoToLoad: cargo,
      separateBoatsInTheDock: boats.length,
      boatWithTheCargo: mainJ ? {
        pieces: kindsOf(main), bottomWidthSquares: mainJ.R - mainJ.L, heightSquares: mainJ.top,
        emptySquaresClosedInsideTheHull: mainJ.air,
        cargoSquaresFromTheLeftEnd: main.filter(isCargo).map((p) => p.col - mainJ.L + 1).sort((a, c) => a - c),
        ...(fixed.length ? { craneSquareFromTheLeftEnd: main.filter((p) => p.kind === 'crane').map((p) => p.col - mainJ.L + 1) } : {}),
      } : 'no cargo loaded yet',
      cargoNotOnThatBoat: cargoTotal - (main ? cargoIn(main) : 0),
      ...(fixed.length ? { fixedInTheDock: 'a crane on a short barge at the left end' } : {}),
      piecesFallen: b.pieces.filter((p) => p.fell).length,
      yardLeft: Object.fromEntries(yard.map((k) => [k, parts[k].count == null ? 'plenty' : b.left(k)])),
    });
  }, [b.pieces]);

  // Launch: the sea gate opens and the dock fills. Each boat lifts as the water passes its draft, or stays on the floor
  // with water over its sides; a boat that tips rolls over on its heavy side; the cargo boat that floats level sails
  // to the quay. The same judge() runs the picture, so the test never disagrees with Check.
  const [run, setRun] = useState(null);
  const raf = useRef(0);
  const FILL = 1600, ROLL = 1100, SAIL = 1900;
  const launch = () => {
    cancelAnimationFrame(raf.current);
    const t0 = performance.now();
    let rolled = false;
    const tick = (now) => {
      const e = now - t0;
      setRun({ e });
      if (!rolled && e > FILL + 200 && boats.some((g) => { const j = judge(g); return !j.sinks && !j.aground && j.tipSide; })) { rolled = true; playSound('boing'); }
      if (e < FILL + Math.max(ROLL, SAIL) + 200) raf.current = requestAnimationFrame(tick);
      else setRun({ e, done: true });
    };
    playSound('splash');
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => { setRun(null); }, [b.pieces]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const bottom = BY + ROWS * CELL, yOf = (row) => bottom - row * CELL, D = 7;
  const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
  const water = run ? WL * ease(run.e / FILL) : 0;
  const QX = BX + COLS * CELL + 18;
  // Where each boat is drawn during the test: lifted by the water, rolled over, or sailed to the quay.
  const poseOf = (g) => {
    if (!run) return null;
    const j = judge(g), k2 = run.e - FILL;
    if (j.sinks || j.aground) return { dx: 0, lift: 0, rot: 0 };
    const lift = Math.max(0, water - j.draft) * CELL;
    if (j.tipSide) {
      // it heels over onto its heavy side about its middle at the water line, and the heavy end goes under
      const k = ease(k2 / ROLL);
      return { dx: 0, lift: lift * (1 - 0.5 * k), rot: j.tipSide * 30 * k, px: BX + (j.L + j.R) / 2 * CELL, py: yOf(water) };
    }
    const sail = g === main && cargoIn(g) ? ease(k2 / SAIL) * Math.max(0, QX - 14 - (BX + Math.max(...g.map((p) => p.col + p.w)) * CELL + D)) : 0;
    const bob = k2 > 0 ? Math.sin(k2 / 260) * 2 : 0;
    return { dx: sail, lift: lift + bob, rot: 0 };
  };
  const poseById = {};
  if (run) for (const g of boats) { const p = poseOf(g); for (const q of g) poseById[q.id] = p; }

  const LOOK = {
    hull: ['#c2410c', '#fb923c', '#fed7aa'], base: ['#c2410c', '#fb923c', '#fed7aa'], plank: ['#a16207', '#ca8a04', '#fde68a'],
    steel: ['#475569', '#94a3b8', '#e2e8f0'], crate: ['#92400e', '#b45309', '#fcd34d'], engine: ['#1f2937', '#4b5563', '#9ca3af'], crane: ['#ca8a04', '#facc15', '#fef08a'],
  };
  const piece = (kind, x, y, w, h) => (
    <g>
      <path d={`M ${x} ${y} l ${D} ${-D} h ${w} v ${h} l ${-D} ${D} Z`} fill={LOOK[kind][1]} opacity="0.85" />
      {kind === 'crane'
        ? <g>
            <rect x={x + w * 0.2} y={y} width={w * 0.6} height={h} fill={LOOK.crane[0]} stroke="#422006" strokeWidth="2" />
            {Array.from({ length: Math.max(1, Math.round(h / 22)) }, (_, i) => <path key={i} d={`M ${x + w * 0.2} ${y + i * 22} l ${w * 0.6} 22 M ${x + w * 0.8} ${y + i * 22} l ${-w * 0.6} 22`} stroke="#422006" strokeWidth="1.5" />)}
            <path d={`M ${x + w * 0.5} ${y + 4} L ${x + w * 1.9} ${y - 18}`} stroke={LOOK.crane[0]} strokeWidth="6" strokeLinecap="round" />
            <path d={`M ${x + w * 1.85} ${y - 16} V ${y + 10}`} stroke="#e2e8f0" strokeWidth="1.5" />
            <path d={`M ${x + w * 1.85} ${y + 10} q 0 7 -6 5`} stroke="#e2e8f0" strokeWidth="2.5" fill="none" />
            <rect x={x} y={y + h - 8} width={w} height={8} fill="#422006" />
          </g>
        : <rect x={x} y={y} width={w} height={h} rx={kind === 'hull' || kind === 'base' ? 6 : 3} fill={LOOK[kind][0]} stroke="#1c1917" strokeWidth="2" />}
      {kind !== 'crane' && <rect x={x} y={y} width={w} height={h} rx="3" fill="url(#cb-shade)" />}
      {(kind === 'hull' || kind === 'base') && <g>
        <path d={`M ${x + 4} ${y + h * 0.5} H ${x + w - 4}`} stroke="#fff" strokeOpacity="0.7" strokeWidth="4" />
        {[0.2, 0.8].map((f) => <circle key={f} cx={x + w * f} cy={y + 6} r="2" fill="#7c2d12" />)}
        {[0.2, 0.8].map((f) => <circle key={'b' + f} cx={x + w * f} cy={y + h - 6} r="2" fill="#7c2d12" />)}
      </g>}
      {kind === 'plank' && (w >= h
        ? <path d={`M ${x + 6} ${y + h * 0.35} H ${x + w - 10} M ${x + 14} ${y + h * 0.7} H ${x + w - 6}`} stroke={LOOK.plank[2]} strokeOpacity="0.35" strokeWidth="2.5" />
        : <path d={`M ${x + w * 0.35} ${y + 6} V ${y + h - 10} M ${x + w * 0.7} ${y + 14} V ${y + h - 6}`} stroke={LOOK.plank[2]} strokeOpacity="0.35" strokeWidth="2.5" />)}
      {kind === 'steel' && <g>
        {(w >= h ? Array.from({ length: Math.round(w / 22) }, (_, i) => [x + 11 + i * 22, y + h / 2]) : Array.from({ length: Math.round(h / 22) }, (_, i) => [x + w / 2, y + 11 + i * 22])).map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="2.2" fill={LOOK.steel[2]} opacity="0.7" />)}
        {(w >= h ? Array.from({ length: Math.max(0, Math.round(w / CELL) - 1) }, (_, i) => `M ${x + (i + 1) * w / Math.round(w / CELL)} ${y + 2} V ${y + h - 2}`) : Array.from({ length: Math.max(0, Math.round(h / CELL) - 1) }, (_, i) => `M ${x + 2} ${y + (i + 1) * h / Math.round(h / CELL)} H ${x + w - 2}`)).map((d, i) => <path key={i} d={d} stroke="#1e293b" strokeWidth="1.5" />)}
      </g>}
      {kind === 'crate' && <path d={`M ${x + 4} ${y + 4} L ${x + w - 4} ${y + h - 4} M ${x + w - 4} ${y + 4} L ${x + 4} ${y + h - 4}`} stroke={LOOK.crate[2]} strokeOpacity="0.55" strokeWidth="3" />}
      {kind === 'engine' && <g>
        {Array.from({ length: Math.max(2, Math.round(w / 12)) }, (_, i) => <path key={i} d={`M ${x + 8 + i * 10} ${y + 8} V ${y + h - 8}`} stroke={LOOK.engine[2]} strokeOpacity="0.6" strokeWidth="2" />)}
        <rect x={x + w - 16} y={y - 14} width={8} height={14} fill="#374151" stroke="#111827" strokeWidth="1.5" />
        <circle cx={x + w - 12} cy={y - 20} r="4" fill="#cbd5e1" opacity="0.5" />
      </g>}
    </g>
  );
  const binX = (i) => 40 + yard.slice(0, i).reduce((s, k) => s + Math.max(parts[k].w * CELL * 0.75, 70) + 34, 0);
  const rippleTop = (y, x0, x1, ph) => { let d = `M ${x0} ${y}`; for (let x = x0; x < x1; x += 22) d += ` q 5.5 ${-4 + ph} 11 0 t 11 0`; return d; };

  return (
    <Panel title="Cargo Boat" caption="Drag parts into the dock to build. Tap a plank or plate to stand it up. Drag a piece out to give it back. Launch floods the dock.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...b.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="cb-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
          <linearGradient id="cb-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.2" /><stop offset="1" stopColor="#000" stopOpacity="0.25" /></linearGradient>
          <linearGradient id="cb-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38bdf8" stopOpacity="0.8" /><stop offset="1" stopColor="#1e3a8a" stopOpacity="0.92" /></linearGradient>
          <clipPath id="cb-clip"><rect x={BX - 18} y={12} width={W - BX + 4} height={bottom - 12 + 20} rx="14" /></clipPath>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x={BX - 18} y={12} width={W - BX + 4} height={bottom - 12 + 20} rx="14" fill="url(#cb-sky)" />
        <path d={`M ${BX - 18} ${yOf(WL) - 40} q 110 -40 220 -6 t 230 -14 t 190 8 V ${yOf(WL)} H ${BX - 18} Z`} fill="#94a3b8" opacity="0.3" style={{ pointerEvents: 'none' }} />
        {/* the dry dock: concrete walls and floor; the sea waits behind the gate on the right */}
        <g style={{ pointerEvents: 'none' }}>
          <rect x={BX - 18} y={yOf(WL + 0.6)} width={18} height={(WL + 0.6) * CELL + 20} fill="#78716c" />
          <rect x={BX - 18} y={bottom} width={COLS * CELL + 18} height={20} fill="#78716c" />
          <rect x={BX - 18} y={bottom} width={COLS * CELL + 18} height={4} fill="#a8a29e" />
          <rect x={QX - 18} y={yOf(WL) - 6} width={W - QX + 4 + 18} height={WL * CELL + 26} fill="url(#cb-sea)" clipPath="url(#cb-clip)" />
          <path d={rippleTop(yOf(WL) - 6, QX - 18, W - 14, run ? Math.sin(run.e / 200) * 2 : 0)} stroke="#e0f2fe" strokeWidth="2.5" fill="none" opacity="0.8" />
          <rect x={QX + 10} y={yOf(WL + 1)} width={W - QX - 24} height={CELL + 2} fill="#a8a29e" />
          <path d={`M ${QX + 10} ${yOf(WL + 1)} l ${D} ${-D} H ${W - 14 + D} v ${CELL + 2} l ${-D} ${D}`} fill="#d6d3d1" />
          <rect x={QX + 10} y={yOf(WL + 1)} width={W - QX - 24} height={CELL + 2} fill="url(#cb-shade)" />
          <rect x={QX + 26} y={yOf(WL + 1) - 14} width={12} height={14} rx="4" fill="#1f2937" />
          <Drawn thing="crane-truck" x={QX + 46} y={yOf(WL + 1) - 8} fontSize="44" />
          <text x={QX + 18} y={yOf(WL + 1) + 30} fontSize="15" fill="#1c1917">Quay</text>
          {(() => { const full = (WL + 0.6) * CELL, drop = run ? ease(run.e / 500) * full : 0; return <rect x={QX - 18} y={yOf(WL + 0.6) + drop} width={12} height={full - drop} fill="#57534e" stroke="#292524" strokeWidth="2" />; })()}
        </g>
        <rect {...b.board()} x={BX} y={BY} width={COLS * CELL} height={ROWS * CELL} fill="transparent" />
        {/* where the water comes up to when the dock is flooded */}
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M ${BX} ${yOf(WL)} H ${BX + COLS * CELL}`} stroke="#7dd3fc" strokeWidth="2.5" strokeDasharray="10 7" opacity="0.8" />
          <text x={BX + 6} y={yOf(WL) - 8} fontSize="15" fill="#bae6fd">water line</text>
        </g>
        {Array.from({ length: COLS * ROWS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return <rect key={i} id={`c${c}-${r}`} x={BX + c * CELL} y={yOf(r + 1)} width={CELL} height={CELL} fill="none" style={{ pointerEvents: 'none' }} />; })}
        {/* soft shadow on the floor under each boat */}
        {boats.map((g, i) => { const L = Math.min(...g.map((p) => p.col)), R = Math.max(...g.map((p) => p.col + p.w)); return <ellipse key={i} cx={BX + (L + R) / 2 * CELL} cy={bottom + 3} rx={(R - L) * CELL / 2 + 6} ry="5" fill="#000" opacity={run && water > 0.3 ? 0.06 : 0.18} style={{ pointerEvents: 'none' }} />; })}
        {b.ghost && <rect x={BX + b.ghost.col * CELL} y={yOf(b.ghost.row + b.ghost.h)} width={b.ghost.w * CELL} height={b.ghost.h * CELL} rx="4" fill="none" stroke="#94a3b8" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {b.pieces.map((p) => {
          if (b.held && b.held.id === p.id) return null;
          const r = b.rect(p), pose = poseById[p.id];
          let tf;
          if (p.fell) tf = `rotate(${(p.side || 1) * 24} ${r.x + r.w / 2} ${r.y + r.h})`;
          else if (pose) tf = `translate(${pose.dx} ${-pose.lift})` + (pose.rot ? ` rotate(${pose.rot} ${pose.px} ${pose.py + pose.lift})` : '');
          const grab = isFixed(p) ? { id: p.id } : b.piece(p.id);
          return <g key={p.id} {...grab} transform={tf}>{piece(p.kind, r.x, r.y, r.w, r.h)}</g>;
        })}
        {/* the water in the dock, over the boats, see-through */}
        {run && water > 0 && <g style={{ pointerEvents: 'none' }}>
          <rect x={BX} y={yOf(water)} width={COLS * CELL} height={water * CELL} fill="url(#cb-sea)" opacity="0.55" />
          <path d={rippleTop(yOf(water), BX, BX + COLS * CELL, Math.sin(run.e / 200) * 2)} stroke="#e0f2fe" strokeWidth="2.5" fill="none" opacity="0.85" />
        </g>}
        <g id="launch" onClick={launch} style={{ cursor: 'pointer' }}>
          <rect x={W / 2 - 74} y={18} width={148} height={46} rx="12" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <text x={W / 2 - 16} y={48} textAnchor="middle" fontSize="18" fill="#e2e8f0">Launch</text><Drawn x={W / 2 + 40} y={48} textAnchor="middle" fontSize="28">🌊</Drawn>
        </g>
        {/* the yard */}
        <rect x={20} y={bottom + 30} width={W - 40} height={H - bottom - 40} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {yard.map((k, i) => {
          const s = 0.75, w = parts[k].w * CELL * s, h = parts[k].h * CELL * s, slot = Math.max(w, 70), x = binX(i) + (slot - w) / 2, y = bottom + 52, n = b.left(k);
          return <g key={k} {...b.bin(k)} opacity={n > 0 ? 1 : 0.3}>
            <rect x={binX(i) - 8} y={bottom + 34} width={slot + 16} height={H - bottom - 48} fill="transparent" />
            {b.picked === k && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx="8" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="6 5" />}
            {piece(k, x, y, w, h)}
            <text x={binX(i) + slot / 2} y={H - 52} textAnchor="middle" fontSize="15" fill="#cbd5e1">{NAME[k]}</text>
            <text x={binX(i) + slot / 2} y={H - 32} textAnchor="middle" fontSize="14" fill="#94a3b8">{NOTE[k]}</text>
            <text x={binX(i) + slot / 2} y={H - 14} textAnchor="middle" fontSize="14" fill="#94a3b8">{n === Infinity ? 'plenty' : `${n} left`}</text>
          </g>;
        })}
        {b.held && <g style={{ pointerEvents: 'none' }} opacity="0.9">{piece(b.held.kind, b.held.x - b.held.w / 2, b.held.y - b.held.h / 2, b.held.w, b.held.h)}</g>}
      </svg>
    </Panel>
  );
}
