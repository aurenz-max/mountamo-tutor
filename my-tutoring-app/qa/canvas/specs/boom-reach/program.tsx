function Display({ params, lumina }) {
  // One site seen from the side. The ground is a row of 8 tiles. Loads sit on fixed tiles; a pond or mud tile cannot be
  // parked on. The child drags the digger along the ground and it snaps to a tile. An arm is drawn from the digger's
  // pivot to each load's hook, so the reach is seen as the arm's length. A load lifts when weight x tiles between the
  // digger and the load is at most the arm's strength: the farther out the load hangs, the harder it is to lift.
  // params.loads: [{ kind: 'boulder' | 'rock' | 'crate', tile }]. params.blocked: [{ tile, kind: 'pond' | 'mud' }].
  // params.start: the tile the digger starts on. params.testLift: a tap on the digger tries the lift.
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
        {l.kind === 'crate' ? (
          <g>
            <rect x={-s} y={-s * 2} width={s * 2} height={s * 2} rx="3" fill="#b45309" stroke="#fbbf24" strokeWidth="2" />
            <line x1={-s} y1={-s * 2} x2={s} y2="0" stroke="#fbbf24" strokeWidth="2" />
            <line x1={s} y1={-s * 2} x2={-s} y2="0" stroke="#fbbf24" strokeWidth="2" />
          </g>
        ) : (
          <g>
            <ellipse cx="0" cy={-s} rx={s} ry={s} fill="#9ca3af" stroke="#e5e7eb" strokeWidth="2.5" />
            <path d={`M ${-s * 0.5} ${-s * 1.3} l ${s * 0.3} ${s * 0.3} l ${-s * 0.1} ${s * 0.4}`} fill="none" stroke="#4b5563" strokeWidth="2.5" strokeLinecap="round" />
            <path d={`M ${s * 0.3} ${-s * 0.6} l ${s * 0.25} ${-s * 0.2}`} fill="none" stroke="#4b5563" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}
        <circle cx="0" cy={-s * 2 - 6} r="6" fill="none" stroke="#e2e8f0" strokeWidth="3" />
      </g>
    );
  };

  const armPic = (l, i) => {
    const h = hookAt(l), px = diggerX, py = PIVOT_Y;
    const mx = (px + h.x) / 2, my = (py + h.y) / 2 + sag(l) * 2;
    return (
      <g key={`arm-${i}`} style={{ pointerEvents: 'none' }}>
        <path d={`M ${px} ${py} Q ${mx} ${my} ${h.x} ${h.y}`} fill="none" stroke="#b45309" strokeWidth="13" strokeLinecap="round" />
        <path d={`M ${px} ${py} Q ${mx} ${my} ${h.x} ${h.y}`} fill="none" stroke="#f59e0b" strokeWidth="8" strokeLinecap="round" />
        <circle cx={h.x} cy={h.y} r="5" fill="#e2e8f0" />
      </g>
    );
  };

  const tilePic = n => {
    const b = blocked.find(k => k.tile === n);
    const x = X0 + TW * (n - 1);
    return (
      <g key={n}>
        <rect id={`tile-${n}`} x={x} y={GROUND} width={TW} height="62" fill={b ? (b.kind === 'pond' ? '#1d4ed8' : '#3b2412') : '#7c5a34'} stroke="#0f172a" strokeWidth="3" />
        {!b && <rect x={x + 1.5} y={GROUND} width={TW - 3} height="7" fill="#16a34a" />}
        {b && b.kind === 'pond' && [0, 1].map(k => <path key={k} d={`M ${x + 12} ${GROUND + 14 + k * 14} q 9 -7 18 0 t 18 0 t 18 0`} fill="none" stroke="#93c5fd" strokeWidth="2.5" strokeLinecap="round" />)}
        {b && b.kind === 'mud' && [[20, 14, 13, 6], [54, 20, 16, 7], [34, 30, 12, 5]].map(([cx, cy, rx, ry], k) =>
          <ellipse key={k} cx={x + cx} cy={GROUND + cy} rx={rx} ry={ry} fill="#6b4423" stroke="#1c1008" strokeWidth="1.5" />)}
        {b && <text x={x + TW / 2} y={GROUND + 54} textAnchor="middle" fontSize="15" fill="#e2e8f0">{BLOCKS[b.kind]}</text>}
      </g>
    );
  };

  return (
    <Panel title="Long Reach" caption={testLift ? 'Drag the digger along the ground. Tap it to let the arm try the lift.' : 'Drag the digger along the ground.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x="6" y="6" width={W - 12} height={H - 12} rx="12" fill="#0b1224" />
        {[1, 2, 3, 4, 5, 6, 7, 8].map(tilePic)}
        {loads.map(loadPic)}
        {loads.map(armPic)}
        <g id="digger" transform={`translate(${diggerX}, 0)`} style={{ cursor: 'grab', touchAction: 'none' }}
          onPointerDown={onDown} onPointerCancel={() => { dragRef.current = null; setDrag(null); }}>
          <rect x="-36" y={PIVOT_Y - 14} width="72" height={GROUND - PIVOT_Y + 14} fill="transparent" />
          <rect x="-7" y={PIVOT_Y} width="14" height="80" fill="#d97706" stroke="#92400e" strokeWidth="2" />
          <rect x="-34" y={GROUND - 20} width="68" height="20" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
          {[-21, -7, 7, 21].map(x => <circle key={x} cx={x} cy={GROUND - 10} r="5.5" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />)}
          <rect x="-28" y={GROUND - 58} width="56" height="38" rx="6" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
          <rect x="-14" y={GROUND - 50} width="28" height="17" rx="3" fill="#bae6fd" />
          <circle cx="0" cy={PIVOT_Y} r="11" fill="#475569" stroke="#e2e8f0" strokeWidth="2.5" />
        </g>
      </svg>
    </Panel>
  );
}
