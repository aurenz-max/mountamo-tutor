function Display({ params, lumina }) {
  // River Bridge (K-2 engineering design): an open build. The car on the left bank has to get to the house on the right.
  // The child takes blocks from the bin and builds anything that gets it across; many bridges are right. The kit's
  // useBuild (the board and the bin), settleBlocks (a block stays when its middle is over what holds it, so a plank with
  // one end on a bank falls in) and buildTop (where a car can roll, what water is still open) judge what was built.
  // params.gap: river width in squares. params.parts: how many of each block the bin holds (null for no limit).
  // params.boat: how many squares above the water a boat needs to get under (0: no boat).
  const COLS = 14, ROWS = 7, CELL = 44, BX = 32, BY = 44, W = 680, H = 486;
  const gap = Math.max(1, Math.min(8, Number(params.gap) || 2));
  const boat = Math.max(0, Number(params.boat) || 0);
  const BANK = 3, WATER = 2;
  const L = Math.floor((COLS - gap) / 2), river = Array.from({ length: gap }, (_, i) => L + i);
  const ground = Array.from({ length: COLS }, (_, c) => (c >= L && c < L + gap ? 0 : BANK));
  const KINDS = { long: { w: 4, h: 1 }, plank: { w: 2, h: 1 }, small: { w: 1, h: 1 }, tall: { w: 1, h: 2, turn: true } };
  const counts = params.parts || {};
  const parts = {};
  for (const k of Object.keys(KINDS)) if (counts[k] !== 0) parts[k] = Object.assign({}, KINDS[k], counts[k] == null ? {} : { count: counts[k] });
  const svgRef = useRef(null);
  const b = useBuild({ svgRef, board: { x: BX, y: BY, cols: COLS, rows: ROWS, cell: CELL }, parts, ground, settle: (ps) => settleBlocks(ps, { ground, cols: COLS }) });
  const t = buildTop(b.pieces, { ground, cols: COLS });
  const across = t.path(0, COLS - 1, 1);
  const fishWay = river.some((c) => t.open(c, 0, WATER));
  const boatWay = boat === 0 || river.some((c) => t.open(c, 0, WATER + boat));
  const fell = b.pieces.filter((p) => p.fell).length;
  const inWater = b.standing.filter((p) => p.row < WATER && river.some((c) => c >= p.col && c < p.col + p.w)).length;

  useEffect(() => {
    lumina.goal(across && fishWay && boatWay);
    lumina.scene({
      riverWideSquares: gap, blocksStanding: b.standing.length, standingByKind: Object.fromEntries(Object.keys(parts).map((k) => [k, b.standing.filter((p) => p.kind === k).length]).filter((e) => e[1])), blocksFallenIn: fell, blocksStandingInTheWater: inWater,
      riverSquaresWithBlocksInTheWater: river.filter((c) => !t.open(c, 0, WATER)).map((c) => c - L + 1),
      highestBlockSquares: t.height, binLeft: Object.fromEntries(Object.keys(parts).map((k) => [k, parts[k].count == null ? 'plenty' : b.left(k)])),
      ...(boat ? { boatNeedsSquaresAboveWater: boat } : {}),
    });
  }, [b.pieces]);

  // A test drive: the car rolls along the tops until a step is too big, then stops there. The verdict is Check's.
  const [drive, setDrive] = useState(null);
  const raf = useRef(0);
  const go = () => {
    cancelAnimationFrame(raf.current);
    let stop = COLS - 1;
    for (let c = 0; c < COLS - 1; c++) if (Math.abs(t.top[c + 1] - t.top[c]) > 1) { stop = c; break; }
    const t0 = performance.now(), ms = 450 * (stop + 1);
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / ms), x = k * stop;
      setDrive({ x, stop, done: k >= 1, bumped: stop < COLS - 1 });
      if (k < 1) raf.current = requestAnimationFrame(tick);
      else playSound(stop < COLS - 1 ? 'boing' : 'chime');
    };
    playSound('whoosh');
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => { setDrive(null); }, [b.pieces]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const bottom = BY + ROWS * CELL, yOf = (row) => bottom - row * CELL;
  const WOOD = { long: ['#b45309', '#d97706'], plank: ['#a16207', '#ca8a04'], small: ['#9a3412', '#c2410c'], tall: ['#78350f', '#a16207'] };
  const D = 6; // the depth offset of every top face
  const block = (kind, x, y, w, h, extra) => (
    <g {...(extra || {})}>
      <path d={`M ${x} ${y} l ${D} ${-D} h ${w} v ${h} l ${-D} ${D} Z`} fill={WOOD[kind][1]} opacity="0.75" />
      <rect x={x} y={y} width={w} height={h} rx="4" fill={WOOD[kind][0]} stroke="#451a03" strokeWidth="2" />
      <path d={`M ${x + 6} ${y + h / 2} H ${x + w - 6}`} stroke="#fde68a" strokeOpacity="0.25" strokeWidth="3" />
    </g>
  );
  const carCol = drive ? drive.x : 0, carC = Math.min(COLS - 1, Math.round(carCol));
  const carY = yOf(drive ? t.top[Math.min(COLS - 1, Math.floor(carCol + 0.5))] : t.top[0]);
  const binKinds = Object.keys(parts);
  const binX = (i) => 40 + binKinds.slice(0, i).reduce((s, k) => s + parts[k].w * CELL * 0.8 + 46, 0);

  return (
    <Panel title="River Bridge" caption="Drag blocks from the bin onto the river. Drag a block back to the bin to take it off. Tap a tall block to turn it.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...b.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <g transform={`translate(${BX - 12} 12)`} style={{ pointerEvents: 'none' }}><Art.Scene w={COLS * CELL + 24} h={bottom - 12 + 14} place="meadow" ground={bottom - 12 + 14 - 34} life={false} decor={false} clouds={2} sun={false} /></g>
        <rect {...b.board()} x={BX} y={BY} width={COLS * CELL} height={ROWS * CELL} fill="transparent" />
        {/* the water, then the banks over it */}
        <rect x={BX + L * CELL} y={yOf(WATER)} width={gap * CELL} height={WATER * CELL} fill={Art.fill.water} style={{ pointerEvents: 'none' }} />
        <path d={`M ${BX + L * CELL} ${yOf(WATER) + 6} q 11 -6 22 0 t 22 0`} stroke="#bfdbfe" strokeWidth="3" fill="none" opacity="0.7" style={{ pointerEvents: 'none' }} />
        <Drawn x={BX + (L + gap / 2) * CELL - 16} y={yOf(0) - 18} fontSize="38" style={{ pointerEvents: 'none' }}>🐟</Drawn>
        {boat > 0 && <g style={{ pointerEvents: 'none' }}>
          <Drawn x={BX + (L + gap / 2) * CELL} y={yOf(WATER) + 10} textAnchor="middle" fontSize={Math.round(Math.min(CELL * boat * 0.95, gap * CELL * 0.9))}>⛵</Drawn>
        </g>}
        {[0, 1].map((side) => {
          const x0 = side ? BX + (L + gap) * CELL : BX, w = side ? (COLS - L - gap) * CELL : L * CELL;
          return <g key={side} style={{ pointerEvents: 'none' }}>
            <rect x={x0} y={yOf(BANK)} width={w} height={BANK * CELL} fill={Art.fill.soil} />
            <rect x={x0} y={yOf(BANK)} width={w} height="10" rx="3" fill="#2f7d46" />
          </g>;
        })}
        <Drawn x={BX + (COLS - 1) * CELL - 16} y={yOf(BANK) - 9} fontSize="56" style={{ pointerEvents: 'none' }}>🏠</Drawn>
        {/* every board square, unseen, so a play can aim at it */}
        {Array.from({ length: COLS * ROWS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return <rect key={i} id={`c${c}-${r}`} x={BX + c * CELL} y={yOf(r + 1)} width={CELL} height={CELL} fill="none" style={{ pointerEvents: 'none' }} />; })}
        {b.ghost && <rect x={BX + b.ghost.col * CELL} y={yOf(b.ghost.row + b.ghost.h)} width={b.ghost.w * CELL} height={b.ghost.h * CELL} rx="4" fill="none" stroke="#475569" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {b.pieces.map((p) => {
          if (b.held && b.held.id === p.id) return null;
          const r = b.rect(p);
          const tilt = p.fell ? `rotate(${(p.side || 1) * 24} ${r.x + r.w / 2} ${r.y + r.h})` : undefined;
          return <g key={p.id} {...b.piece(p.id)} transform={tilt}>{block(p.kind, r.x, r.y, r.w, r.h)}</g>;
        })}
        {/* the car */}
        <g transform={`translate(${BX + carCol * CELL + CELL / 2}, ${carY})`} style={{ pointerEvents: 'none' }}>
          <g transform={drive && drive.done && drive.bumped ? 'rotate(-12) scale(-1 1)' : 'scale(-1 1)'}><Drawn lift x="-2" y="-7" textAnchor="middle" fontSize="48">🚗</Drawn></g>
        </g>
        <g id="drive" onClick={go} style={{ cursor: 'pointer' }}>
          <rect x={W - 150} y={20} width={118} height={46} rx="12" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <text x={W - 108} y={50} textAnchor="middle" fontSize="18" fill="#e2e8f0">Drive</text><Drawn x={W - 61} y={51} textAnchor="middle" fontSize="28">🚗</Drawn>
        </g>
        {/* the bin */}
        <rect x={20} y={bottom + 18} width={W - 40} height={H - bottom - 30} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {binKinds.map((k, i) => {
          const s = 0.8, w = parts[k].w * CELL * s, h = parts[k].h * CELL * s, x = binX(i), y = bottom + 30 + (2 * CELL * s - h) / 2, n = b.left(k);
          return <g key={k} {...b.bin(k)} opacity={n > 0 ? 1 : 0.3}>
            <rect x={x - 8} y={bottom + 24} width={w + 16} height={2 * CELL * s + 14} fill="transparent" />
            {b.picked === k && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx="8" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="6 5" />}
            {block(k, x, y, w, h)}
            {n !== Infinity && <text x={x + w / 2} y={H - 18} textAnchor="middle" fontSize="15" fill="#cbd5e1">{n} left</text>}
          </g>;
        })}
        {b.held && <g style={{ pointerEvents: 'none' }} opacity="0.9">{block(b.held.kind, b.held.x - b.held.w / 2, b.held.y - b.held.h / 2, b.held.w, b.held.h)}</g>}
      </svg>
    </Panel>
  );
}
