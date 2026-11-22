function Display({ params, lumina }) {
  // A hill under the sky, East on the left and West on the right. The Sun and the Moon each sit on the same path:
  // up over the sky, and down past either edge of the ground (drawn faint under the grass). The Sun alone makes the
  // sky bright or dark. The stars are always there but only show in a dark sky; the Moon is bright enough to be seen
  // in a day sky too, whenever it is above the ground.
  // Path angle: 0 = East edge, 90 = top, 180 = West edge; below 0 or above 180 is under the ground.
  // params.sunAt, params.moonAt: start places; params.want: 'dayMoon' (day sky with the Moon up) or
  // 'nightMoon' (dark sky with the Moon and the stars).
  const want = params?.want === 'nightMoon' ? 'nightMoon' : 'dayMoon';
  const [sunAt, setSunAt] = useState(typeof params?.sunAt === 'number' ? params.sunAt : -15);
  const [moonAt, setMoonAt] = useState(typeof params?.moonAt === 'number' ? params.moonAt : 120);

  const W = 680, H = 500, CX = 340, GY = 340, R = 250;
  const rad = (d) => (d * Math.PI) / 180;
  const pathPt = (a) => ({ x: CX - R * Math.cos(rad(a)), y: GY - R * Math.sin(rad(a)) });
  const elevOf = (a) => (a >= 0 && a <= 180 ? Math.min(a, 180 - a) : a < 0 ? a : 180 - a);
  const sunE = elevOf(sunAt), moonE = elevOf(moonAt);
  const t = Math.max(0, Math.min(1, (sunE + 5) / 13));
  const mix = (a, b) => Math.round(a + (b - a) * t);
  const sky = 'rgb(' + mix(2, 56) + ',' + mix(6, 189) + ',' + mix(23, 248) + ')';
  const starAlpha = 1 - t;

  const where = (e, a) => (e < 0 ? 'under the ground' : e < 8 ? 'right at the edge of the ground' : (e < 35 ? 'low in the sky on the ' : 'high in the sky on the ') + (a < 90 ? 'East side' : a > 90 ? 'West side' : 'top'));

  useEffect(() => {
    const met = want === 'dayMoon' ? sunE >= 8 && moonE >= 8 : sunE <= -5 && moonE >= 8;
    lumina.goal(met);
    lumina.scene({
      view: 'a hill under the sky; East on the left, West on the right; the Sun and the Moon move along one path over the sky and under the ground',
      sun: where(sunE, sunAt),
      moon: where(moonE, moonAt),
      sky: sunE < 0 ? 'dark' : sunE >= 8 ? 'bright blue' : 'getting light',
      stars: starAlpha > 0.4 ? 'showing' : 'not showing',
    });
  }, [sunAt, moonAt]);

  const mover = (set) => (p) => {
    if (Math.abs(Math.hypot(p.x - CX, p.y - GY) - R) > 80) return;
    let a = (Math.atan2(GY - p.y, CX - p.x) * 180) / Math.PI;
    if (a < -90) a += 360;
    set(Math.max(-25, Math.min(205, a)));
  };

  const spots = [];
  for (let a = -25; a <= 205; a += 5) spots.push({ a, ...pathPt(a) });
  const sunP = pathPt(sunAt), moonP = pathPt(moonAt);

  return (
    <Panel title="Sun and Moon Sky" caption="Drag the Sun or the Moon along its path.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x="0" y="0" width={W} height={GY + 30} fill={sky} />
        {starAlpha > 0.02 && [[90, 90], [210, 40], [300, 170], [640, 110], [500, 60], [240, 270], [430, 240], [140, 200], [580, 210], [380, 110]].map(([x, y], k) => (
          <circle key={k} cx={x} cy={y} r="3" fill="#fef9c3" opacity={starAlpha} pointerEvents="none" />
        ))}
        <text x="22" y="36" fill={t > 0.5 ? '#0f172a' : '#e2e8f0'} fontSize="20" fontWeight="700">East</text>
        <text x={W - 22} y="36" fill={t > 0.5 ? '#0f172a' : '#e2e8f0'} fontSize="20" fontWeight="700" textAnchor="end">West</text>

        <path d={'M 0 ' + GY + ' Q 170 ' + (GY - 30) + ' 340 ' + (GY - 6) + ' T 680 ' + (GY - 2) + ' L 680 ' + H + ' L 0 ' + H + ' Z'} fill="#166534" />
        <path d={'M ' + pathPt(-25).x + ' ' + pathPt(-25).y + ' A ' + R + ' ' + R + ' 0 1 1 ' + pathPt(205).x + ' ' + pathPt(205).y} fill="none" stroke={t > 0.5 ? '#0f172a' : '#64748b'} strokeOpacity="0.45" strokeWidth="2.5" strokeDasharray="6 5" pointerEvents="none" />
        {spots.map((s) => <circle key={s.a} id={'spot-' + s.a} cx={s.x} cy={s.y} r="1" fill="transparent" pointerEvents="none" />)}

        <Handle id="moon" x={moonP.x} y={moonP.y} r={28} onDrag={mover(setMoonAt)} onDrop={mover(setMoonAt)}>
          <g opacity={moonE < 0 ? 0.5 : 1}>
            <circle cx="0" cy="0" r="28" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="2.5" strokeDasharray={moonE < 0 ? '6 5' : undefined} />
            <circle cx="-8" cy="-6" r="6" fill="#cbd5e1" />
            <circle cx="10" cy="8" r="4" fill="#cbd5e1" />
          </g>
        </Handle>
        <Handle id="sun" x={sunP.x} y={sunP.y} r={30} onDrag={mover(setSunAt)} onDrop={mover(setSunAt)}>
          <g opacity={sunE < 0 ? 0.55 : 1}>
            <circle cx="0" cy="0" r="40" fill="#fbbf24" fillOpacity="0.2" />
            <circle cx="0" cy="0" r="30" fill="#fbbf24" stroke="#fde68a" strokeWidth="3" strokeDasharray={sunE < 0 ? '6 5' : undefined} />
          </g>
        </Handle>
      </svg>
    </Panel>
  );
}
