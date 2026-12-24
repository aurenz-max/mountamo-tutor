function Display({ params, lumina }) {
  // One site seen from the side. The ground is a row of 8 tiles. Loads sit on fixed tiles; a pond or mud tile cannot be
  // parked on. The child drags the digger along the ground and it snaps to a tile. An arm is drawn from the digger's
  // pivot to each load's hook, so the reach is seen as the arm's length. A load lifts when weight x tiles between the
  // digger and the load is at most the arm's strength: the farther out the load hangs, the harder it is to lift.
  // params.loads: [{ kind: 'boulder' | 'rock' | 'crate', tile }]. params.blocked: [{ tile, kind: 'pond' | 'mud' }].
  // params.start: the tile the digger starts on. params.testLift: a tap on the digger tries the lift.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  // A steel box beam of a digger's arm along a path.
  const beam = (d, w, key) => (
    <g key={key} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }}>
      <path d={d} stroke="#ffd766" strokeOpacity="0.14" strokeWidth={w + 11} /><path d={d} stroke="#ffdf87" strokeWidth={w + 3.4} />
      <path d={d} stroke="#b87409" strokeWidth={w} /><path d={d} stroke="#e9a920" strokeWidth={w * 0.62} transform={`translate(0 ${-w * 0.14})`} />
      <path d={d} stroke="#ffe08a" strokeOpacity="0.75" strokeWidth={Math.max(1, w * 0.13)} transform={`translate(0 ${-w * 0.27})`} />
    </g>
  );
  const pin = (x, y, r) => <g style={{ pointerEvents: 'none' }}><circle cx={x} cy={y} r={r} fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth={Math.max(1.4, r * 0.18)} /><circle cx={x} cy={y} r={r * 0.42} fill="#1e293b" /></g>;
  // A digger's body facing right, standing on y = G with its middle at x: steel tracks, engine house, cab. s scales it.
  const digger = (x, G, s = 1) => (
    <g transform={`translate(${x} ${G}) scale(${s})`}>
      <rect x="-37" y="-20" width="74" height="20" rx="10" fill="#141b2b" stroke="#8ea3c7" strokeWidth="1.8" />
      <rect x="-37" y="-20" width="74" height="20" rx="10" fill="none" stroke="#475a7d" strokeWidth="3.4" strokeDasharray="4 3" />
      {[-26, 26].map(k => <g key={k}><circle cx={k} cy="-10" r="6.6" fill={Art.fill.metal} stroke="#cbd5e1" strokeWidth="1" /><circle cx={k} cy="-10" r="2.4" fill="#1e293b" /></g>)}
      {[-13, 0, 13].map(k => <circle key={k} cx={k} cy="-7" r="3.6" fill="#64748b" stroke="#cbd5e1" strokeWidth="0.8" />)}
      <rect x="-13" y="-25" width="26" height="6" rx="2" fill="#33415c" stroke="#8ea3c7" strokeWidth="1" />
      {paint('#d98a10', <path d="M -40 -28 V -44 Q -40 -51 -32 -51 H 2 V -24 H -34 Q -40 -24 -40 -28 Z" />)}
      <path d="M -40 -31 V -42 H -33 V -24 H -35 Q -40 -25 -40 -31 Z" fill="#33415c" stroke="#8ea3c7" strokeWidth="1" />
      {[0, 1, 2, 3].map(k => <path key={k} d={`M -26 ${-44 + k * 4} H -10`} stroke="#5b3706" strokeWidth="1.8" strokeLinecap="round" />)}
      {paint('#e9a21a', <path d="M 0 -24 V -56 Q 0 -61 5 -61 H 20 Q 24 -61 25.5 -57 L 33 -38 V -24 Z" />)}
      <path d="M 5 -38 V -56 H 19 Q 21 -56 22 -54 L 28 -38 Z" fill="#17466b" stroke="#a5dcff" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M 7 -40 L 13 -55 H 17 L 11 -40 Z" fill="#e0f2fe" opacity="0.45" />
      <path d="M 14 -36 V -26" stroke="#5b3706" strokeWidth="1.4" /><circle cx="30" cy="-32" r="2.4" fill="#fff3b0" />
    </g>
  );
  // The place outdoors at night: sky, far hills, ground line at G. The parts below G are drawn over it.
  const night = (w, h, G) => (
    <g style={{ pointerEvents: 'none' }}>
      <Art.Sky w={w} h={h} time="night" /><Art.Stars w={w} h={G - 50} n={24} seed={5} dots />
      <Art.Hills y={G - 50} w={w} h={h} color="#152247" amp={26} n={3} /><Art.Hills y={G - 22} w={w} h={h} color="#102a3c" amp={20} n={4} />
      <rect y={G - 1} width={w} height={h - G + 1} fill="#0c2320" />
    </g>
  );
  // Ground cut open: dark earth with stones in it, and grass along the top.
  const earth = (x, y, w, h, o = {}) => (
    <g style={{ pointerEvents: 'none' }}>
      <rect x={x} y={y} width={w} height={h} fill={o.color || '#3c281b'} /><rect x={x} y={y} width={w} height={h} fill={Art.fill.shade} opacity="0.7" />
      {Array.from({ length: Math.floor((w * h) / 2600) }, (_, i) => { const hash = k => { const v = Math.sin((i + 1) * k + x) * 43758.5; return v - Math.floor(v); }, px = x + 9 + hash(12.98) * (w - 20), py = y + 15 + hash(78.23) * Math.max(1, h - 22), r = 2 + hash(37.7) * 3; return <path key={i} d={`M ${px - r} ${py} l ${r * 0.7} ${-r * 0.8} h ${r * 0.8} l ${r * 0.8} ${r * 0.8} l ${-r * 0.6} ${r * 0.7} h ${-r} Z`} fill={o.stone || '#6b5a4c'} stroke={Art.line(o.stone || '#6b5a4c')} strokeOpacity="0.45" strokeWidth="0.8" />; })}
      {o.grass === false ? null : <g><path d={`M ${x} ${y} H ${x + w} V ${y + 6} ${Array.from({ length: Math.floor(w / 9) }, (_, i) => `L ${x + w - i * 9 - 4.5} ${y + (i % 3 ? 9 : 12)} L ${x + w - i * 9 - 9} ${y + 6}`).join(' ')} L ${x} ${y + 6} Z`} fill="#22733f" /><path d={`M ${x} ${y} H ${x + w}`} stroke="#7be38f" strokeWidth="2" /></g>}
    </g>
  );
  // A wooden crate: planks, a frame round them, a brace and nails.
  const crate = (x, y, w, h, key) => { const t = Math.min(w, h) * 0.14; return (
    <g key={key} style={{ pointerEvents: 'none' }}>
      <rect x={x} y={y} width={w} height={h} rx={t * 0.4} fill="#7a4317" stroke="#f0b574" strokeWidth={Math.max(1.4, w * 0.03)} />
      {[0.25, 0.5, 0.75].map(f => <path key={f} d={`M ${x + t} ${y + h * f} H ${x + w - t}`} stroke="#43210a" strokeWidth={Math.max(1, h * 0.025)} />)}
      <path d={`M ${x + t} ${y + h - t} L ${x + w - t} ${y + t}`} stroke="#43210a" strokeWidth={t * 1.25} /><path d={`M ${x + t} ${y + h - t} L ${x + w - t} ${y + t}`} stroke="#b06a2c" strokeWidth={t * 0.9} />
      <rect x={x + t / 2} y={y + t / 2} width={w - t} height={h - t} fill="none" stroke="#b06a2c" strokeWidth={t} />
      <rect x={x + t} y={y + t} width={w - 2 * t} height={h - 2 * t} fill="none" stroke="#43210a" strokeWidth={Math.max(0.8, w * 0.015)} />
      <rect x={x} y={y} width={w} height={h} rx={t * 0.4} fill={Art.fill.shade} />
      {w > 26 ? [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => <circle key={a + '-' + b} cx={x + t / 2 + a * (w - t)} cy={y + t / 2 + b * (h - t)} r={t * 0.17} fill="#f3d9b8" />) : null}
    </g>
  ); };
  // A boulder of radius s sitting on (x, y), with flat faces.
  const boulder = (x, y, s, key) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${s / 30})`} style={{ pointerEvents: 'none' }}>
      <path d="M -26 0 L -31 -18 L -23 -42 L -5 -59 L 14 -57 L 28 -38 L 31 -16 L 24 0 Z" fill="#66718a" stroke="#d5deee" strokeWidth={48 / s} strokeLinejoin="round" />
      <path d="M -23 -42 L -5 -59 L 14 -57 L 6 -36 L -12 -30 Z" fill="#a7b2c8" /><path d="M -31 -18 L -23 -42 L -12 -30 L -15 -8 L -26 0 Z" fill="#7d889f" />
      <path d="M 14 -57 L 28 -38 L 31 -16 L 12 -14 L 6 -36 Z" fill="#566078" /><path d="M -15 -8 L 12 -14 L 31 -16 L 24 0 H -26 Z" fill="#434c62" />
    </g>
  );

  const STRENGTH = 12, TILES = 8;
  const LOADS = {
    boulder: { weight: 6, name: 'a big boulder', size: 34 },
    rock: { weight: 4, name: 'a middle-size rock', size: 24 },
    crate: { weight: 2, name: 'a small crate', size: 16 },
  };
  const BLOCKS = { pond: 'pond', mud: 'mud' };

  const loads = (Array.isArray(params.loads) && params.loads.length ? params.loads : [{ kind: 'rock', tile: 8 }])
    .slice(0, 2)
    .map(l => ({ kind: l && LOADS[l.kind] ? l.kind : 'rock', tile: Math.max(1, Math.min(TILES, Number(l && l.tile) || TILES)) }));
  const blocked = (Array.isArray(params.blocked) ? params.blocked : [])
    .map(b => ({ tile: Number(b && b.tile) || 0, kind: b && BLOCKS[b.kind] ? b.kind : 'pond' }))
    .filter(b => b.tile >= 1 && b.tile <= TILES);
  const testLift = params.testLift === true;
  const free = n => n >= 1 && n <= TILES && !loads.some(l => l.tile === n) && !blocked.some(b => b.tile === n);
  const startTile = free(Number(params.start)) ? Number(params.start) : [1, 2, 3, 4, 5, 6, 7, 8].find(free) || 1;

  const [tile, setTile] = useState(startTile);
  const [drag, setDrag] = useState(null); // { x } while the digger is being dragged
  const dragRef = useRef(null); // { sx, moved }
  const [tryN, setTryN] = useState(0); // how many try lifts since the digger last moved
  const [t, setT] = useState(0); // 0..1, how far the current try lift has run
  const svgRef = useRef(null);

  const dist = l => Math.max(1, Math.abs(l.tile - tile));
  const lifts = l => LOADS[l.kind].weight * dist(l) <= STRENGTH;
  const goalMet = loads.every(lifts);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      diggerOnTile: tile,
      loads: loads.map(l => ({ load: LOADS[l.kind].name, onTile: l.tile, tilesFromDigger: dist(l) })),
      cannotParkOn: blocked.map(b => ({ tile: b.tile, what: BLOCKS[b.kind] })),
      tryLift: testLift ? 'tapping the digger makes the arm try to lift' : 'no try lift',
    });
  }, [goalMet, tile]);

  useEffect(() => {
    if (!tryN) return;
    let raf, start;
    const step = ts => {
      if (start === undefined) start = ts;
      const k = Math.min(1, (ts - start) / 900);
      setT(k);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [tryN]);

  // ---------- layout ----------
  const W = 680, H = 292, TW = 80, X0 = 20, GROUND = 210, PIVOT_Y = 78;
  const tileX = n => X0 + TW * (n - 0.5);
  const diggerX = drag && drag.x !== undefined ? drag.x : tileX(tile);

  const onDown = e => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = svgRef.current ? svgPoint(svgRef.current, e) : { x: 0, y: 0 };
    dragRef.current = { sx: pt.x, moved: false };
    setDrag({});
  };
  const onMove = e => {
    const d = dragRef.current;
    if (!d || !svgRef.current) return;
    const pt = svgPoint(svgRef.current, e);
    if (Math.abs(pt.x - d.sx) > 6) d.moved = true;
    if (d.moved) {
      if (tryN) { setTryN(0); setT(0); }
      setDrag({ x: Math.max(X0 + 40, Math.min(W - X0 - 40, pt.x)) });
    }
  };
  const onUp = e => {
    const d = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!d || !svgRef.current) return;
    if (!d.moved) {
      if (testLift) { setT(0); setTryN(n => n + 1); }
      return;
    }
    const pt = svgPoint(svgRef.current, e);
    const n = Math.max(1, Math.min(TILES, Math.floor((pt.x - X0) / TW) + 1));
    if (free(n)) setTile(n); // a drop on a load, the pond or the mud sends the digger back
  };

  // ---------- pictures ----------
  const ease = 1 - (1 - t) * (1 - t);
  const shown = tryN > 0 && !drag;
  const rise = l => (shown && lifts(l) ? 46 * ease : 0);
  const sag = l => (shown && !lifts(l) ? 26 * ease : 0);
  const hookAt = l => ({ x: tileX(l.tile), y: GROUND - LOADS[l.kind].size * 2 - 8 - rise(l) });

  const loadPic = (l, i) => {
    const s = LOADS[l.kind].size, x = tileX(l.tile), y = GROUND - rise(l);
    return (
      <g key={`load-${i}`} transform={`translate(${x}, ${y})`}>
        {l.kind === 'crate' ? crate(-s, -s * 2, s * 2, s * 2) : boulder(0, 0, s)}
        <circle cx="0" cy={-s * 2 - 6} r="6" fill="none" stroke="#e2e8f0" strokeWidth="3" />
      </g>
    );
  };

  const armPic = (l, i) => {
    const h = hookAt(l), px = diggerX, py = PIVOT_Y;
    const mx = (px + h.x) / 2, my = (py + h.y) / 2 + sag(l) * 2;
    return (
      <g key={`arm-${i}`} style={{ pointerEvents: 'none' }}>
        {beam(`M ${px} ${py} Q ${mx} ${my} ${h.x} ${h.y}`, 9)}
        <circle cx={h.x} cy={h.y} r="5" fill="#e2e8f0" />
      </g>
    );
  };

  const tilePic = n => {
    const b = blocked.find(k => k.tile === n);
    const x = X0 + TW * (n - 1);
    return (
      <g key={n}>
        {b ? <rect x={x} y={GROUND} width={TW} height="62" fill={b.kind === 'pond' ? '#0f3f73' : '#2a190d'} /> : earth(x, GROUND, TW, 62)}
        {b && <rect x={x} y={GROUND} width={TW} height="62" fill={Art.fill.shade} />}
        <rect id={`tile-${n}`} x={x} y={GROUND} width={TW} height="62" fill="transparent" stroke="#0b1224" strokeWidth="3" />
        {b && <path d={`M ${x + 2} ${GROUND + 1} H ${x + TW - 2}`} stroke={b.kind === 'pond' ? '#7dd3fc' : '#a8754a'} strokeWidth="2" />}
        {b && b.kind === 'pond' && [0, 1].map(k => <path key={k} d={`M ${x + 12} ${GROUND + 14 + k * 14} q 9 -7 18 0 t 18 0 t 18 0`} fill="none" stroke="#93c5fd" strokeWidth="2.5" strokeLinecap="round" />)}
        {b && b.kind === 'mud' && [[20, 14, 13, 6], [54, 20, 16, 7], [34, 30, 12, 5]].map(([cx, cy, rx, ry], k) =>
          <ellipse key={k} cx={x + cx} cy={GROUND + cy} rx={rx} ry={ry} fill="#4d3019" stroke="#a8754a" strokeWidth="1.5" />)}
        {b && <text x={x + TW / 2} y={GROUND + 54} textAnchor="middle" fontSize="15" fill="#e2e8f0">{BLOCKS[b.kind]}</text>}
      </g>
    );
  };

  return (
    <Panel title="Long Reach" caption={testLift ? 'Drag the digger along the ground. Tap it to let the arm try the lift.' : 'Drag the digger along the ground.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0f172a" />
        {night(W, H, GROUND)}
        <rect x="0" y={GROUND} width={W} height={H - GROUND} fill="#0b1224" />
        {[1, 2, 3, 4, 5, 6, 7, 8].map(tilePic)}
        {loads.map(loadPic)}
        {loads.map(armPic)}
        <g id="digger" transform={`translate(${diggerX}, 0)`} style={{ cursor: 'grab', touchAction: 'none' }}
          onPointerDown={onDown} onPointerCancel={() => { dragRef.current = null; setDrag(null); }}>
          <rect x="-36" y={PIVOT_Y - 14} width="72" height={GROUND - PIVOT_Y + 14} fill="transparent" />
          {beam(`M 0 ${GROUND - 46} L 0 ${PIVOT_Y}`, 11)}
          {digger(0, GROUND, 1)}
          {pin(0, PIVOT_Y, 11)}
        </g>
      </svg>
    </Panel>
  );
}
