function Display({ params, lumina }) {
  // A side view of a yard. A plank leans from the ground up to a truck's bed; its top stays on the truck. The child
  // drags the plank's foot along the ground to make the ramp longer and gentler, or shorter and steeper. Roll sends a
  // worker pushing a barrel up: a push that is too weak for the ramp's steepness gets part way and rolls back.
  // The goal is the build: the ramp's rise over run is at or below what this push and this barrel allow.
  // params.worker 'strong' | 'weak', params.barrel 'light' | 'heavy', params.heights [bed height, other bed height],
  // params.start (starting run in px), params.wall (the yard's left edge, a brick wall) or null.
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
  // A length of timber from (x1, y1) to (x2, y2), w thick, with its grain.
  const timber = (x1, y1, x2, y2, w, key) => {
    const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    return (
      <g key={key} transform={`translate(${x1} ${y1}) rotate(${a})`} style={{ pointerEvents: 'none' }}>
        <rect x={-w / 3} y={-w / 2} width={L + w * 0.66} height={w} rx={w * 0.22} fill="#8a4d1a" stroke="#f0b574" strokeWidth="1.6" />
        <path d={`M ${w * 0.2} ${-w * 0.14} H ${L * 0.6} M ${L * 0.3} ${w * 0.16} H ${L - w * 0.2}`} stroke="#4e270b" strokeWidth={Math.max(0.8, w * 0.09)} strokeLinecap="round" />
        <path d={`M 0 ${-w * 0.32} H ${L}`} stroke="#ffd9a8" strokeOpacity="0.45" strokeWidth={Math.max(0.8, w * 0.1)} strokeLinecap="round" />
      </g>
    );
  };

  const worker = params?.worker === 'weak' ? 'weak' : 'strong';
  const barrel = params?.barrel === 'heavy' ? 'heavy' : 'light';
  const heights = Array.isArray(params?.heights) && params.heights.length ? params.heights.slice(0, 2) : [60];
  const startRun = Number(params?.start) || 40;
  const wall = params?.wall ?? null;

  const GROUND = 320, TX = 470, STEP = 10;
  const MIN_RUN = 30;
  const VIEW = [152, 118, 520, 286]; // the part of the yard the child works in, filling the stage
  const leftEdge = wall !== null ? wall + 14 : 190;
  const maxRun = TX - leftEdge;
  const allow = (worker === 'strong' ? 1 : 0.5) * (barrel === 'heavy' ? 0.5 : 1);

  const [run, setRun] = useState(Math.min(maxRun, startRun));
  const [bed, setBed] = useState(0);
  const [drag, setDrag] = useState(null);
  const [roll, setRoll] = useState({ n: 0, t: 0 });
  const svgRef = useRef(null);
  const dragging = useRef(false);

  const H = heights[bed];
  const slope = H / run;
  const ok = slope <= allow + 1e-9;

  const steepWord = slope > 1.2 ? 'very steep' : slope > 0.7 ? 'steep' : slope > 0.4 ? 'gentle' : 'very gentle';
  const lastRoll = roll.n === 0 ? 'not rolled yet' : roll.t < 1 ? 'rolling' : ok ? 'the barrel got onto the truck' : 'the barrel rolled back down';

  useEffect(() => {
    lumina.goal(ok && run <= maxRun);
    lumina.scene({
      worker: worker === 'strong' ? 'a strong worker (long push arrow)' : 'a weaker worker (short push arrow)',
      barrel: barrel === 'heavy' ? 'a heavy barrel' : 'a light barrel',
      truckBed: heights.length > 1 ? (bed === 0 ? 'raised (it can be lowered)' : 'lowered (it can be raised)') : 'fixed height',
      ramp: steepWord,
      rampFootIsAtTheWall: wall !== null && run >= maxRun,
      lastRoll,
    });
  }, [run, bed, roll.n, roll.t >= 1]);

  useEffect(() => {
    if (!roll.n) return;
    let raf, start;
    const step = (ts) => {
      if (start === undefined) start = ts;
      const k = Math.min(1, (ts - start) / 1800);
      setRoll((r) => ({ ...r, t: k }));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [roll.n]);

  const stopRoll = () => setRoll({ n: 0, t: 0 });
  const down = (e) => { e.currentTarget.setPointerCapture(e.pointerId); dragging.current = true; stopRoll(); };
  const move = (e) => {
    if (!dragging.current || !svgRef.current) return;
    const p = svgPoint(svgRef.current, e);
    setDrag(Math.max(MIN_RUN, Math.min(maxRun, TX - p.x)));
  };
  const up = () => {
    if (!dragging.current) return;
    dragging.current = false;
    if (drag !== null) setRun(Math.max(MIN_RUN, Math.min(maxRun, Math.round(drag / STEP) * STEP)));
    setDrag(null);
  };
  const flipBed = () => { if (heights.length < 2) return; stopRoll(); setBed((b) => 1 - b); };

  const r = drag ?? run;
  const footX = TX - r, topY = GROUND - H;
  const len = Math.hypot(r, H), ux = r / len, uy = -H / len;

  // The barrel waits on the plank just above its foot (a0); Roll carries it up, and a push too weak for the
  // slope stops part way and rolls back to a0. The worker stands behind it, on the plank or the ground.
  const bR = barrel === 'heavy' ? 22 : 17;
  const a0 = Math.min(0.5, (bR + 34) / len);
  let along = a0, onBed = false;
  if (roll.n) {
    const t = roll.t;
    if (ok) { along = a0 + (1 - a0) * Math.min(1, t / 0.75); onBed = t > 0.78; }
    else {
      const reach = Math.max(a0 + 0.1, Math.min(0.85, allow / slope));
      const k = t < 0.55 ? t / 0.55 : t < 0.65 ? 1 : 1 - (t - 0.65) / 0.35;
      along = a0 + (reach - a0) * k;
    }
  }
  const at = (a) => a >= 0
    ? { x: footX + (TX - footX) * a, y: GROUND - 4 + (topY + 2 - (GROUND - 4)) * a }
    : { x: footX + a * len, y: GROUND };
  const pb = at(along);
  const cx = onBed ? TX + 88 : pb.x + uy * (bR + 6);
  const cy = onBed ? topY - bR : pb.y - ux * (bR + 6);
  const pw = onBed ? { x: TX + 38, y: topY } : at(along - (bR + 22) / len);
  const wx = pw.x, wy = Math.min(GROUND, pw.y);
  const pushing = !onBed && (roll.n === 0 || ok || roll.t < 0.6 || roll.t >= 1);
  const arrowLen = worker === 'strong' ? 60 : 26;
  const aex = cx - ux * 4 + uy * (bR + 34), aey = cy - uy * 4 - ux * (bR + 34);
  const ax0 = aex - ux * arrowLen, ay0 = aey - uy * arrowLen;
  const dirx = ux, diry = uy;

  return (
    <Panel title="Barrel Ramp" caption={'Drag the foot of the plank along the ground.' + (heights.length > 1 ? ' Tap the truck bed to raise or lower it.' : '') + ' Roll tries the push.'}>
      <svg ref={svgRef} viewBox={VIEW.join(' ')} onPointerMove={move} onPointerUp={up}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <g transform="translate(152 118)">{night(520, 286, GROUND - 118)}</g>
        {earth(152, GROUND, 520, 84)}
        {wall !== null ? (
          <g>
            {Array.from({ length: 8 }, (_, k) => (
              <rect key={k} x={wall - 18 + (k % 2) * 6} y={GROUND - 22 * (k + 1)} width="24" height="20" rx="2" fill="#8f3d20" stroke="#f0a98a" strokeWidth="1.2" />
            ))}
          </g>
        ) : null}

        <g id="truck" onClick={flipBed} style={{ cursor: heights.length > 1 ? 'pointer' : 'default' }}>
          {paint('#64748b', <path d={`M ${TX} ${topY} H ${TX + 122} V ${topY + 13} H ${TX + 4} Z`} />)}
          <rect x={TX + 6} y={topY + 14} width="114" height={Math.max(4, GROUND - topY - 38)} fill="#1b2740" stroke="#6f84aa" strokeWidth="1.4" />
          {GROUND - topY > 54 ? <path d={Array.from({ length: 4 }, (_, k) => `M ${TX + 14 + k * 26} ${topY + 18} L ${TX + 38 + k * 26} ${GROUND - 28} M ${TX + 38 + k * 26} ${topY + 18} L ${TX + 14 + k * 26} ${GROUND - 28}`).join(' ')} stroke="#6f84aa" strokeWidth="2.4" /> : null}
          {cab(TX + 126, GROUND - 134, 66, 112)}
          <rect x={TX + 2} y={GROUND - 26} width="136" height="7" rx="2" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
          <path d={`M ${TX + 122} ${GROUND - 118} v 22`} stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
          {tyre(TX + 30, GROUND - 17, 17)}{tyre(TX + 152, GROUND - 17, 17)}
          {heights.length > 1 ? (
            <g>
              <circle cx={TX + 60} cy={topY + 7} r="22" fill="#334155" stroke="#e2e8f0" strokeWidth="2.5" />
              <text x={TX + 60} y={topY + 8} textAnchor="middle" dominantBaseline="middle" fontSize="24" fontWeight="800" fill="#f8fafc">{bed === 0 ? '↓' : '↑'}</text>
            </g>
          ) : null}
        </g>

        {timber(footX, GROUND - 4, TX + 4, topY + 2, 11)}

        <g style={{ pointerEvents: 'none' }}>
          {paint(barrel === 'heavy' ? '#5e2a10' : '#a05a22', <circle cx={cx} cy={cy} r={bR} />)}
          <g transform={`rotate(${((cx - footX) / bR) * 57} ${cx} ${cy})`}>
            {[-0.5, 0, 0.5].map(k => <path key={k} d={`M ${cx + bR * k} ${cy - bR * Math.sqrt(1 - k * k) * 0.86} V ${cy + bR * Math.sqrt(1 - k * k) * 0.86}`} stroke="#3a1a08" strokeWidth="1.8" />)}
          </g>
          <circle cx={cx} cy={cy} r={bR * 0.88} fill="none" stroke="#aab7cd" strokeWidth="2.6" />
          {barrel === 'heavy' ? <text x={cx} y={cy + 5} textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff" stroke="#2a1206" strokeWidth="3" paintOrder="stroke">HEAVY</text> : null}
          <g transform={`translate(${wx - 6} ${wy + 2}) scale(-1 1)`}><Drawn x="0" y="0" textAnchor="middle" fontSize="60">🚶</Drawn></g>
          {pushing ? (
            <g>
              <line x1={ax0} y1={ay0} x2={ax0 + dirx * arrowLen} y2={ay0 + diry * arrowLen} stroke="#f472b6" strokeWidth="6" strokeLinecap="round" />
              <path d={`M ${ax0 + dirx * (arrowLen + 12)} ${ay0 + diry * (arrowLen + 12)} l ${-dirx * 14 + diry * 8} ${-diry * 14 - dirx * 8} l ${-diry * 16} ${dirx * 16} Z`} fill="#f472b6" />
            </g>
          ) : null}
        </g>
        <g id="foot" onPointerDown={down} style={{ cursor: 'grab', touchAction: 'none' }}>
          <circle cx={footX} cy={GROUND - 4} r="24" fill="transparent" />
          <circle cx={footX} cy={GROUND - 4} r="13" fill="#22d3ee" stroke="#0e7490" strokeWidth="3" />
          <text x={footX} y={GROUND + 26} textAnchor="middle" fontSize="18" fill="#a5f3fc">⟷</text>
        </g>
        <g id="roll" onClick={() => { if (!dragging.current) setRoll((p) => ({ n: p.n + 1, t: 0 })); }} style={{ cursor: 'pointer' }}>
          <rect x="560" y="340" width="100" height="48" rx="12" fill="#334155" stroke="#94a3b8" />
          <text x="610" y="365" textAnchor="middle" dominantBaseline="middle" fontSize="19" fontWeight="700" fill="#e2e8f0">▶ Roll</text>
        </g>
      </svg>
    </Panel>
  );
}
