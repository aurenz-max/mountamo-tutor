function Display({ params, lumina }) {
  // Saturn as we see it from Earth. Its rings are a wide, very thin, flat sheet of countless chunks of ice going around
  // Saturn. As Saturn travels around the Sun we see the rings from a different slant: from above (wide open), edge-on
  // (so thin they almost vanish), or from below. The child drags the near edge of the rings up or down to change the slant.
  // Tilt t in degrees: + we look down on the top side, - we look up at the underside; Saturn's slant is never more than 27.
  // params.tilt: the slant at rest; params.want: 'open' | 'edge' | 'below'.
  const want = params?.want === 'edge' || params?.want === 'below' ? params.want : 'open';
  const MAXT = 27;
  const [t, setT] = useState(typeof params?.tilt === 'number' ? Math.max(-MAXT, Math.min(MAXT, params.tilt)) : 5);

  const W = 680, H = 430, CX = 340, CY = 205, RX = 300, BALL = 108;
  const rad = (d) => (d * Math.PI) / 180;
  const sinT = Math.sin(rad(t));

  const slant = (v) => {
    const a = Math.abs(v);
    if (a < 2.5) return 'edge-on: the rings are just a thin line across Saturn';
    const side = v > 0 ? 'top side' : 'underside';
    return (a < 10 ? 'a thin slice of their ' : a < 20 ? 'part of their ' : 'wide open, showing all of their ') + side;
  };

  useEffect(() => {
    lumina.goal(want === 'open' ? t >= 20 : want === 'edge' ? Math.abs(t) <= 3 : t <= -15);
    lumina.scene({
      view: 'Saturn as seen from Earth, with its rings made of many small chunks of ice going around it',
      rings: slant(t),
    });
  }, [t]);

  const tilt = (p) => {
    const s = Math.max(-1, Math.min(1, (p.y - CY) / RX));
    setT(Math.max(-MAXT, Math.min(MAXT, (Math.asin(s) * 180) / Math.PI)));
  };

  // The rings: chunks on circles from 0.62 to 1 of the outer size, with a gap (the dark Cassini Division) at 0.84.
  const chunks = [];
  const BANDS = [0.62, 0.66, 0.7, 0.74, 0.78, 0.81, 0.88, 0.91, 0.94, 0.97, 1];
  BANDS.forEach((k, b) => {
    const N = Math.round(150 * k);
    for (let i = 0; i < N; i++) {
      const phi = ((i + (b % 2) * 0.5) / N) * 2 * Math.PI;
      const x = CX + k * RX * Math.cos(phi), y = CY + k * RX * Math.sin(phi) * sinT;
      const front = Math.sin(phi) > 0 || Math.abs(t) < 0.5; // the half on the handle's side is nearer to us
      // The Sun lights the top side of the rings; from underneath we see their shaded side, so it is darker.
      const lit = t >= 0;
      chunks.push({ key: b + '-' + i, x, y, front, r: 1.6 + ((i * 7 + b * 3) % 5) * 0.35, c: lit ? (b < 6 ? '#d6c08a' : '#e7d9b0') : (b < 6 ? '#8b7d5c' : '#a2946f') });
    }
  });
  const ringDots = (front) => chunks.filter((c) => c.front === front).map((c) => (
    <circle key={c.key} cx={c.x} cy={c.y} r={c.r} fill={c.c} />
  ));

  const spots = [];
  for (let d = -27; d <= 27; d += 3) spots.push(d);
  const edgeY = CY + RX * sinT;

  // The worlds in Lumina's look, one drawing each for every canvas about space: ball3(name, r) is a lit ball round 0,0.
  const LOOK3 = {
    Saturn: ['#dfbd6c', '#fff0c0'], 
  };
  const FACE3 = {
    Saturn: <g fill="none"><path d="M -100 -52 Q 0 -42 100 -52" stroke="#b98f3c" strokeOpacity="0.8" strokeWidth="13" /><path d="M -100 -20 Q 0 -8 100 -20" stroke="#fae4a4" strokeWidth="14" /><path d="M -100 22 Q 0 34 100 22" stroke="#b98f3c" strokeOpacity="0.8" strokeWidth="13" /><path d="M -100 56 Q 0 68 100 56" stroke="#cda550" strokeWidth="11" /></g>,
  };
  const space3Defs = <defs key="d3"><clipPath id="ball3"><circle r="100" /></clipPath><radialGradient id="sun3" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff3b8" /><stop offset="0.55" stopColor="#fdd94a" /><stop offset="0.86" stopColor="#fbb42a" /><stop offset="1" stopColor="#f08c1c" /></radialGradient></defs>;
  const ball3 = (n, r, flat) => <g style={{ pointerEvents: 'none' }}><g transform={`scale(${r / 100})`}><circle r="100" fill={LOOK3[n][0]} /><g clipPath="url(#ball3)">{FACE3[n]}</g>{!flat && <circle r="100" fill={Art.fill.sheen} />}</g><circle r={r} fill="none" stroke={LOOK3[n][1]} strokeWidth={Math.min(2, 0.9 + r / 40)} /></g>;
  // The half turned away from the Sun, when the Sun is on the left.
  const night3 = r => <path d={`M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} Z`} fill="#040a1f" opacity="0.76" style={{ pointerEvents: 'none' }} />;
  const sunBall = (x, y, r) => <g style={{ pointerEvents: 'none' }}><circle cx={x} cy={y} r={r * 1.45} fill={Art.fill.glow} opacity="0.7" /><circle cx={x} cy={y} r={r} fill="url(#sun3)" stroke="#fff0b0" strokeWidth="2" /></g>;
  const space3 = (w, h) => <g style={{ pointerEvents: 'none' }}><Art.Defs />{space3Defs}<Art.Sky w={w} h={h} time="night" /><rect width={w} height={h} fill="#040a1f" opacity="0.35" /></g>;
  return (
    <Panel title="Saturn's Rings" caption="Drag the front edge of the rings up or down.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs><clipPath id="ball"><circle cx={CX} cy={CY} r={BALL} /></clipPath></defs>
        {space3(W, H)}
        {[[40, 40], [630, 60], [70, 390], [610, 380], [560, 30], [130, 120]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.6" fill="#e2e8f0" opacity="0.6" />)}
        {ringDots(false)}
        <circle cx={CX} cy={CY} r={BALL * 1.3} fill={Art.fill.glow} opacity="0.35" /><circle cx={CX} cy={CY} r={BALL} fill="#c08a32" />
        <g clipPath="url(#ball)">
          {[-0.6, -0.3, 0.05, 0.35, 0.65].map((k, i) => (
            <ellipse key={i} cx={CX} cy={CY + k * BALL} rx={BALL * 1.1} ry={9 + Math.abs(sinT) * 6} fill={i % 2 ? '#9c6a1f' : '#dcae58'} fillOpacity="0.6" />
          ))}
        </g>
        <circle cx={CX} cy={CY} r={BALL} fill={Art.fill.sheen} stroke="#fff0c0" strokeWidth="2" />
        {ringDots(true)}
        {spots.map((d) => <circle key={d} id={'tilt-' + d} cx={CX} cy={CY + RX * Math.sin(rad(d))} r="1" fill="transparent" pointerEvents="none" />)}
        <Handle id="ring-edge" x={CX} y={edgeY} r={26} onDrag={tilt} onDrop={tilt}>
          <circle cx="0" cy="0" r="14" fill="#22365e" stroke="#22d3ee" strokeWidth="3" />
          <path d="M 0 -9 L -5 -3 L 5 -3 Z M 0 9 L -5 3 L 5 3 Z" fill="#22d3ee" />
        </Handle>
      </svg>
    </Panel>
  );
}
