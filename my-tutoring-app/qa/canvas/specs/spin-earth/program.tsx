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
  const landPath = (shape) => shape.map(([a, d], i) => { const p = pt(a + rot, d); return (i ? 'L ' : 'M ') + p.x + ' ' + p.y; }).join(' ') + ' Z';

  const spots = [];
  for (let a = 0; a < 360; a += 30) spots.push({ a, ...pt(a, R) });
  const arrowFrom = pt(-55, R + 28), arrowTo = pt(60, R + 28);

  return (
    <Panel title="Spinning Earth" caption={showSpin ? "Drag a house to spin Earth the way the arrow turns." : "Drag a house to spin Earth."}>
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <circle cx="-70" cy={EY} r="140" fill="#fbbf24" stroke="#fde68a" strokeWidth="3" />
        <text x="30" y={EY + 6} fill="#78350f" fontSize="18" fontWeight="700" textAnchor="middle">Sun</text>
        {[-120, -60, 0, 60, 120].map((dy) => (
          <line key={dy} x1="96" y1={EY + dy} x2="190" y2={EY + dy} stroke="#fbbf24" strokeOpacity="0.45" strokeWidth="2.5" strokeDasharray="10 8" />
        ))}

        <defs>
          <clipPath id="earth-clip"><circle cx={EX} cy={EY} r={R} /></clipPath>
          <marker id="spin-head" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#22d3ee" /></marker>
        </defs>
        <circle cx={EX} cy={EY} r={R} fill="#3b82f6" />
        <g clipPath="url(#earth-clip)">
          {LAND.map((s, i) => <path key={i} d={landPath(s)} fill="#4ade80" />)}
          <rect x={EX} y={EY - R} width={R} height={2 * R} fill="#020617" fillOpacity="0.72" />
        </g>
        <circle cx={EX} cy={EY} r={R} fill="none" stroke="#94a3b8" strokeWidth="2" />
        <circle cx={EX} cy={EY} r="5" fill="#e2e8f0" />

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
                <circle cx="0" cy="0" r="22" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
                <text x="0" y="2" fontSize="26" textAnchor="middle" dominantBaseline="middle">{i === 0 ? '🏠' : '🏡'}</text>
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
