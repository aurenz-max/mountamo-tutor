function Display({ params, lumina }) {
  // One or two dig sites, seen from the side with the ground cut away. Each site: a digger whose arm ends in a sleeve,
  // and ground of one kind. The child drags a bucket edge from the tray into the sleeve. The digger's push is spread
  // along the edge: push / edge width is how hard each spot of the edge presses, and the edge cuts in only when that
  // is at least the ground's hardness. A wider edge carries more dirt per scoop (one block per unit of width).
  // params.sites: [{ ground: 'sand' | 'clay' | 'stone', digger: 'small' | 'big', truck: 0 | blocks one scoop must fill }]
  // params.tray: edge keys ('wide' | 'mid' | 'point'). params.testDig: a tap on a fitted edge makes the digger push.
  // params.showPress: draw how hard each spot of a fitted edge presses (one arrow per unit of width).
  const DIGGERS = { small: { push: 6, name: 'a small digger' }, big: { push: 12, name: 'a big digger' } };
  const GROUNDS = {
    sand: { hard: 1, name: 'soft sand', label: 'sand', fill: '#d6b76a', dirt: '#e9cf8a' },
    clay: { hard: 2, name: 'firm clay', label: 'clay', fill: '#b05a34', dirt: '#cf7a52' },
    stone: { hard: 5, name: 'hard stony ground', label: 'stony ground', fill: '#6b7280', dirt: '#9ca3af' },
  };
  const UNIT = 16;
  const EDGES = {
    wide: { w: 6, name: 'wide edge' },
    mid: { w: 3, name: 'middle edge' },
    point: { w: 1, name: 'narrow point' },
  };

  const sites = (Array.isArray(params.sites) && params.sites.length ? params.sites : [{ ground: 'clay' }])
    .slice(0, 2)
    .map(s => ({
      ground: s && GROUNDS[s.ground] ? s.ground : 'clay',
      digger: s && DIGGERS[s.digger] ? s.digger : 'small',
      truck: Math.max(0, Math.min(6, Number(s && s.truck) || 0)),
    }));
  const single = sites.length === 1;
  const tray = (Array.isArray(params.tray) ? params.tray : ['wide', 'mid', 'point']).filter(k => EDGES[k]).slice(0, 3);
  const testDig = params.testDig === true;
  const showPress = params.showPress === true;

  const [onArm, setOnArm] = useState(() => sites.map(() => null));
  const [drag, setDrag] = useState(null); // { key, x, y }
  const dragRef = useRef(null); // { key, sx, sy, moved }
  const [tries, setTries] = useState(() => sites.map(() => null)); // { digs, n } per site, test dig only
  const svgRef = useRef(null);

  const press = i => (onArm[i] ? DIGGERS[sites[i].digger].push / EDGES[onArm[i]].w : 0);
  const digs = i => !!onArm[i] && press(i) >= GROUNDS[sites[i].ground].hard;
  const done = i => digs(i) && (sites[i].truck === 0 || EDGES[onArm[i]].w >= sites[i].truck);
  const goalMet = sites.every((_, i) => done(i));
  const siteName = i => (single ? 'the dig site' : ['left site', 'right site'][i]);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      sites: sites.map((s, i) => ({
        site: siteName(i),
        ground: GROUNDS[s.ground].name,
        digger: DIGGERS[s.digger].name,
        edgeOnArm: onArm[i] ? EDGES[onArm[i]].name : 'nothing',
        truck: s.truck ? 'one scoop must fill ' + s.truck + ' blocks of the truck' : 'no truck',
      })),
      tray: tray.filter(k => !onArm.includes(k)).map(k => EDGES[k].name),
      tryDig: testDig ? 'tapping an edge on an arm makes the digger push it down' : 'no try dig',
      pressArrows: showPress ? 'arrows under a fitted edge show how hard each spot presses' : 'not shown',
    });
  }, [goalMet, onArm]);

  // ---------- layout ----------
  const W = 680, LANE_H = 330, TRAY_Y = 336, TRAY_H = 164, H = TRAY_Y + TRAY_H;
  const LANE_W = single ? W : W / 2;
  const GROUND = 215, HUB_X = 225, REST_Y = GROUND - 24, SINK = 44;
  const laneX = i => (single ? 0 : i * LANE_W);
  const shift = single ? 90 : 0; // a single site sits further right so the truck fits beside the hole
  const restAt = i => ({ x: laneX(i) + shift + HUB_X, y: REST_Y });
  const slot = i => ({ x: (W / (tray.length + 1)) * (i + 1), y: TRAY_Y + 122 });

  const where = key => {
    if (drag && drag.key === key && drag.x !== undefined) return { x: drag.x, y: drag.y };
    const a = onArm.indexOf(key);
    return a >= 0 ? restAt(a) : slot(tray.indexOf(key));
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
      // A tap. On an edge that sits on an arm, with a try dig allowed, the digger pushes it down.
      const a = onArm.indexOf(d.key);
      if (testDig && a >= 0) {
        const cut = digs(a);
        setTries(prev => prev.map((t, i) => (i === a ? { digs: cut, n: (t ? t.n : 0) + 1 } : t)));
      }
      setDrag(null);
      return;
    }
    const pt = svgPoint(svgRef.current, e);
    let target = -1, best = 110;
    sites.forEach((_, i) => {
      const r = restAt(i);
      const dist = Math.hypot(r.x - pt.x, r.y - 30 - pt.y);
      if (dist < best) { best = dist; target = i; }
    });
    const next = onArm.map(k => (k === d.key ? null : k));
    if (target >= 0) next[target] = d.key;
    setOnArm(next);
    // A site whose edge changed goes back to its first state: edge up, no try shown.
    setTries(prev => prev.map((t, i) => (next[i] === onArm[i] ? t : null)));
    setDrag(null);
  };

  // ---------- pictures ----------
  // An edge is drawn with the middle of its bucket at (0, 0): the cutting edge is the bottom line, UNIT px per unit.
  const edgePic = key => {
    const hw = (EDGES[key].w * UNIT) / 2;
    return (
      <g>
        <rect x="-5" y="-100" width="10" height="92" fill="#64748b" stroke="#94a3b8" strokeWidth="1.5" />
        <path d={`M ${-hw} -10 L ${hw} -10 L ${hw} 24 L ${-hw} 24 Z`} fill="#94a3b8" stroke="#e2e8f0" strokeWidth="2" strokeLinejoin="round" />
        <line x1={-hw} y1="23" x2={hw} y2="23" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" />
      </g>
    );
  };

  const groundMarks = (kind, x0, w) => {
    const n = Math.floor(w / 34);
    if (kind === 'sand') return Array.from({ length: n * 3 }, (_, s) =>
      <circle key={s} cx={x0 + 12 + ((s * 53) % (w - 20))} cy={GROUND + 14 + ((s * 37) % 92)} r="2" fill="#a8863c" />);
    if (kind === 'clay') return Array.from({ length: 5 }, (_, s) =>
      <line key={s} x1={x0} y1={GROUND + 20 + s * 20} x2={x0 + w} y2={GROUND + 26 + s * 20} stroke="#8f4526" strokeWidth="3" />);
    return Array.from({ length: n * 2 }, (_, s) =>
      <ellipse key={s} cx={x0 + 20 + ((s * 71) % (w - 36))} cy={GROUND + 18 + ((s * 43) % 84)} rx={10 + (s % 3) * 3} ry={7 + (s % 2) * 3}
        fill={s % 2 ? '#9ca3af' : '#4b5563'} stroke="#1f2937" strokeWidth="2" />);
  };

  const diggerPic = kind => {
    const big = kind === 'big';
    return (
      <g>
        <polyline points={`${big ? 46 : 52},${big ? 138 : 152} 150,55 ${HUB_X},122`} fill="none" stroke="#d97706" strokeWidth={big ? 20 : 13}
          strokeLinecap="round" strokeLinejoin="round" />
        <g transform={big ? `translate(70, ${GROUND}) scale(1.28) translate(-70, ${-GROUND})` : undefined}>
          <rect x="15" y="195" width="110" height="20" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
          {[32, 56, 80, 104].map(x => <circle key={x} cx={x} cy="205" r="6" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />)}
          <rect x="25" y="150" width="90" height="45" rx="6" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
          <rect x="68" y="112" width="44" height="40" rx="5" fill="#fbbf24" stroke="#b45309" strokeWidth="2" />
          <rect x="76" y="119" width="28" height="20" rx="3" fill="#bae6fd" />
        </g>
      </g>
    );
  };

  const lane = (s, i) => {
    const g = GROUNDS[s.ground];
    const t = tries[i];
    const k = onArm[i];
    const p = press(i);
    const filled = t && t.digs && k ? Math.min(EDGES[k].w, s.truck) : 0;
    const TRUCK_X = 372;
    return (
      <g key={i} transform={`translate(${laneX(i)}, 0)`}>
        <clipPath id={`lane-${i}`}><rect x="0" y="0" width={LANE_W - 6} height={LANE_H - 6} rx="12" /></clipPath>
        <g clipPath={`url(#lane-${i})`}>
          <rect x="0" y="0" width={LANE_W} height={LANE_H} fill="#0b1224" />
          <rect x="0" y={GROUND} width={LANE_W} height={LANE_H - GROUND} fill={g.fill} />
          {groundMarks(s.ground, 0, LANE_W - 6)}
          <rect x="0" y={GROUND - 2} width={LANE_W} height="4" fill="#0f172a" opacity="0.5" />
        </g>
        <g transform={`translate(${shift}, 0)`}>
          {diggerPic(s.digger)}
          {!k && <rect x={HUB_X - 30} y={GROUND - 36} width="60" height="36" rx="6" fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="6 5" />}
          <circle id={`arm-${i + 1}`} cx={HUB_X} cy={REST_Y - 30} r="6" fill="#475569" />
          {showPress && k && !t && Array.from({ length: EDGES[k].w }, (_, u) => {
            const x = HUB_X - (EDGES[k].w * UNIT) / 2 + UNIT / 2 + u * UNIT;
            const len = Math.min(84, 6 + p * 7);
            return (
              <g key={u} style={{ pointerEvents: 'none' }}>
                <line x1={x} y1={GROUND + 5} x2={x} y2={GROUND + 5 + len} stroke="#0f172a" strokeWidth="6" strokeLinecap="round" />
                <line x1={x} y1={GROUND + 5} x2={x} y2={GROUND + 5 + len} stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
                <path d={`M ${x - 5} ${GROUND + len} L ${x} ${GROUND + 8 + len} L ${x + 5} ${GROUND + len}`} fill="none" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })}
          {s.truck > 0 && (
            <g>
              <rect x={TRUCK_X - 8} y={GROUND - 30} width={s.truck * UNIT + 16} height="14" rx="3" fill="#475569" stroke="#94a3b8" strokeWidth="2" />
              <rect x={TRUCK_X + s.truck * UNIT + 10} y={GROUND - 58} width="40" height="42" rx="6" fill="#38bdf8" stroke="#0369a1" strokeWidth="2" />
              <rect x={TRUCK_X + s.truck * UNIT + 22} y={GROUND - 52} width="22" height="16" rx="3" fill="#e0f2fe" />
              {[TRUCK_X + 10, TRUCK_X + s.truck * UNIT + 28].map(x => <circle key={x} cx={x} cy={GROUND - 9} r="9" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />)}
              {Array.from({ length: s.truck }, (_, u) => (
                <rect key={u} x={TRUCK_X + u * UNIT} y={GROUND - 30 - UNIT} width={UNIT} height={UNIT}
                  fill={u < filled ? g.dirt : 'none'} stroke={u < filled ? '#0f172a' : '#cbd5e1'} strokeWidth="1.5" strokeDasharray={u < filled ? undefined : '4 3'} />
              ))}
            </g>
          )}
        </g>
        <rect x={LANE_W / 2 - 70} y={LANE_H - 44} width="140" height="30" rx="15" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
        <text x={LANE_W / 2} y={LANE_H - 24} textAnchor="middle" fontSize="16" fill="#e2e8f0">{g.label}</text>
      </g>
    );
  };

  // The sleeve at the end of the arm is drawn over the edge's shank, so the shank slides inside it.
  const sleeve = i => {
    const r = restAt(i);
    return <rect key={`sleeve-${i}`} x={r.x - 13} y="104" width="26" height="50" rx="5" fill="#475569" stroke="#94a3b8" strokeWidth="2" style={{ pointerEvents: 'none' }} />;
  };

  const item = key => {
    const at = where(key);
    const hw = Math.max((EDGES[key].w * UNIT) / 2, 24);
    const a = onArm.indexOf(key);
    const t = a >= 0 ? tries[a] : null;
    return (
      <g key={key} id={`edge-${key}`} transform={`translate(${at.x}, ${at.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
        onPointerDown={e => onDown(key, e)} onPointerCancel={() => { dragRef.current = null; setDrag(null); }}>
        <g style={{ transform: `translateY(${t && t.digs ? SINK : 0}px)`, transition: 'transform 0.8s ease-in' }}>
          <g key={t ? t.n : 0}>
            {t && !t.digs && <animateTransform attributeName="transform" type="translate" values="0 0;0 5;0 0;0 5;0 0" dur="0.9s" fill="freeze" />}
            <rect x={-hw} y="-100" width={hw * 2} height="126" fill="transparent" />
            {edgePic(key)}
          </g>
        </g>
      </g>
    );
  };

  const dragging = drag && drag.x !== undefined ? drag.key : null;
  return (
    <Panel title="Dig Site" caption={testDig ? 'Drag a bucket edge onto the end of an arm. Tap it there to let the digger push.' : 'Drag a bucket edge onto the end of an arm, or back to the tray.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        {sites.map(lane)}
        <rect x="3" y={TRAY_Y} width={W - 6} height={TRAY_H - 6} rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {tray.map((k, i) => onArm.includes(k) || dragging === k
          ? <rect key={`slot-${k}`} x={slot(i).x - (EDGES[k].w * UNIT) / 2} y={slot(i).y - 10} width={EDGES[k].w * UNIT} height="34" rx="3"
              fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
          : null)}
        {tray.map(k => item(k))}
        {sites.map((_, i) => sleeve(i))}
      </svg>
    </Panel>
  );
}
