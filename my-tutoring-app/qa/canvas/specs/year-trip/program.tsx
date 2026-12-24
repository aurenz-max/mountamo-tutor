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

  // The worlds in Lumina's look, one drawing each for every canvas about space: ball3(name, r) is a lit ball round 0,0.
  const LOOK3 = {
    Earth: ['#1d5fd0', '#9cc9ff'], Mars: ['#c04a28', '#ffb596'],
    Jupiter: ['#dcb88c', '#ffe8c8'], 
  };
  const FACE3 = {
    Earth: <g><path d="M -62 -52 Q -34 -78 -8 -66 Q 10 -46 -12 -34 Q -20 -14 -38 -18 Q -46 -4 -32 6 Q -8 8 -6 30 Q -14 60 -30 76 Q -46 52 -52 24 Q -70 0 -76 -20 Z M 20 -46 Q 46 -60 66 -42 Q 80 -14 70 12 Q 52 40 36 22 Q 30 0 18 -6 Q 6 -26 20 -46 Z M 52 50 q 14 -8 22 0 q -8 14 -20 12 Z" fill="#2f9e5b" stroke="#8ee6ae" strokeWidth="2.4" strokeLinejoin="round" /><path d="M -84 10 Q -62 2 -44 14 M 4 44 Q 30 34 56 40 M -14 -52 Q 10 -62 30 -58" stroke="#fff" strokeOpacity="0.6" strokeWidth="7" fill="none" strokeLinecap="round" /></g>,
    Mars: <g><path d="M -92 -10 Q -52 -34 -16 -12 Q 20 -2 46 -22 Q 72 -26 96 -8 Q 70 18 34 14 Q 6 30 -26 18 Q -62 26 -92 -10 Z M -30 52 Q 6 38 40 54 Q 14 70 -30 52 Z" fill="#7f2d18" fillOpacity="0.75" /><path d="M -38 -92 Q 0 -72 38 -92 L 0 -112 Z M -24 97 Q 0 86 24 97 L 0 110 Z" fill="#fff4ec" /><circle cx="-34" cy="-46" r="9" fill="#a13a1e" stroke="#ef9270" strokeWidth="3" /></g>,
    Jupiter: <g><g fill="none"><path d="M -100 -58 Q 0 -48 100 -58" stroke="#b5794a" strokeWidth="13" /><path d="M -100 -26 Q 0 -14 100 -26" stroke="#96502b" strokeWidth="18" /><path d="M -100 6 Q 0 18 100 6" stroke="#f6dfbd" strokeWidth="13" /><path d="M -100 34 Q 0 48 100 34" stroke="#a65d31" strokeWidth="16" /><path d="M -100 66 Q 0 80 100 66" stroke="#c08a5a" strokeWidth="10" /></g><ellipse cx="36" cy="38" rx="20" ry="12" fill="#c43d22" stroke="#ffd9bd" strokeWidth="4" /></g>,
  };
  const space3Defs = <defs key="d3"><clipPath id="ball3"><circle r="100" /></clipPath><radialGradient id="sun3" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff3b8" /><stop offset="0.55" stopColor="#fdd94a" /><stop offset="0.86" stopColor="#fbb42a" /><stop offset="1" stopColor="#f08c1c" /></radialGradient></defs>;
  const ball3 = (n, r, flat) => <g style={{ pointerEvents: 'none' }}><g transform={`scale(${r / 100})`}><circle r="100" fill={LOOK3[n][0]} /><g clipPath="url(#ball3)">{FACE3[n]}</g>{!flat && <circle r="100" fill={Art.fill.sheen} />}</g><circle r={r} fill="none" stroke={LOOK3[n][1]} strokeWidth={Math.min(2, 0.9 + r / 40)} /></g>;
  // The half turned away from the Sun, when the Sun is on the left.
  const night3 = r => <path d={`M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} Z`} fill="#040a1f" opacity="0.76" style={{ pointerEvents: 'none' }} />;
  const sunBall = (x, y, r) => <g style={{ pointerEvents: 'none' }}><circle cx={x} cy={y} r={r * 1.45} fill={Art.fill.glow} opacity="0.7" /><circle cx={x} cy={y} r={r} fill="url(#sun3)" stroke="#fff0b0" strokeWidth="2" /></g>;
  const space3 = (w, h) => <g style={{ pointerEvents: 'none' }}><Art.Defs />{space3Defs}<Art.Sky w={w} h={h} time="night" /><rect width={w} height={h} fill="#040a1f" opacity="0.35" /></g>;
  const drawPlanet = (n) => {
    const L = LOOK[n];
    return (
      <g>
        {ball3(n, L.r)}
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
        {space3(W, H)}
        {[[40, 40], [620, 60], [90, 500], [600, 480], [560, 200], [120, 220], [480, 30], [200, 520]].map(([x, y], k) => (
          <circle key={k} cx={x} cy={y} r="1.6" fill="#e2e8f0" opacity="0.6" />
        ))}
        {shown.map((n) => (
          <circle key={'o' + n} cx={CX} cy={CY} r={ORBIT[n]} fill="none" stroke="#8fb4e8" strokeOpacity="0.55" strokeWidth="2.5" strokeDasharray="6 5" />
        ))}
        {sunBall(CX, CY, 42)}
        <text x={CX} y={CY + 6} fill="#78350f" fontSize="17" fontWeight="700" textAnchor="middle">Sun</text>

        <path d={'M ' + arrowAt.x + ' ' + arrowAt.y + ' A ' + ORBIT.Earth + ' ' + ORBIT.Earth + ' 0 0 0 ' + arrowTo.x + ' ' + arrowTo.y} fill="none" stroke="#cbd5e1" strokeWidth="3" />
        <g transform={'translate(' + arrowTo.x + ' ' + arrowTo.y + ') rotate(' + (-(START + 48) - 90) + ')'}>
          <path d="M 0 0 L -12 -6 L -12 6 Z" fill="#cbd5e1" />
        </g>

        {shown.map((n) => {
          const s = pt(n, START);
          return <circle key={'start' + n} cx={s.x} cy={s.y} r={LOOK[n].r + 7} fill="none" stroke="#8fb4e8" strokeWidth="2" strokeDasharray="6 5" />;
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
