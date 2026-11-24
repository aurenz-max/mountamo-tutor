function Display({ params, lumina }) {
  // The solar system seen from above: the Sun in the middle and the planets' round paths. Every planet goes around
  // the Sun the same way (the arrow by Earth). One trip of Earth all the way around is one year; a planet farther out
  // goes slower on a longer path, so in one Earth year Mars gets about half way around and Jupiter only a little way.
  // Angles: degrees counter-clockwise from the right of the picture; every planet starts at params.start (default the
  // bottom, 270).
  // params.move: the planets the child drags; params.earthDone: Earth has already made one trip (drawn, not movable);
  // params.want: 'year' | 'half' (Earth) or 'oneEarthYear' (each moved planet where it gets to in one Earth year).
  const ALL = ['Earth', 'Mars', 'Jupiter'];
  const move = (Array.isArray(params?.move) && params.move.length ? params.move : ['Earth']).filter((n) => ALL.includes(n));
  const earthDone = params?.earthDone === true;
  const want = params?.want === 'half' || params?.want === 'oneEarthYear' ? params.want : 'year';
  const shown = ALL.filter((n) => n === 'Earth' || move.includes(n));

  const W = 680, H = 540, CX = 340, CY = 276;
  const START = typeof params?.start === 'number' ? params.start : 270;
  const ORBIT = { Earth: shown.length === 1 ? 165 : 105, Mars: 170, Jupiter: 215 };
  const LOOK = { Earth: { r: 15, fill: '#3b82f6' }, Mars: { r: 12, fill: '#ef4444' }, Jupiter: { r: 26, fill: '#d6a46b' } };
  // How far each planet goes around in one Earth year (degrees), for the record only.
  const FAIR = { Mars: [90, 270], Jupiter: [8, 80] };

  const [gone, setGone] = useState({ Earth: 0, Mars: 0, Jupiter: 0 });
  const rad = (d) => (d * Math.PI) / 180;
  const pt = (n, a) => ({ x: CX + ORBIT[n] * Math.cos(rad(a)), y: CY - ORBIT[n] * Math.sin(rad(a)) });
  const at = (n) => START + (n === 'Earth' && earthDone ? 360 : gone[n]);

  const howFar = (d) => {
    if (d < -10) return 'moved backward, against the arrow';
    if (d < 20) return 'still at its start';
    if (d < 70) return 'a little way around';
    if (d < 115) return 'about a quarter of the way around';
    if (d < 155) return 'more than a quarter of the way around';
    if (d < 205) return 'about half way around';
    if (d < 250) return 'more than half way around';
    if (d < 295) return 'about three quarters of the way around';
    if (d < 335) return 'almost all the way around';
    if (d < 385) return 'all the way around once, back at its start';
    return 'more than once around';
  };

  useEffect(() => {
    const e = earthDone ? 360 : gone.Earth;
    let met = false;
    if (want === 'year') met = e >= 330 && e <= 390;
    else if (want === 'half') met = e >= 150 && e <= 210;
    else if (move.includes('Mars') && move.includes('Jupiter')) {
      // Both outer planets: the relation is the idea (Mars short of a full trip, Jupiter on its way but less far than
      // Mars); a 6-year-old is not given the periods, so the exact share of a trip is not asked here.
      met = gone.Mars >= 20 && gone.Mars <= 300 && gone.Jupiter >= 8 && gone.Jupiter <= gone.Mars - 10;
    } else met = move.every((n) => gone[n] >= FAIR[n][0] && gone[n] <= FAIR[n][1]);
    lumina.goal(met);
    const trips = {};
    shown.forEach((n) => { trips[n] = howFar(n === 'Earth' ? e : gone[n]); });
    lumina.scene({
      view: 'from above: the Sun in the middle and ' + shown.join(', ') + ' on round paths around it, farther ones on bigger paths; an arrow shows the way the planets go; a dashed ring marks where each planet started',
      planets: trips,
      startRing: 'the dashed rings are ' + (['to the right of', 'above', 'to the left of', 'below'][Math.round((((START % 360) + 360) % 360) / 90) % 4]) + ' the Sun',
      earthTrail: earthDone ? 'Earth has made one whole trip around the Sun, drawn as a line' : undefined,
    });
  }, [gone]);

  const drag = (n) => (p) => {
    if (Math.abs(Math.hypot(p.x - CX, p.y - CY) - ORBIT[n]) > 55) return;
    const a = (Math.atan2(CY - p.y, p.x - CX) * 180) / Math.PI;
    setGone((g) => {
      const now = START + g[n];
      let d = (((a - now) % 360) + 540) % 360 - 180;
      return { ...g, [n]: Math.max(-90, Math.min(420, g[n] + d)) };
    });
  };

  const trail = (n, d) => {
    if (Math.abs(d) < 2) return null;
    const pts = [];
    const steps = Math.max(2, Math.ceil(Math.abs(d) / 4));
    for (let i = 0; i <= steps; i++) { const q = pt(n, START + (d * i) / steps); pts.push(q.x.toFixed(1) + ' ' + q.y.toFixed(1)); }
    return 'M ' + pts.join(' L ');
  };

  const drawPlanet = (n) => {
    const L = LOOK[n];
    return (
      <g>
        <circle cx="0" cy="0" r={L.r} fill={L.fill} stroke="#0f172a" strokeWidth="1.5" />
        {n === 'Earth' && <path d="M -5 -9 q 8 2 7 10 q -6 3 -9 -2 Z" fill="#4ade80" />}
        {n === 'Jupiter' && <line x1={-L.r + 3} y1="-6" x2={L.r - 3} y2="-6" stroke="#92400e" strokeWidth="3" />}
        {n === 'Jupiter' && <line x1={-L.r + 2} y1="6" x2={L.r - 2} y2="6" stroke="#b45309" strokeWidth="3" />}
      </g>
    );
  };

  const spots = [];
  shown.forEach((n) => { for (let a = 0; a < 360; a += 30) spots.push({ id: n.toLowerCase() + '-at-' + a, ...pt(n, a) }); });
  const arrowAt = pt('Earth', START + 28), arrowTo = pt('Earth', START + 48);
  const TRAIL = { Earth: '#22d3ee', Mars: '#f472b6', Jupiter: '#fbbf24' };

  return (
    <Panel title="Around the Sun" caption="Drag a planet along its path.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        {[[40, 40], [620, 60], [90, 500], [600, 480], [560, 200], [120, 220], [480, 30], [200, 520]].map(([x, y], k) => (
          <circle key={k} cx={x} cy={y} r="1.6" fill="#e2e8f0" opacity="0.6" />
        ))}
        {shown.map((n) => (
          <circle key={'o' + n} cx={CX} cy={CY} r={ORBIT[n]} fill="none" stroke="#64748b" strokeOpacity="0.8" strokeWidth="2.5" strokeDasharray="6 5" />
        ))}
        <circle cx={CX} cy={CY} r="42" fill="#fbbf24" stroke="#fde68a" strokeWidth="3" />
        <text x={CX} y={CY + 6} fill="#78350f" fontSize="17" fontWeight="700" textAnchor="middle">Sun</text>

        <path d={'M ' + arrowAt.x + ' ' + arrowAt.y + ' A ' + ORBIT.Earth + ' ' + ORBIT.Earth + ' 0 0 0 ' + arrowTo.x + ' ' + arrowTo.y} fill="none" stroke="#cbd5e1" strokeWidth="3" />
        <g transform={'translate(' + arrowTo.x + ' ' + arrowTo.y + ') rotate(' + (-(START + 48) - 90) + ')'}>
          <path d="M 0 0 L -12 -6 L -12 6 Z" fill="#cbd5e1" />
        </g>

        {shown.map((n) => {
          const s = pt(n, START);
          return <circle key={'start' + n} cx={s.x} cy={s.y} r={LOOK[n].r + 7} fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />;
        })}
        {shown.map((n) => {
          const d = n === 'Earth' && earthDone ? 360 : gone[n];
          const path = trail(n, d);
          return path && <path key={'t' + n} d={path} fill="none" stroke={TRAIL[n]} strokeOpacity="0.85" strokeWidth="4" strokeLinecap="round" />;
        })}
        {spots.map((s) => <circle key={s.id} id={s.id} cx={s.x} cy={s.y} r="1" fill="transparent" pointerEvents="none" />)}

        {shown.map((n) => {
          const p = pt(n, at(n));
          // Jupiter's name sits beside it: above it, at the bottom start, it covered Mars.
          const label = n === 'Jupiter'
            ? <text x={p.x + LOOK[n].r + 8} y={p.y + 5} fill="#e2e8f0" fontSize="15" fontWeight="600" textAnchor="start" pointerEvents="none">{n}</text>
            : <text x={p.x} y={p.y - LOOK[n].r - 8} fill="#e2e8f0" fontSize="15" fontWeight="600" textAnchor="middle" pointerEvents="none">{n}</text>;
          if (!move.includes(n)) return <g key={n}><g transform={'translate(' + p.x + ' ' + p.y + ')'}>{drawPlanet(n)}</g>{label}</g>;
          return (
            <g key={n}>
              <Handle id={n.toLowerCase()} x={p.x} y={p.y} r={Math.max(LOOK[n].r, 24)} onDrag={drag(n)} onDrop={drag(n)}>{drawPlanet(n)}</Handle>
              {label}
            </g>
          );
        })}
      </svg>
    </Panel>
  );
}
