function Display({ params, lumina }) {
  // A star at the left edge and a planet the child slides along a line out into space. Near the star a planet is so
  // hot its water boils away; far out its water freezes; part way out the water can be a liquid ocean. A bigger,
  // hotter star pushes every one of those places farther out.
  // params.start: the planet's place on the line (px from the left); params.show: draw the planet's water (the world
  // reacts) or a plain planet; params.want: 'liquid' | 'hot' | 'ice'; params.star: 'sun' | 'big'.
  const star = params?.star === 'big' ? 'big' : 'sun';
  const show = params?.show !== false;
  const want = params?.want === 'hot' || params?.want === 'ice' ? params.want : 'liquid';
  const MIN = 130, MAX = 640;
  const [x, setX] = useState(Math.max(MIN, Math.min(MAX, typeof params?.start === 'number' ? params.start : 560)));

  const W = 680, H = 420, LY = 230;
  const ZONE = star === 'big' ? { liquid: 400, ice: 520 } : { liquid: 250, ice: 370 };
  const zone = (v) => (v < ZONE.liquid ? 'hot' : v <= ZONE.ice ? 'liquid' : 'ice');
  const STAR = star === 'big' ? { cx: -150, r: 265, fill: '#e0f2fe', ring: '#7dd3fc', name: 'Big Star' } : { cx: -110, r: 205, fill: '#fbbf24', ring: '#fde68a', name: 'Sun' };

  useEffect(() => {
    lumina.goal(zone(x) === want);
    const out = (x - MIN) / (MAX - MIN);
    lumina.scene({
      view: 'a ' + (star === 'big' ? 'big, very hot star, bigger and hotter than our Sun,' : 'star like our Sun') + ' at the left and a planet on a line going out into space',
      planet: out < 0.25 ? 'close to the star' : out < 0.5 ? 'a little way out' : out < 0.75 ? 'far out' : 'very far out',
      water: show ? (zone(x) === 'hot' ? 'boiling away into steam' : zone(x) === 'liquid' ? 'a liquid ocean' : 'frozen into ice') : undefined,
    });
  }, [x]);

  const slide = (p) => { if (Math.abs(p.y - LY) > 90) return; setX(Math.max(MIN, Math.min(MAX, p.x))); };

  const z = zone(x);
  const spots = [];
  for (let v = 140; v <= 640; v += 20) spots.push(v);

  const space3Defs = <defs key="d3"><clipPath id="ball3"><circle r="100" /></clipPath><radialGradient id="sun3" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff3b8" /><stop offset="0.55" stopColor="#fdd94a" /><stop offset="0.86" stopColor="#fbb42a" /><stop offset="1" stopColor="#f08c1c" /></radialGradient></defs>;
  const sunBall = (x, y, r) => <g style={{ pointerEvents: 'none' }}><circle cx={x} cy={y} r={r * 1.45} fill={Art.fill.glow} opacity="0.7" /><circle cx={x} cy={y} r={r} fill="url(#sun3)" stroke="#fff0b0" strokeWidth="2" /></g>;
  const space3 = (w, h) => <g style={{ pointerEvents: 'none' }}><Art.Defs />{space3Defs}<Art.Sky w={w} h={h} time="night" /><rect width={w} height={h} fill="#040a1f" opacity="0.35" /></g>;
  return (
    <Panel title="Near and Far" caption="Drag the planet along the line.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        {space3(W, H)}
        {[[260, 60], [420, 360], [600, 80], [520, 160], [330, 380], [640, 330], [470, 40]].map(([sx, sy], k) => (
          <circle key={k} cx={sx} cy={sy} r="1.6" fill="#e2e8f0" opacity="0.6" />
        ))}
        <circle cx={STAR.cx} cy={LY} r={STAR.r + 22} fill={STAR.fill} fillOpacity="0.15" /><circle cx={STAR.cx} cy={LY} r={STAR.r + 54} fill={STAR.fill} fillOpacity="0.07" />
        <circle cx={STAR.cx} cy={LY} r={STAR.r} fill={star === 'big' ? '#cfe9ff' : 'url(#sun3)'} stroke={star === 'big' ? '#f4fbff' : '#fff0b0'} strokeWidth="3" />{star === 'big' && <circle cx={STAR.cx} cy={LY} r={STAR.r} fill={Art.fill.sheen} opacity="0.6" />}
        <text x="10" y={LY - 50} fill="#0f172a" fontSize="17" fontWeight="700">{STAR.name}</text>
        <line x1={MIN} y1={LY} x2={MAX + 10} y2={LY} stroke="#8fb4e8" strokeOpacity="0.7" strokeWidth="2.5" strokeDasharray="6 5" />
        {spots.map((v) => <circle key={v} id={'track-' + v} cx={v} cy={LY} r="1" fill="transparent" pointerEvents="none" />)}

        <Handle id="planet" x={x} y={LY} r={34} onDrag={slide} onDrop={slide}>
          <circle r="34" fill={show && z === 'hot' ? '#9a3412' : '#857a72'} />
          <g transform="scale(0.34)" clipPath="url(#ball3)">
            <g fill={show && z === 'hot' ? '#6b210c' : '#665c55'} stroke={show && z === 'hot' ? '#f59e5b' : '#b5a89c'} strokeWidth="3.5"><circle cx="-34" cy="-34" r="17" /><circle cx="44" cy="-52" r="13" /><circle cx="36" cy="30" r="13" /><circle cx="-20" cy="66" r="12" /></g>
            {show && z === 'hot' && <path d="M -100 6 L -60 14 L -40 0 L -8 18 L 20 4 L 60 16 L 100 0 M -8 18 L -14 44 L 8 70 M 20 4 L 30 -30 L 12 -60" stroke="#fdba74" strokeWidth="5" fill="none" strokeLinejoin="round" />}
            {show && z === 'liquid' && <g><path d="M -110 -16 Q -40 -56 10 -26 Q 60 0 110 -24 V 40 Q 20 100 -110 46 Z" fill="#1d5fd0" stroke="#9cc9ff" strokeWidth="4" /><path d="M -80 10 q 16 -10 32 0 M -20 30 q 16 -10 32 0 M 34 14 q 16 -10 32 0" stroke="#dbeafe" strokeWidth="5" fill="none" strokeLinecap="round" /></g>}
            {show && z === 'ice' && <g fill="#e6f4ff" stroke="#fff" strokeWidth="4"><path d="M -110 -26 Q -36 -62 20 -34 Q 70 -8 110 -28 V 40 Q 20 104 -110 44 Z" /><path d="M -60 -100 Q 0 -74 60 -100 L 0 -120 Z" /><path d="M -60 -4 L -34 14 L -44 40 M 6 -24 L 20 8 L 4 34 M 62 -8 L 50 20" stroke="#7fb5e0" strokeWidth="4" fill="none" /></g>}
          </g>
          <circle r="34" fill={Art.fill.sheen} opacity="0.8" stroke="#f3e9df" strokeOpacity="0.85" strokeWidth="1.8" />
          {show && z === 'hot' && [[-14, -44], [2, -50], [18, -42]].map(([sx, sy], k) => (
            <path key={k} d={`M ${sx} ${sy + 9} q -8 -8 0 -15 q 8 -7 0 -14`} fill="none" stroke="#f1f5f9" strokeOpacity="0.75" strokeWidth="5" strokeLinecap="round" />
          ))}
        </Handle>
      </svg>
    </Panel>
  );
}
