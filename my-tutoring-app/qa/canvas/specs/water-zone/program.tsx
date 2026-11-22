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

  return (
    <Panel title="Near and Far" caption="Drag the planet along the line.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        {[[260, 60], [420, 360], [600, 80], [520, 160], [330, 380], [640, 330], [470, 40]].map(([sx, sy], k) => (
          <circle key={k} cx={sx} cy={sy} r="1.6" fill="#e2e8f0" opacity="0.6" />
        ))}
        <circle cx={STAR.cx} cy={LY} r={STAR.r + 22} fill={STAR.fill} fillOpacity="0.15" />
        <circle cx={STAR.cx} cy={LY} r={STAR.r} fill={STAR.fill} stroke={STAR.ring} strokeWidth="3" />
        <text x="10" y={LY - 50} fill="#0f172a" fontSize="17" fontWeight="700">{STAR.name}</text>
        <line x1={MIN} y1={LY} x2={MAX + 10} y2={LY} stroke="#64748b" strokeWidth="2.5" strokeDasharray="6 5" />
        {spots.map((v) => <circle key={v} id={'track-' + v} cx={v} cy={LY} r="1" fill="transparent" pointerEvents="none" />)}

        <Handle id="planet" x={x} y={LY} r={34} onDrag={slide} onDrop={slide}>
          <circle cx="0" cy="0" r="34" fill={show && z === 'hot' ? '#c2410c' : '#78716c'} stroke="#0f172a" strokeWidth="2" />
          {show && z === 'liquid' && <path d="M -30 -4 Q -10 -18 6 -8 Q 22 2 30 -6 L 28 14 Q 4 30 -26 14 Z" fill="#2563eb" />}
          {show && z === 'liquid' && <path d="M -8 -26 q 10 -2 14 8 q -8 6 -16 -2 Z" fill="#a16207" />}
          {show && z === 'ice' && <path d="M -32 -8 Q -10 -20 8 -10 Q 24 -2 32 -8 L 30 14 Q 4 32 -28 14 Z" fill="#e0f2fe" />}
          {show && z === 'ice' && <path d="M -20 -30 q 20 -8 40 0 q -20 8 -40 0 Z" fill="#f8fafc" />}
          {show && z === 'hot' && [[-14, -44], [2, -50], [18, -42]].map(([sx, sy], k) => (
            <ellipse key={k} cx={sx} cy={sy} rx="8" ry="11" fill="#e2e8f0" fillOpacity="0.6" />
          ))}
          {!show && <circle cx="-10" cy="-8" r="6" fill="#57534e" />}
          {!show && <circle cx="12" cy="10" r="4" fill="#57534e" />}
        </Handle>
      </svg>
    </Panel>
  );
}
