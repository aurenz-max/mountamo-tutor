function Display({ params, lumina }) {
  // One or two haul roads. Each lane: a truck with a load at the bottom of a hill road with 8 marks, and below it the
  // truck's drive: an engine whose small gear (8 teeth) turns whatever gear the child fits on the wheel axle, and the
  // fuel cans the truck has. A bigger gear on the axle turns slower but pulls harder: pull = teeth / 8, and one can of
  // fuel moves the truck 32 / teeth marks. The truck reaches the top when the pull is at least the load and the fuel
  // lasts 8 marks. Nothing moves when a gear is placed. With params.testRun a tap on a fitted gear runs the engine.
  // params.lanes: [{ load: 'empty' | 'dirt' | 'boulders', cans: 1-8 }], 1-2 of them.
  // params.tray: gear keys ('small' | 'mid' | 'big'). params.testRun: boolean.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  const tyre = (cx, cy, r, key) => (
    <g key={key} transform={`translate(${cx} ${cy})`} style={{ pointerEvents: 'none' }}>
      <circle r={r} fill="#141b2b" stroke="#8ea3c7" strokeWidth={Math.max(1.2, r * 0.07)} />
      <circle r={r * 0.86} fill="none" stroke="#33415c" strokeWidth={r * 0.16} strokeDasharray={`${r * 0.2} ${r * 0.14}`} />
      <circle r={r * 0.6} fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1" />
      <circle r={r * 0.42} fill="#475569" />
      {r > 8 ? [0, 72, 144, 216, 288].map(a => <circle key={a} cy={-r * 0.3} r={r * 0.07} fill="#e2e8f0" transform={`rotate(${a})`} />) : null}
      <circle r={r * 0.15} fill="#e2e8f0" />
    </g>
  );
  // A lorry's cab facing right: raked windscreen, door, lamp and bumper. (x, y) is its top left corner.
  const cab = (x, y, w, h, color = '#2563eb') => (
    <g transform={`translate(${x} ${y})`}>
      {paint(color, <path d={`M 0 ${h} V 6 Q 0 0 6 0 H ${w * 0.62} Q ${w * 0.7} 0 ${w * 0.74} 5 L ${w * 0.88} ${h * 0.46} L ${w * 0.96} ${h * 0.52} Q ${w} ${h * 0.55} ${w} ${h * 0.62} V ${h} Z`} />)}
      <path d={`M ${w * 0.2} ${h * 0.46} V ${h * 0.14} H ${w * 0.6} Q ${w * 0.65} ${h * 0.14} ${w * 0.67} ${h * 0.18} L ${w * 0.78} ${h * 0.46} Z`} fill="#17466b" stroke="#a5dcff" strokeWidth="1.6" strokeLinejoin="round" />
      <path d={`M ${w * 0.27} ${h * 0.42} L ${w * 0.4} ${h * 0.18} H ${w * 0.5} L ${w * 0.37} ${h * 0.42} Z`} fill="#e0f2fe" opacity="0.45" />
      <path d={`M ${w * 0.16} ${h * 0.1} V ${h * 0.92} M ${w * 0.56} ${h * 0.46} V ${h * 0.92}`} stroke="#0b1224" strokeOpacity="0.45" strokeWidth="1.4" fill="none" />
      <rect x={w * 0.4} y={h * 0.55} width={w * 0.11} height={Math.max(1.6, h * 0.045)} rx="1" fill="#e2e8f0" />
      <circle cx={w * 0.92} cy={h * 0.7} r={h * 0.075} fill="#fff3b0" stroke="#fde68a" strokeWidth="1" />
      <rect x={w * 0.8} y={h * 0.88} width={w * 0.26} height={h * 0.12} rx="2" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="0.8" />
    </g>
  );
  // One scoop of a loose material: a rough lump with its lit and its shaded side. r is about half its width.
  const clod = (x, y, r, color, key) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${r / 11})`} style={{ pointerEvents: 'none' }}>
      <path d="M -11 4 L -9 -5 L -3 -10 L 5 -9.5 L 10.5 -3 L 10 5 L 4 10 L -6 9.5 Z" fill={color} stroke={Art.line(color)} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M -9 -5 L -3 -10 L 5 -9.5 L 2 -3 L -4 -1 Z" fill="#fff" opacity="0.26" />
      <path d="M 10.5 -3 L 10 5 L 4 10 L -6 9.5 L 3 3 L 2 -3 Z" fill="#000" opacity="0.24" />
    </g>
  );
  // The place outdoors at night: sky, far hills, ground line at G. The parts below G are drawn over it.
  const night = (w, h, G, stars = 24) => (
    <g style={{ pointerEvents: 'none' }}>
      <Art.Sky w={w} h={h} time="night" />{stars ? <Art.Stars w={w} h={G - 50} n={stars} seed={5} dots /> : null}
      <Art.Hills y={G - 50} w={w} h={h} color="#152247" amp={26} n={3} /><Art.Hills y={G - 22} w={w} h={h} color="#102a3c" amp={20} n={4} />
      <rect y={G - 1} width={w} height={h - G + 1} fill="#0c2320" />
    </g>
  );
  // A boulder of radius s sitting on (x, y), with flat faces.
  const boulder = (x, y, s, key) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${s / 30})`} style={{ pointerEvents: 'none' }}>
      <path d="M -26 0 L -31 -18 L -23 -42 L -5 -59 L 14 -57 L 28 -38 L 31 -16 L 24 0 Z" fill="#66718a" stroke="#d5deee" strokeWidth={48 / s} strokeLinejoin="round" />
      <path d="M -23 -42 L -5 -59 L 14 -57 L 6 -36 L -12 -30 Z" fill="#a7b2c8" /><path d="M -31 -18 L -23 -42 L -12 -30 L -15 -8 L -26 0 Z" fill="#7d889f" />
      <path d="M 14 -57 L 28 -38 L 31 -16 L 12 -14 L 6 -36 Z" fill="#566078" /><path d="M -15 -8 L 12 -14 L 31 -16 L 24 0 H -26 Z" fill="#434c62" />
    </g>
  );
  // A jerrycan of fuel, w wide, its top left corner at (x, y).
  const fuelCan = (x, y, w, key, opacity = 1) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${w / 24})`} opacity={opacity}>
      {paint('#c81e2c', <path d="M 2 8 Q 2 5 5 5 H 14 L 19 9 H 21 Q 23 9 23 12 V 29 Q 23 32 20 32 H 5 Q 2 32 2 29 Z" />)}
      <path d="M 5.5 5 V 2 H 12 V 5" fill="none" stroke="#fda4a4" strokeWidth="2" /><rect x="17" y="2.5" width="6" height="5" rx="1" fill="#fbbf24" transform="rotate(30 20 5)" />
      <path d="M 7 13 L 18 27 M 18 13 L 7 27" stroke="#7f1220" strokeWidth="2" strokeLinecap="round" />
    </g>
  );

  const LOADS = {
    empty: { weight: 1, name: 'an empty truck' },
    dirt: { weight: 2, name: 'a truck with a load of dirt' },
    boulders: { weight: 4, name: 'a truck with a load of boulders' },
  };
  const PX = 1.6; // px of radius per tooth
  const GEARS = {
    small: { teeth: 8, name: 'small gear' },
    mid: { teeth: 16, name: 'middle-size gear' },
    big: { teeth: 32, name: 'big gear' },
  };
  const ENGINE_TEETH = 8, MARKS = 8;

  const lanes = (Array.isArray(params.lanes) && params.lanes.length ? params.lanes : [{ load: 'boulders', cans: 8 }])
    .slice(0, 2)
    .map(l => ({
      load: l && LOADS[l.load] ? l.load : 'boulders',
      cans: Math.max(1, Math.min(8, Number(l && l.cans) || 8)),
    }));
  const single = lanes.length === 1;
  const tray = (Array.isArray(params.tray) ? params.tray : ['small', 'mid', 'big']).filter(k => GEARS[k]).slice(0, 3);
  const testRun = params.testRun === true;

  const [onAxle, setOnAxle] = useState(() => lanes.map(() => null));
  const [drag, setDrag] = useState(null); // { key, x, y }
  const dragRef = useRef(null); // { key, sx, sy, moved }
  const [tries, setTries] = useState(() => lanes.map(() => null)); // { moves, n } per lane, test run only
  const svgRef = useRef(null);

  const pull = i => (onAxle[i] ? GEARS[onAxle[i]].teeth / ENGINE_TEETH : 0);
  const perCan = i => (onAxle[i] ? 32 / GEARS[onAxle[i]].teeth : 0);
  const moves = i => !!onAxle[i] && pull(i) >= LOADS[lanes[i].load].weight;
  const reach = i => (moves(i) ? Math.min(MARKS, lanes[i].cans * perCan(i)) : 0);
  const goalMet = lanes.every((_, i) => reach(i) >= MARKS);
  const laneName = i => (single ? 'the road' : ['left road', 'right road'][i]);
  const truckAt = i => (tries[i] && tries[i].moves ? reach(i) : 0);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      roads: lanes.map((l, i) => ({
        road: laneName(i),
        truck: LOADS[l.load].name,
        fuelCans: l.cans,
        roadMarks: MARKS,
        gearOnAxle: onAxle[i] ? GEARS[onAxle[i]].name : 'nothing',
        truckAtMark: truckAt(i),
      })),
      tray: tray.filter(k => !onAxle.includes(k)).map(k => GEARS[k].name),
      tryRun: testRun ? 'tapping a gear on an axle runs the engine' : 'no try run',
    });
  }, [goalMet, onAxle, tries]);

  // ---------- layout ----------
  const W = 680, LANE_H = 332, TRAY_Y = 338, TRAY_H = 162, H = TRAY_Y + TRAY_H;
  const LANE_W = single ? W : W / 2;
  const shift = single ? 170 : 0;
  const laneX = i => (single ? 0 : i * LANE_W);
  const A = { x: 46, y: 178 }, B = { x: 266, y: 80 }; // the road, bottom to top
  const ANG = (Math.atan2(B.y - A.y, B.x - A.x) * 180) / Math.PI;
  const onRoad = t => ({ x: A.x + ((B.x - A.x) * t) / MARKS, y: A.y + ((B.y - A.y) * t) / MARKS });
  const E = { x: 74, y: 266 }, ER = ENGINE_TEETH * PX; // the engine's gear
  const PLACE = { x: E.x + ER + 16 * PX, y: E.y };
  const axleAt = (i, key) => ({ x: laneX(i) + shift + E.x + ER + GEARS[key].teeth * PX, y: E.y });
  const slot = i => ({ x: (W / (tray.length + 1)) * (i + 1), y: TRAY_Y + 80 });

  const where = key => {
    if (drag && drag.key === key && drag.x !== undefined) return { x: drag.x, y: drag.y };
    const a = onAxle.indexOf(key);
    return a >= 0 ? axleAt(a, key) : slot(tray.indexOf(key));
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
      // A tap. On a gear that sits on an axle, with a try run allowed, the engine runs.
      const a = onAxle.indexOf(d.key);
      if (testRun && a >= 0) {
        const go = moves(a);
        setTries(prev => prev.map((t, i) => (i === a ? { moves: go, n: (t ? t.n : 0) + 1 } : t)));
      }
      setDrag(null);
      return;
    }
    const pt = svgPoint(svgRef.current, e);
    let target = -1, best = 120;
    lanes.forEach((_, i) => {
      const dist = Math.hypot(laneX(i) + shift + PLACE.x - pt.x, PLACE.y - pt.y);
      if (dist < best) { best = dist; target = i; }
    });
    const next = onAxle.map(k => (k === d.key ? null : k));
    if (target >= 0) next[target] = d.key;
    setOnAxle(next);
    // A lane whose gear changed goes back to its first state: truck at the bottom, cans full.
    setTries(prev => prev.map((t, i) => (next[i] === onAxle[i] ? t : null)));
    setDrag(null);
  };

  // ---------- pictures ----------
  const gearPath = teeth => {
    const r = teeth * PX, out = r + 4, root = r - 3.5, step = (Math.PI * 2) / teeth;
    const pts = [];
    for (let k = 0; k < teeth; k++) {
      const a = k * step;
      [[-0.3, root], [-0.17, out], [0.17, out], [0.3, root]].forEach(([f, rad]) =>
        pts.push((Math.cos(a + f * step) * rad).toFixed(1) + ',' + (Math.sin(a + f * step) * rad).toFixed(1)));
    }
    return 'M ' + pts.join(' L ') + ' Z';
  };
  const gearPic = (teeth, fill, stroke) => {
    const r = teeth * PX;
    return (
      <g>
        <path d={gearPath(teeth)} fill={fill} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" /><circle r={r - 4} fill={Art.fill.sheen} />
        {r > 20 && [0, 1, 2, 3].map(s => {
          const a = (Math.PI / 2) * s + Math.PI / 4;
          return <circle key={s} cx={Math.cos(a) * r * 0.55} cy={Math.sin(a) * r * 0.55} r={r * 0.2} fill="#0f172a" opacity="0.55" />;
        })}
        <circle r="5" fill="#0f172a" stroke={stroke} strokeWidth="1.5" />
        <circle cx={r * 0.55} cy="0" r="2.5" fill="#f8fafc" />
      </g>
    );
  };

  const can = (x, y, full) => (
    <g key={`${x}-${y}`} transform={`translate(${x}, ${y})`}>
      {full ? fuelCan(-1, -2, 20) : <path d="M 1 6 H 11 L 15 9 H 18 V 28 H 1 Z" fill="none" stroke="#7f8fab" strokeWidth="1.5" strokeDasharray="4 3" />}
    </g>
  );

  // The truck is drawn with the middle of its wheels' ground line at (0, 0), facing right.
  const truckPic = load => (
    <g transform="scale(1.2)">
      {load === 'dirt' && <g>{clod(-18, -26, 9, '#8a5128')}{clod(-3, -26, 9, '#8a5128')}{clod(-10, -34, 9, '#9a5e30')}</g>}
      {load === 'boulders' && <g>{boulder(-19, -20, 8.5)}{boulder(-3, -20, 8.5)}{boulder(-11, -33, 8.5)}</g>}
      {paint('#d98a10', <path d="M -30 -23 H 9 V -10 H -27 Z" />)}
      {cab(9, -35, 21, 27)}
      {tyre(-17, -6, 7.4, 'a')}{tyre(17, -6, 7.4, 'b')}
    </g>
  );

  const lane = (l, i) => {
    const t = tries[i];
    const k = onAxle[i];
    const at = onRoad(truckAt(i));
    const used = t && t.moves ? Math.min(l.cans, Math.ceil(MARKS / perCan(i))) : 0;
    return (
      <g key={i} transform={`translate(${laneX(i)}, 0)`}>
        <clipPath id={`lane-${i}`}><rect x="0" y="0" width={LANE_W - 6} height={LANE_H - 6} rx="12" /></clipPath>
        <g clipPath={`url(#lane-${i})`}>
          {night(LANE_W, LANE_H, 196)}
        </g>
        <g transform={`translate(${shift}, 0)`}>
          {/* the hill and its road */}
          <path d={`M 6 196 L 6 ${A.y + 8} L ${A.x} ${A.y + 6} L ${B.x} ${B.y + 6} L 328 ${B.y + 6} L 328 196 Z`} fill="#3c281b" />
          <path d={`M 6 196 L 6 ${A.y + 8} L ${A.x} ${A.y + 6} L ${B.x} ${B.y + 6} L 328 ${B.y + 6} L 328 196 Z`} fill={Art.fill.shade} />
          <path d={`M 6 ${A.y + 10} L ${A.x} ${A.y + 10} L ${B.x} ${B.y + 10} L 328 ${B.y + 10}`} fill="none" stroke="#3f9a5c" strokeWidth="9" strokeLinejoin="round" />
          <path d={`M 6 ${A.y + 6} L ${A.x} ${A.y + 6} L ${B.x} ${B.y + 6} L 328 ${B.y + 6}`} fill="none" stroke="#7a869c" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
          {Array.from({ length: MARKS }, (_, m) => {
            const p = onRoad(m + 1);
            return <line key={m} x1={p.x} y1={p.y + 12} x2={p.x - 6} y2={p.y + 30} stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" />;
          })}
          <line x1="318" y1={B.y + 4} x2="318" y2={B.y - 44} stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />
          <path d={`M 318 ${B.y - 44} L 296 ${B.y - 35} L 318 ${B.y - 26} Z`} fill="#fbbf24" />
          <g style={{ transform: `translate(${at.x}px, ${at.y + 2}px) rotate(${ANG}deg)`, transition: 'transform 2.4s linear' }}>
            {truckPic(l.load)}
          </g>
          {/* the truck's drive: engine, its gear, the axle, the fuel */}
          <rect x="6" y="204" width="322" height="120" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          {paint('#a3222b', <rect x="14" y="238" width="46" height="56" rx="6" />)}{[250, 260, 270, 280].map(y => <path key={y} d={`M 20 ${y} H 46`} stroke="#4c0d13" strokeWidth="3" strokeLinecap="round" />)}
          {[22, 34, 46].map(x => <rect key={x} x={x} y="228" width="7" height="12" rx="2" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="0.8" />)}
          <rect x="56" y={E.y - 4} width="20" height="8" fill={Art.fill.metal} />
          <line x1={E.x + ER} y1={E.y} x2="212" y2={E.y} stroke="#475569" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" />
          <g transform={`translate(${E.x}, ${E.y})`}>
            <g key={t ? t.n : 0}>
              {t && t.moves && <animateTransform attributeName="transform" type="rotate" from="0" to="-2880" dur="2.4s" fill="freeze" />}
              {t && !t.moves && <animateTransform attributeName="transform" type="rotate" values="0;-9;0;-9;0" dur="1s" fill="freeze" />}
              {gearPic(ENGINE_TEETH, '#b87409', '#ffdf87')}
            </g>
          </g>
          {!k && <circle cx={PLACE.x} cy={PLACE.y} r="30" fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="6 5" />}
          <circle id={`axle-${i + 1}`} cx={PLACE.x} cy={PLACE.y} r="5" fill="#64748b" />
          {Array.from({ length: l.cans }, (_, c) => can(222 + (c % 4) * 26, 226 + Math.floor(c / 4) * 40, c >= used))}
        </g>
      </g>
    );
  };

  const item = key => {
    const at = where(key);
    const g = GEARS[key];
    const a = onAxle.indexOf(key);
    const t = a >= 0 ? tries[a] : null;
    // On the axle the gear is turned half a tooth, so a gap meets the engine gear's tooth.
    const phase = a >= 0 && !(drag && drag.key === key && drag.x !== undefined) ? 180 / g.teeth : 0;
    return (
      <g key={key} id={`gear-${key}`} transform={`translate(${at.x}, ${at.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
        onPointerDown={e => onDown(key, e)} onPointerCancel={() => { dragRef.current = null; setDrag(null); }}>
        <circle r={Math.max(g.teeth * PX + 6, 26)} fill="transparent" />
        <g transform={`rotate(${phase})`}>
          <g key={t ? t.n : 0}>
            {t && t.moves && <animateTransform attributeName="transform" type="rotate" from="0" to={(2880 * ENGINE_TEETH) / g.teeth} dur="2.4s" fill="freeze" />}
            {t && !t.moves && <animateTransform attributeName="transform" type="rotate" values={`0;${72 / g.teeth};0;${72 / g.teeth};0`} dur="1s" fill="freeze" />}
            {gearPic(g.teeth, '#64748b', '#e2e8f0')}
          </g>
        </g>
      </g>
    );
  };

  const dragging = drag && drag.x !== undefined ? drag.key : null;
  return (
    <Panel title="Haul Road" caption={testRun ? 'Drag a gear onto the axle beside the engine. Tap it there to run the engine.' : 'Drag a gear onto the axle beside the engine, or back to the tray.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0b1224" />
        {lanes.map(lane)}
        <rect x="3" y={TRAY_Y} width={W - 6} height={TRAY_H - 6} rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {tray.map((k, i) => onAxle.includes(k) || dragging === k
          ? <circle key={`slot-${k}`} cx={slot(i).x} cy={slot(i).y} r={GEARS[k].teeth * PX} fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
          : null)}
        {tray.map(k => item(k))}
      </svg>
    </Panel>
  );
}
