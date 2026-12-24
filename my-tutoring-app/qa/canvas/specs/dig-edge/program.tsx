function Display({ params, lumina }) {
  // One or two dig sites, seen from the side with the ground cut away. Each site: a digger whose arm ends in a sleeve,
  // and ground of one kind. The child drags a bucket edge from the tray into the sleeve. The digger's push is spread
  // along the edge: push / edge width is how hard each spot of the edge presses, and the edge cuts in only when that
  // is at least the ground's hardness. A wider edge carries more dirt per scoop (one block per unit of width).
  // params.sites: [{ ground: 'sand' | 'clay' | 'stone', digger: 'small' | 'big', truck: 0 | blocks one scoop must fill }]
  // params.tray: edge keys ('wide' | 'mid' | 'point'). params.testDig: a tap on a fitted edge makes the digger push.
  // params.showPress: draw how hard each spot of a fitted edge presses (one arrow per unit of width).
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
  // A steel box beam of a digger's arm along a path.
  const beam = (d, w, key) => (
    <g key={key} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }}>
      <path d={d} stroke="#ffd766" strokeOpacity="0.14" strokeWidth={w + 11} /><path d={d} stroke="#ffdf87" strokeWidth={w + 3.4} />
      <path d={d} stroke="#b87409" strokeWidth={w} /><path d={d} stroke="#e9a920" strokeWidth={w * 0.62} transform={`translate(0 ${-w * 0.14})`} />
      <path d={d} stroke="#ffe08a" strokeOpacity="0.75" strokeWidth={Math.max(1, w * 0.13)} transform={`translate(0 ${-w * 0.27})`} />
    </g>
  );
  // An oil ram: a dark barrel and a bright rod.
  const ram = (x1, y1, x2, y2, w = 6) => {
    const mx = x1 + (x2 - x1) * 0.55, my = y1 + (y2 - y1) * 0.55;
    return <g strokeLinecap="round" style={{ pointerEvents: 'none' }}><line x1={mx} y1={my} x2={x2} y2={y2} stroke="#e2e8f0" strokeWidth={w * 0.45} /><line x1={x1} y1={y1} x2={mx} y2={my} stroke="#a9b8d0" strokeWidth={w + 1.6} /><line x1={x1} y1={y1} x2={mx} y2={my} stroke="#3b4a66" strokeWidth={w} /></g>;
  };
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

  const DIGGERS = { small: { push: 6, name: 'a small digger' }, big: { push: 12, name: 'a big digger' } };
  const GROUNDS = {
    sand: { hard: 1, name: 'soft sand', label: 'sand', fill: '#8a6a32', dirt: '#d9b565' },
    clay: { hard: 2, name: 'firm clay', label: 'clay', fill: '#74351f', dirt: '#b8623c' },
    stone: { hard: 5, name: 'hard stony ground', label: 'stony ground', fill: '#3d4a61', dirt: '#8492ab' },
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
        <rect x="-5" y="-100" width="10" height="92" fill="#475569" stroke="#cbd5e1" strokeWidth="1.5" />
        {paint('#7687a3', <path d={`M ${-hw} -10 L ${hw} -10 L ${hw} 24 L ${-hw} 24 Z`} />)}
        <line x1={-hw} y1="23" x2={hw} y2="23" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" />
      </g>
    );
  };

  const groundMarks = (kind, x0, w) => {
    const n = Math.floor(w / 34);
    if (kind === 'sand') return Array.from({ length: n * 3 }, (_, s) =>
      <circle key={s} cx={x0 + 12 + ((s * 53) % (w - 20))} cy={GROUND + 14 + ((s * 37) % 92)} r="2" fill="#e8cd8c" opacity="0.75" />);
    if (kind === 'clay') return Array.from({ length: 5 }, (_, s) =>
      <line key={s} x1={x0} y1={GROUND + 20 + s * 20} x2={x0 + w} y2={GROUND + 26 + s * 20} stroke="#c2714c" strokeOpacity="0.6" strokeWidth="2.4" />);
    return Array.from({ length: n * 2 }, (_, s) =>
      <ellipse key={s} cx={x0 + 20 + ((s * 71) % (w - 36))} cy={GROUND + 18 + ((s * 43) % 84)} rx={10 + (s % 3) * 3} ry={7 + (s % 2) * 3}
        fill={s % 2 ? '#7a879e' : '#566279'} stroke="#b6c2d8" strokeOpacity="0.7" strokeWidth="1.6" />);
  };

  const diggerPic = kind => {
    const big = kind === 'big';
    return (
      <g>
        {ram(big ? 74 : 72, big ? 112 : 128, 118, 82, big ? 11 : 8)}
        {beam(`M ${big ? 46 : 52} ${big ? 138 : 152} L 150 55 L ${HUB_X} 122`, big ? 19 : 12)}
        {pin(150, 55, big ? 9 : 7)}
        <g transform={`translate(70, ${GROUND}) scale(${(big ? 1.28 : 1) * 1.45})`}>{digger(0, 0, 1)}</g>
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
          {night(LANE_W, LANE_H, GROUND)}
          <rect x="0" y={GROUND} width={LANE_W} height={LANE_H - GROUND} fill={g.fill} /><rect x="0" y={GROUND} width={LANE_W} height={LANE_H - GROUND} fill={Art.fill.shade} />
          {groundMarks(s.ground, 0, LANE_W - 6)}
          <rect x="0" y={GROUND - 1} width={LANE_W} height="2" fill={g.dirt} />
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
              {paint('#64748b', <path d={`M ${TRUCK_X - 8} ${GROUND - 30} H ${TRUCK_X + s.truck * UNIT + 8} V ${GROUND - 16} H ${TRUCK_X - 4} Z`} />)}
              {cab(TRUCK_X + s.truck * UNIT + 9, GROUND - 62, 42, 48)}
              {[TRUCK_X + 10, TRUCK_X + s.truck * UNIT + 28].map(x => tyre(x, GROUND - 10, 10, x))}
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
    return <rect key={`sleeve-${i}`} x={r.x - 13} y="104" width="26" height="50" rx="5" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.6" style={{ pointerEvents: 'none' }} />;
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
        <Art.Defs />
        <rect width={W} height={H} fill="#0b1224" />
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
