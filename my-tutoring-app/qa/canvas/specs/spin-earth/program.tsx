function Display({ params, lumina }) {
  // Earth seen from far above the North Pole, the Sun far off to the left. The half of Earth facing the Sun is lit;
  // the other half is dark. The child spins Earth by dragging a house around; every house and the land turn with it.
  // Angles are degrees counterclockwise, 180 = straight at the Sun (left), 90 = top, 0 = right, 270 = bottom.
  // Earth turns counterclockwise here, so a house at the top is turning into the light (sunrise) and a house at the
  // bottom is turning out of it (sunset).
  // params.houses: [{ name, at }] start angles (1-2 houses); params.want: 'day' | 'noon' | 'sunrise' | 'sunset' | 'night';
  // params.who: the house name the goal is about; params.showSpin: draw the arrow for the way Earth turns.
  const houses = (Array.isArray(params?.houses) && params.houses.length ? params.houses : [{ name: 'home', at: 0 }]).slice(0, 2);
  const want = typeof params?.want === 'string' ? params.want : 'day';
  const who = typeof params?.who === 'string' ? params.who : houses[0].name;
  const showSpin = params?.showSpin === true;

  const W = 680, H = 480, EX = 430, EY = 240, R = 150;
  const [rot, setRot] = useState(0);
  const norm = (a) => ((a % 360) + 360) % 360;
  const apart = (a, b) => { const d = Math.abs(norm(a) - norm(b)); return d > 180 ? 360 - d : d; };
  const pt = (a, r) => ({ x: EX + r * Math.cos((a * Math.PI) / 180), y: EY - r * Math.sin((a * Math.PI) / 180) });
  const angleOf = (h) => norm(h.at + rot);

  const where = (a) => {
    const fromSun = apart(a, 180);
    if (fromSun <= 20) return 'on the lit half, facing straight at the Sun';
    if (apart(a, 90) <= 20) return 'on the top edge, where the dark half meets the lit half';
    if (apart(a, 270) <= 20) return 'on the bottom edge, where the lit half meets the dark half';
    if (fromSun < 90) return 'on the lit half';
    if (fromSun >= 160) return 'on the dark half, facing straight away from the Sun';
    return 'on the dark half';
  };

  useEffect(() => {
    const h = houses.find((x) => x.name === who) || houses[0];
    const a = angleOf(h);
    const fromSun = apart(a, 180);
    const met = want === 'day' ? fromSun <= 70
      : want === 'noon' ? fromSun <= 20
      : want === 'sunrise' ? apart(a, 90) <= 20
      : want === 'sunset' ? apart(a, 270) <= 20
      : fromSun >= 110;
    lumina.goal(met);
    lumina.scene({
      view: 'Earth from far above the North Pole; the Sun is far to the left; the half of Earth facing the Sun is lit, the other half dark',
      houses: houses.map((x) => ({ name: x.name, is: where(angleOf(x)) })),
      spinArrow: showSpin ? 'Earth turns the way the arrow points' : undefined,
    });
  }, [rot]);

  const spinTo = (h) => (p) => {
    const a = (Math.atan2(-(p.y - EY), p.x - EX) * 180) / Math.PI;
    const next = norm(a - h.at);
    // With the arrow shown, Earth turns only the arrow's way (counterclockwise), as the real Earth never turns back.
    if (showSpin) setRot((r) => { const d = norm(next - r); return d > 0 && d <= 180 ? next : r; });
    else setRot(next);
  };

  // Land shapes on Earth, as [angle, distance from centre] points, turned with Earth.
  const LAND = [
    [[20, 40], [60, 90], [100, 70], [80, 30], [40, 20]],
    [[150, 60], [200, 110], [240, 80], [210, 40]],
    [[280, 50], [320, 120], [350, 90], [330, 40]],
  ];
  const landPath = (shape) => {
    // rounded coasts: a curve through the middles of the sides
    const ps = shape.map(([a, d]) => pt(a + rot, d)), mid = (p, q) => ((p.x + q.x) / 2).toFixed(1) + ' ' + ((p.y + q.y) / 2).toFixed(1);
    return 'M ' + mid(ps[ps.length - 1], ps[0]) + ps.map((p, i) => ' Q ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ' ' + mid(p, ps[(i + 1) % ps.length])).join('') + ' Z';
  };

  const spots = [];
  for (let a = 0; a < 360; a += 30) spots.push({ a, ...pt(a, R) });
  const arrowFrom = pt(-55, R + 28), arrowTo = pt(60, R + 28);

  // The worlds in Lumina's look, one drawing each for every canvas about space: ball3(name, r) is a lit ball round 0,0.
  const LOOK3 = {
    Earth: ['#1d5fd0', '#9cc9ff'], 
  };
  const FACE3 = {
    Earth: <g><path d="M -62 -52 Q -34 -78 -8 -66 Q 10 -46 -12 -34 Q -20 -14 -38 -18 Q -46 -4 -32 6 Q -8 8 -6 30 Q -14 60 -30 76 Q -46 52 -52 24 Q -70 0 -76 -20 Z M 20 -46 Q 46 -60 66 -42 Q 80 -14 70 12 Q 52 40 36 22 Q 30 0 18 -6 Q 6 -26 20 -46 Z M 52 50 q 14 -8 22 0 q -8 14 -20 12 Z" fill="#2f9e5b" stroke="#8ee6ae" strokeWidth="2.4" strokeLinejoin="round" /><path d="M -40 -94 Q 0 -78 40 -94 L 0 -110 Z M -34 96 Q 0 84 34 96 L 0 110 Z" fill="#f1f7ff" /><path d="M -84 10 Q -62 2 -44 14 M 4 44 Q 30 34 56 40 M -14 -52 Q 10 -62 30 -58" stroke="#fff" strokeOpacity="0.6" strokeWidth="7" fill="none" strokeLinecap="round" /></g>,
  };
  const space3Defs = <defs key="d3"><clipPath id="ball3"><circle r="100" /></clipPath><radialGradient id="sun3" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff3b8" /><stop offset="0.55" stopColor="#fdd94a" /><stop offset="0.86" stopColor="#fbb42a" /><stop offset="1" stopColor="#f08c1c" /></radialGradient></defs>;
  const ball3 = (n, r, flat) => <g style={{ pointerEvents: 'none' }}><g transform={`scale(${r / 100})`}><circle r="100" fill={LOOK3[n][0]} /><g clipPath="url(#ball3)">{FACE3[n]}</g>{!flat && <circle r="100" fill={Art.fill.sheen} />}</g><circle r={r} fill="none" stroke={LOOK3[n][1]} strokeWidth={Math.min(2, 0.9 + r / 40)} /></g>;
  // The half turned away from the Sun, when the Sun is on the left.
  const night3 = r => <path d={`M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} Z`} fill="#040a1f" opacity="0.76" style={{ pointerEvents: 'none' }} />;
  const sunBall = (x, y, r) => <g style={{ pointerEvents: 'none' }}><circle cx={x} cy={y} r={r * 1.45} fill={Art.fill.glow} opacity="0.7" /><circle cx={x} cy={y} r={r} fill="url(#sun3)" stroke="#fff0b0" strokeWidth="2" /></g>;
  const space3 = (w, h) => <g style={{ pointerEvents: 'none' }}><Art.Defs />{space3Defs}<Art.Sky w={w} h={h} time="night" /><rect width={w} height={h} fill="#040a1f" opacity="0.35" /></g>;
  return (
    <Panel title="Spinning Earth" caption={showSpin ? "Drag a house to spin Earth the way the arrow turns." : "Drag a house to spin Earth."}>
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        {space3(W, H)}
        {[[250, 40], [220, 440], [620, 40], [640, 440], [300, 460], [150, 70], [650, 220]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={1.2 + (k % 3) * 0.4} fill="#fff" opacity="0.5" />)}
        {sunBall(-70, EY, 140)}
        <text x="30" y={EY + 6} fill="#78350f" fontSize="18" fontWeight="700" textAnchor="middle">Sun</text>
        {[-120, -60, 0, 60, 120].map((dy) => (
          <line key={dy} x1="96" y1={EY + dy} x2="190" y2={EY + dy} stroke="#fbbf24" strokeOpacity="0.45" strokeWidth="2.5" strokeDasharray="10 8" />
        ))}

        <defs>
          <clipPath id="earth-clip"><circle cx={EX} cy={EY} r={R} /></clipPath>
          <marker id="spin-head" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#22d3ee" /></marker>
        </defs>
        <circle cx={EX} cy={EY} r={R + 9} fill="#60a5fa" opacity="0.16" /><circle cx={EX} cy={EY} r={R} fill="#1d5fd0" />
        <g clipPath="url(#earth-clip)">
          {LAND.map((s, i) => <path key={i} d={landPath(s)} fill="#2f9e5b" stroke="#8ee6ae" strokeWidth="2.5" strokeLinejoin="round" />)}
          <circle cx={EX} cy={EY} r="24" fill="#f1f7ff" stroke="#fff" strokeWidth="1.5" /><circle cx={EX} cy={EY} r={R} fill={Art.fill.sheen} opacity="0.7" />
          <rect x={EX} y={EY - R} width={R} height={2 * R} fill="#040a1f" fillOpacity="0.76" />
        </g>
        <circle cx={EX} cy={EY} r={R} fill="none" stroke="#9cc9ff" strokeWidth="2" />
        <circle cx={EX} cy={EY} r="5" fill="#1e3a5f" />

        {showSpin && (
          <path id="spin-arrow" d={'M ' + arrowFrom.x + ' ' + arrowFrom.y + ' A ' + (R + 28) + ' ' + (R + 28) + ' 0 0 0 ' + arrowTo.x + ' ' + arrowTo.y}
            fill="none" stroke="#22d3ee" strokeWidth="5" markerEnd="url(#spin-head)" />
        )}

        {spots.map((s) => <circle key={s.a} id={'spot-' + s.a} cx={s.x} cy={s.y} r="1" fill="transparent" pointerEvents="none" />)}

        {houses.map((h, i) => {
          const a = angleOf(h);
          const p = pt(a, R - 22);
          const lab = pt(a, R + 26);
          return (
            <g key={h.name}>
              <Handle id={'house-' + h.name.toLowerCase().replace(/[^a-z]/g, '')} x={p.x} y={p.y} r={22} onDrag={spinTo(h)} onDrop={spinTo(h)}>
                <circle cx="0" cy="0" r="22" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" />
                <Drawn x="0" y="2" fontSize="34" textAnchor="middle" dominantBaseline="middle" style={i === 0 ? undefined : { filter: 'hue-rotate(200deg)' }}>🏠</Drawn>
              </Handle>
              {houses.length > 1 && (
                <text x={lab.x} y={lab.y + 5} fill="#e2e8f0" fontSize="15" fontWeight="600" textAnchor={lab.x > EX + 20 ? 'start' : lab.x < EX - 20 ? 'end' : 'middle'} pointerEvents="none">{h.name}</text>
              )}
            </g>
          );
        })}
      </svg>
    </Panel>
  );
}
