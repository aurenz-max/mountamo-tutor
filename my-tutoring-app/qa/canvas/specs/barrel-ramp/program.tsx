function Display({ params, lumina }) {
  // A side view of a yard. A plank leans from the ground up to a truck's bed; its top stays on the truck. The child
  // drags the plank's foot along the ground to make the ramp longer and gentler, or shorter and steeper. Roll sends a
  // worker pushing a barrel up: a push that is too weak for the ramp's steepness gets part way and rolls back.
  // The goal is the build: the ramp's rise over run is at or below what this push and this barrel allow.
  // params.worker 'strong' | 'weak', params.barrel 'light' | 'heavy', params.heights [bed height, other bed height],
  // params.start (starting run in px), params.wall (the yard's left edge, a brick wall) or null.
  const worker = params?.worker === 'weak' ? 'weak' : 'strong';
  const barrel = params?.barrel === 'heavy' ? 'heavy' : 'light';
  const heights = Array.isArray(params?.heights) && params.heights.length ? params.heights.slice(0, 2) : [60];
  const startRun = Number(params?.start) || 40;
  const wall = params?.wall ?? null;

  const GROUND = 320, TX = 470, STEP = 10;
  const MIN_RUN = 30;
  const leftEdge = wall !== null ? wall + 14 : 34;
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
  const cx = onBed ? TX + 80 : pb.x + uy * (bR + 6);
  const cy = onBed ? topY - bR : pb.y - ux * (bR + 6);
  const pw = onBed ? { x: TX + 38, y: topY } : at(along - (bR + 22) / len);
  const wx = pw.x, wy = Math.min(GROUND, pw.y);
  const pushing = !onBed && (roll.n === 0 || ok || roll.t < 0.6 || roll.t >= 1);
  const arrowLen = worker === 'strong' ? 60 : 26;
  const aex = cx - ux * 4 + uy * (bR + 16), aey = cy - uy * 4 - ux * (bR + 16);
  const ax0 = aex - ux * arrowLen, ay0 = aey - uy * arrowLen;
  const dirx = ux, diry = uy;

  return (
    <Panel title="Barrel Ramp" caption={'Drag the foot of the plank along the ground.' + (heights.length > 1 ? ' Tap the truck bed to raise or lower it.' : '') + ' Roll tries the push.'}>
      <svg ref={svgRef} viewBox="0 0 680 400" onPointerMove={move} onPointerUp={up}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="400" fill="#0f172a" />
        <rect x="0" y={GROUND} width="680" height={400 - GROUND} fill="#3f2d1d" />
        <line x1="0" y1={GROUND} x2="680" y2={GROUND} stroke="#65a30d" strokeWidth="5" />
        {wall !== null ? (
          <g>
            {Array.from({ length: 8 }, (_, k) => (
              <rect key={k} x={wall - 18 + (k % 2) * 6} y={GROUND - 22 * (k + 1)} width="24" height="20" fill="#b45309" stroke="#78350f" />
            ))}
          </g>
        ) : null}

        <g id="truck" onClick={flipBed} style={{ cursor: heights.length > 1 ? 'pointer' : 'default' }}>
          <rect x={TX} y={topY} width="150" height="14" rx="3" fill="#64748b" stroke="#94a3b8" strokeWidth="2" />
          <rect x={TX + 8} y={topY + 14} width="134" height={Math.max(4, GROUND - topY - 40)} fill="#334155" />
          <rect x={TX + 120} y={topY - 50} width="60" height="64" rx="8" fill="#2563eb" stroke="#1d4ed8" strokeWidth="2" />
          <rect x={TX + 140} y={topY - 40} width="30" height="22" rx="3" fill="#bae6fd" />
          <circle cx={TX + 30} cy={GROUND - 16} r="16" fill="#111827" stroke="#9ca3af" strokeWidth="3" />
          <circle cx={TX + 150} cy={GROUND - 16} r="16" fill="#111827" stroke="#9ca3af" strokeWidth="3" />
          {heights.length > 1 ? (
            <g>
              <circle cx={TX + 60} cy={topY + 7} r="22" fill="#334155" stroke="#e2e8f0" strokeWidth="2.5" />
              <text x={TX + 60} y={topY + 8} textAnchor="middle" dominantBaseline="middle" fontSize="24" fontWeight="800" fill="#f8fafc">{bed === 0 ? '↓' : '↑'}</text>
            </g>
          ) : null}
        </g>

        <line x1={footX} y1={GROUND - 4} x2={TX + 4} y2={topY + 2} stroke="#a16207" strokeWidth="12" strokeLinecap="round" />
        <line x1={footX} y1={GROUND - 4} x2={TX + 4} y2={topY + 2} stroke="#ca8a04" strokeWidth="4" strokeLinecap="round" />


        <g style={{ pointerEvents: 'none' }}>
          <circle cx={cx} cy={cy} r={bR} fill={barrel === 'heavy' ? '#7c2d12' : '#b45309'} stroke="#431407" strokeWidth="3" />
          <line x1={cx - bR} y1={cy} x2={cx + bR} y2={cy} stroke="#431407" strokeWidth="2" />
          {barrel === 'heavy' ? <text x={cx} y={cy + 5} textAnchor="middle" fontSize="13" fontWeight="800" fill="#fed7aa">HEAVY</text> : null}
          <g transform={`translate(${wx - 6} ${wy + 2}) scale(-1 1)`}><text x="0" y="0" textAnchor="middle" fontSize="54">🚶</text></g>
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
