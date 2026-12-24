function Display({ params, lumina }) {
  // One or two oil lifts, seen from the side. Each lift: a hand pump with a tank holding some cups of oil (one block
  // per cup), a hose along the floor, and a platform on two posts that carries a load. The child drags a glass
  // cylinder from the tray under the platform. A cup of oil is the same amount in every cylinder: it stands 4 marks
  // tall in the thin one, 2 in the middle one and 1 in the wide one. A wider cylinder pushes up harder (its area is
  // its lift) and raises the platform less far per cup.
  // params.lifts: [{ load: 'crate' | 'toolbox' | 'boulder', cups: 1-4, shelf: 0 | marks above the platform }]
  // params.tray: cylinder keys ('thin' | 'mid' | 'wide'). params.testPump: a tap on a fitted cylinder pumps the oil.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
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

  const LOADS = {
    crate: { weight: 1, name: 'a light crate of feathers' },
    toolbox: { weight: 2, name: 'a toolbox' },
    boulder: { weight: 4, name: 'a heavy boulder' },
  };
  const CYLS = {
    thin: { area: 1, name: 'thin cylinder' },
    mid: { area: 2, name: 'middle cylinder' },
    wide: { area: 4, name: 'wide cylinder' },
  };
  const MARK = 12, UNIT = 16, MAX_MARKS = 8;

  const lifts = (Array.isArray(params.lifts) && params.lifts.length ? params.lifts : [{ load: 'boulder', cups: 4 }])
    .slice(0, 2)
    .map(l => ({
      load: l && LOADS[l.load] ? l.load : 'boulder',
      cups: Math.max(1, Math.min(4, Number(l && l.cups) || 4)),
      shelf: Math.max(0, Math.min(MAX_MARKS, Number(l && l.shelf) || 0)),
    }));
  const single = lifts.length === 1;
  const tray = (Array.isArray(params.tray) ? params.tray : ['thin', 'mid', 'wide']).filter(k => CYLS[k]).slice(0, 3);
  const testPump = params.testPump === true;

  const [fitted, setFitted] = useState(() => lifts.map(() => null));
  const [drag, setDrag] = useState(null); // { key, x, y }
  const dragRef = useRef(null); // { key, sx, sy, moved }
  const [tries, setTries] = useState(() => lifts.map(() => null)); // { up, n } per lift, test pump only
  const svgRef = useRef(null);

  const strong = i => !!fitted[i] && CYLS[fitted[i]].area >= LOADS[lifts[i].load].weight;
  const riseMarks = i => (fitted[i] ? (lifts[i].cups * 4) / CYLS[fitted[i]].area : 0);
  const done = i => strong(i) && riseMarks(i) >= lifts[i].shelf;
  const goalMet = lifts.every((_, i) => done(i));
  const liftName = i => (single ? 'the lift' : ['left lift', 'right lift'][i]);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      lifts: lifts.map((l, i) => ({
        lift: liftName(i),
        load: LOADS[l.load].name,
        cupsOfOilInTank: l.cups,
        shelf: l.shelf ? 'a shelf ' + l.shelf + ' marks above the platform' : 'no shelf',
        cylinderUnderPlatform: fitted[i] ? CYLS[fitted[i]].name : 'nothing',
      })),
      tray: tray.filter(k => !fitted.includes(k)).map(k => CYLS[k].name),
      tryPump: testPump ? 'tapping a cylinder under a platform pumps the oil into it' : 'no try pump',
    });
  }, [goalMet, fitted]);

  // ---------- layout ----------
  const W = 680, LANE_H = 330, TRAY_Y = 336, TRAY_H = 158, H = TRAY_Y + TRAY_H;
  const LANE_W = single ? W : W / 2;
  const FLOOR = 300, PLACE_X = 178, CYL_TOP = 120, PLAT_TOP = FLOOR - CYL_TOP - 6;
  const shift = single ? 170 : 0;
  const laneX = i => (single ? 0 : i * LANE_W);
  const placeAt = i => ({ x: laneX(i) + shift + PLACE_X, y: FLOOR });
  const slot = i => ({ x: (W / (tray.length + 1)) * (i + 1), y: TRAY_Y + 138 });

  const where = key => {
    if (drag && drag.key === key && drag.x !== undefined) return { x: drag.x, y: drag.y + 60 };
    const a = fitted.indexOf(key);
    return a >= 0 ? placeAt(a) : slot(tray.indexOf(key));
  };

  const onDown = (key, e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = svgRef.current ? svgPoint(svgRef.current, e) : { x: 0, y: 0 };
    dragRef.current = { key, sx: pt.x, sy: pt.y, moved: false };
    setDrag({ key });
  };
  const onMove = e => {
    const d = dragRef.current;
    if (!d || !svgRef.current) return;
    const pt = svgPoint(svgRef.current, e);
    if (Math.hypot(pt.x - d.sx, pt.y - d.sy) > 6) d.moved = true;
    if (d.moved) setDrag({ key: d.key, x: pt.x, y: pt.y });
  };
  const onUp = e => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || !svgRef.current) { setDrag(null); return; }
    if (!d.moved) {
      // A tap. On a cylinder under a platform, with a try pump allowed, the oil is pumped.
      const a = fitted.indexOf(d.key);
      if (testPump && a >= 0) {
        const up = strong(a);
        setTries(prev => prev.map((t, i) => (i === a ? { up, n: (t ? t.n : 0) + 1 } : t)));
      }
      setDrag(null);
      return;
    }
    const pt = svgPoint(svgRef.current, e);
    let target = -1, best = 110;
    lifts.forEach((_, i) => {
      const p = placeAt(i);
      const dist = Math.hypot(p.x - pt.x, p.y - 60 - pt.y);
      if (dist < best) { best = dist; target = i; }
    });
    const next = fitted.map(k => (k === d.key ? null : k));
    if (target >= 0) next[target] = d.key;
    setFitted(next);
    // A lift whose cylinder changed goes back to its first state: oil in the tank, platform down.
    setTries(prev => prev.map((t, i) => (next[i] === fitted[i] ? t : null)));
    setDrag(null);
  };

  const MOVE = 'transform 1.4s linear';
  const risePx = i => {
    const t = tries[i];
    return t && t.up ? Math.min(riseMarks(i), MAX_MARKS) * MARK : 0;
  };

  // ---------- pictures ----------
  const oilBlock = (x, y, w, h, key) =>
    <rect key={key} x={x} y={y} width={w} height={h} fill="#b9770d" stroke="#ffd766" strokeWidth="1.5" />;

  // A cylinder is drawn with the middle of its foot at (0, 0). The piston starts at the bottom; its rod reaches the platform.
  const cylPic = (key, cups, px) => {
    const iw = CYLS[key].area * UNIT;
    const bh = (4 * MARK) / CYLS[key].area;
    return (
      <g>
        <clipPath id={`in-${key}`}><rect x={-iw / 2} y={-112} width={iw} height="108" /></clipPath>
        <rect x={-iw / 2 - 3} y="-112" width={iw + 6} height="108" rx="3" fill="rgba(186,230,253,0.10)" stroke="#bae6fd" strokeWidth="2.5" />
        <g clipPath={`url(#in-${key})`}>
          <g style={{ transform: `translateY(${px > 0 ? 0 : cups * bh}px)`, transition: px > 0 ? MOVE : 'none' }}>
            {px > 0 && Array.from({ length: cups }, (_, c) => oilBlock(-iw / 2, -4 - bh * (c + 1), iw, bh, c))}
          </g>
        </g>
        <g style={{ transform: `translateY(${-px}px)`, transition: px > 0 ? MOVE : 'none' }}>
          <rect x="-3" y={-CYL_TOP + 2} width="6" height={CYL_TOP - 10} fill={Art.fill.cylinder} stroke="#cbd5e1" strokeWidth="1.4" />
          <rect x="-11" y={-CYL_TOP} width="22" height="4" rx="2" fill="#cbd5e1" />
          <rect x={-iw / 2} y="-10" width={iw} height="6" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1" />
        </g>
        <rect x={-iw / 2 - 7} y="-4" width={iw + 14} height="4" fill="#64748b" />
      </g>
    );
  };

  // Loads are drawn standing on (0, 0).
  const loadPic = kind => {
    if (kind === 'crate') return (
      <g>
        {crate(-22, -30, 44, 30)}
        <g transform="translate(2, -38) rotate(-35)">
          <path d="M -18 0 Q -6 -9 10 -6 Q 20 -3 18 0 Q 14 6 -2 6 Q -12 5 -18 0 Z" fill="#dfe7f3" stroke="#fff" strokeWidth="1.2" />
          <path d="M -24 0 H 14 M -8 -1 L -3 -6 M -1 -1 L 4 -6 M 6 -1 L 11 -5 M -6 1 L 0 5 M 2 1 L 8 5" stroke="#64748b" strokeWidth="1.3" strokeLinecap="round" fill="none" />
        </g>
      </g>
    );
    if (kind === 'toolbox') return (
      <g>
        <path d="M -12 -32 L -12 -42 L 12 -42 L 12 -32" fill="none" stroke="#cbd5e1" strokeWidth="4" strokeLinejoin="round" />
        {paint('#a81f2b', <rect x="-30" y="-34" width="60" height="34" rx="4" />)}
        <path d="M -30 -21 H 30" stroke="#4c0d13" strokeWidth="3" />
        {[-19, 13].map(x => <rect key={x} x={x} y="-26" width="7" height="11" rx="2" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1" />)}
      </g>
    );
    return boulder(0, 0, 38);
  };

  const lane = (l, i) => {
    const t = tries[i];
    const k = fitted[i];
    const px = risePx(i);
    const inTank = px > 0 ? 0 : l.cups;
    const shelfY = PLAT_TOP - l.shelf * MARK;
    return (
      <g key={i} transform={`translate(${laneX(i)}, 0)`}>
        <clipPath id={`lane-${i}`}><rect x="0" y="0" width={LANE_W - 6} height={LANE_H - 6} rx="12" /></clipPath>
        <g clipPath={`url(#lane-${i})`}>
          <rect x="0" y="0" width={LANE_W} height={LANE_H} fill="#0d1730" />
          {Array.from({ length: 7 }, (_, r) => <path key={r} d={`M 0 ${r * 44 + 10} H ${LANE_W} ${Array.from({ length: Math.ceil(LANE_W / 88) }, (_, c) => `M ${c * 88 + (r % 2 ? 44 : 0)} ${r * 44 + 10} v 44`).join(' ')}`} stroke="#5b7bb0" strokeOpacity="0.16" strokeWidth="1.6" fill="none" />)}
          <rect x="0" y={FLOOR} width={LANE_W} height={LANE_H - FLOOR} fill="#2a3650" /><path d={`M 0 ${FLOOR} H ${LANE_W}`} stroke="#8ea3c7" strokeWidth="2" />
        </g>
        <g transform={`translate(${shift}, 0)`}>
          {/* the hose, from the tank along the floor to the lift */}
          <path d={`M 40 ${FLOOR - 2} L 40 ${FLOOR + 12} L ${PLACE_X} ${FLOOR + 12} L ${PLACE_X} ${FLOOR}`} fill="none" stroke="#8ea3c7" strokeWidth="11" strokeLinejoin="round" /><path d={`M 40 ${FLOOR - 2} L 40 ${FLOOR + 12} L ${PLACE_X} ${FLOOR + 12} L ${PLACE_X} ${FLOOR}`} fill="none" stroke="#141b2b" strokeWidth="8.5" strokeLinejoin="round" />
          <path d={`M 40 ${FLOOR - 2} L 40 ${FLOOR + 12} L ${PLACE_X} ${FLOOR + 12} L ${PLACE_X} ${FLOOR}`} fill="none" stroke="#d98a10" strokeWidth="4" strokeLinejoin="round" />
          {/* the tank and its cups of oil */}
          <rect x="18" y={FLOOR - 104} width="44" height="104" rx="4" fill="rgba(186,230,253,0.10)" stroke="#bae6fd" strokeWidth="2.5" />
          {Array.from({ length: inTank }, (_, c) => oilBlock(24, FLOOR - 4 - 24 * (c + 1), 32, 24, c))}
          {/* the pump handle */}
          <g key={t ? t.n : 0} transform={`translate(40, ${FLOOR - 104})`}>
            <g>
              {t && <animateTransform attributeName="transform" type="rotate" values="0;22;0;22;0" dur="1s" fill="freeze" />}
              <line x1="0" y1="0" x2="40" y2="-26" stroke="#dbe5f5" strokeWidth="7" strokeLinecap="round" /><line x1="0" y1="0" x2="40" y2="-26" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
              <circle cx="40" cy="-26" r="8" fill="#b81c3c" stroke="#fda4af" strokeWidth="1.8" /><circle cx="40" cy="-26" r="8" fill={Art.fill.sheen} />
            </g>
            <circle r="6" fill="#64748b" stroke="#cbd5e1" strokeWidth="2" />
          </g>
          {/* the marks on the wall, one per mark of height, and the shelf */}
          {Array.from({ length: MAX_MARKS + 1 }, (_, m) =>
            <line key={m} x1="238" y1={PLAT_TOP - m * MARK} x2={m % 2 ? 248 : 254} y2={PLAT_TOP - m * MARK} stroke="#94a3b8" strokeWidth="2" />)}
          <line x1="238" y1={PLAT_TOP - MAX_MARKS * MARK} x2="238" y2={FLOOR} stroke="#94a3b8" strokeWidth="2" />
          {l.shelf > 0 && (
            <g>
              <rect x="240" y={shelfY} width="88" height="8" rx="2" fill="#8a4d1a" stroke="#f0b574" strokeWidth="1.5" />
              <path d={`M 322 ${shelfY + 8} L 322 ${shelfY + 30} L 300 ${shelfY + 8}`} fill="none" stroke="#c98d5c" strokeWidth="3" />
            </g>
          )}
          {/* the posts the platform rests on, and the place for a cylinder */}
          {[-50, 50].map(dx => <rect key={dx} x={PLACE_X + dx - 4} y={PLAT_TOP + 6} width="8" height={FLOOR - PLAT_TOP - 6} fill={Art.fill.metal} stroke="#cbd5e1" strokeWidth="1" />)}
          {!k && <rect x={PLACE_X - 22} y={FLOOR - 112} width="44" height="110" rx="6" fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="6 5" />}
          <circle id={`lift-${i + 1}`} cx={PLACE_X} cy={FLOOR - 60} r="6" fill="transparent" style={{ pointerEvents: 'none' }} />
          {/* the platform and its load */}
          <g style={{ transform: `translateY(${-px}px)`, transition: px > 0 ? MOVE : 'none' }}>
            <rect x={PLACE_X - 58} y={PLAT_TOP} width="116" height="6" rx="2" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.2" />
            <g transform={`translate(${PLACE_X}, ${PLAT_TOP})`}>{loadPic(l.load)}</g>
          </g>
        </g>
      </g>
    );
  };

  const item = key => {
    const at = where(key);
    const hw = Math.max((CYLS[key].area * UNIT) / 2 + 7, 24);
    const a = fitted.indexOf(key);
    const t = a >= 0 ? tries[a] : null;
    return (
      <g key={key} id={`cyl-${key}`} transform={`translate(${at.x}, ${at.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
        onPointerDown={e => onDown(key, e)} onPointerCancel={() => { dragRef.current = null; setDrag(null); }}>
        <g key={t ? t.n : 0}>
          {t && !t.up && <animateTransform attributeName="transform" type="translate" values="0 0;-3 0;3 0;-3 0;0 0" dur="0.8s" fill="freeze" />}
          <rect x={-hw} y={-CYL_TOP - 2} width={hw * 2} height={CYL_TOP + 2} fill="transparent" />
          {cylPic(key, a >= 0 ? lifts[a].cups : 0, a >= 0 ? risePx(a) : 0)}
        </g>
      </g>
    );
  };

  const dragging = drag && drag.x !== undefined ? drag.key : null;
  return (
    <Panel title="Oil Lift" caption={testPump ? 'Drag a cylinder under a platform. Tap it there to pump the oil in.' : 'Drag a cylinder under a platform, or back to the tray.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0b1224" />
        {lifts.map(lane)}
        <rect x="3" y={TRAY_Y} width={W - 6} height={TRAY_H - 6} rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {tray.map((k, i) => fitted.includes(k) || dragging === k
          ? <rect key={`slot-${k}`} x={slot(i).x - (CYLS[k].area * UNIT) / 2 - 3} y={slot(i).y - 112} width={CYLS[k].area * UNIT + 6} height="110" rx="3"
              fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
          : null)}
        {tray.map(k => item(k))}
      </svg>
    </Panel>
  );
}
