function Display({ params, lumina }) {
  // One or two haul roads. Each lane: a truck with a load at the bottom of a hill road with 8 marks, and below it the
  // truck's drive: an engine whose small gear (8 teeth) turns whatever gear the child fits on the wheel axle, and the
  // fuel cans the truck has. A bigger gear on the axle turns slower but pulls harder: pull = teeth / 8, and one can of
  // fuel moves the truck 32 / teeth marks. The truck reaches the top when the pull is at least the load and the fuel
  // lasts 8 marks. Nothing moves when a gear is placed. With params.testRun a tap on a fitted gear runs the engine.
  // params.lanes: [{ load: 'empty' | 'dirt' | 'boulders', cans: 1-8 }], 1-2 of them.
  // params.tray: gear keys ('small' | 'mid' | 'big'). params.testRun: boolean.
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
        <path d={gearPath(teeth)} fill={fill} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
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
      <rect x="0" y="5" width="18" height="23" rx="3" fill={full ? '#ef4444' : 'none'} stroke={full ? '#fecaca' : '#64748b'} strokeWidth="1.5"
        strokeDasharray={full ? undefined : '4 3'} />
      <rect x="10" y="0" width="7" height="6" rx="1.5" fill={full ? '#fecaca' : 'none'} stroke={full ? '#fecaca' : '#64748b'} strokeWidth="1" />
      {full && <rect x="4" y="12" width="10" height="9" rx="1.5" fill="#fbbf24" />}
    </g>
  );

  // The truck is drawn with the middle of its wheels' ground line at (0, 0), facing right.
  const truckPic = load => (
    <g transform="scale(1.2)">
      {load === 'dirt' && <path d="M -27 -21 Q -18 -40 -8 -34 Q 0 -42 7 -21 Z" fill="#92400e" stroke="#451a03" strokeWidth="1.5" />}
      {load === 'boulders' && [[-19, -28, 8], [-4, -28, 8], [-11, -40, 8]].map(([x, y, r], s) =>
        <circle key={s} cx={x} cy={y} r={r} fill={s % 2 ? '#9ca3af' : '#d1d5db'} stroke="#1f2937" strokeWidth="2" />)}
      <rect x="-28" y="-22" width="37" height="12" rx="2" fill="#475569" stroke="#cbd5e1" strokeWidth="1.5" />
      <rect x="9" y="-32" width="19" height="22" rx="4" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.5" />
      <rect x="14" y="-28" width="10" height="9" rx="2" fill="#e0f2fe" />
      {[-17, 16].map(x => <circle key={x} cx={x} cy="-6" r="6.5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2" />)}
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
          <rect x="0" y="0" width={LANE_W} height={LANE_H} fill="#0b1224" />
        </g>
        <g transform={`translate(${shift}, 0)`}>
          {/* the hill and its road */}
          <path d={`M 6 196 L 6 ${A.y + 8} L ${A.x} ${A.y + 6} L ${B.x} ${B.y + 6} L 328 ${B.y + 6} L 328 196 Z`} fill="#3f6212" />
          <path d={`M 6 ${A.y + 6} L ${A.x} ${A.y + 6} L ${B.x} ${B.y + 6} L 328 ${B.y + 6}`} fill="none" stroke="#a8a29e" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" />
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
          <rect x="14" y="238" width="46" height="56" rx="6" fill="#b91c1c" stroke="#fecaca" strokeWidth="2" />
          {[22, 34, 46].map(x => <rect key={x} x={x} y="228" width="7" height="12" rx="2" fill="#94a3b8" />)}
          <rect x="56" y={E.y - 4} width="20" height="8" fill="#94a3b8" />
          <line x1={E.x + ER} y1={E.y} x2="212" y2={E.y} stroke="#475569" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" />
          <g transform={`translate(${E.x}, ${E.y})`}>
            <g key={t ? t.n : 0}>
              {t && t.moves && <animateTransform attributeName="transform" type="rotate" from="0" to="-2880" dur="2.4s" fill="freeze" />}
              {t && !t.moves && <animateTransform attributeName="transform" type="rotate" values="0;-9;0;-9;0" dur="1s" fill="freeze" />}
              {gearPic(ENGINE_TEETH, '#f59e0b', '#fde68a')}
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
            {gearPic(g.teeth, '#94a3b8', '#e2e8f0')}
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
        <rect width={W} height={H} fill="#0f172a" />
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
