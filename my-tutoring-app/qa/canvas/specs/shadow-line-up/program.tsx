function Display({ params, lumina }) {
  // Top: Earth and the Moon's path seen from above, sunlight coming from the left. The child drags the Moon round.
  // Middle (params.showSide): the same moment seen from the side. The Moon's path is tilted, and which way it leans
  // turns through the year, so at new or full Moon the Moon passes above, below or through the line of sunlight.
  // Bottom (params.showMonths): twelve months the child can tap. In this model the path crosses the line of sunlight
  // at new and full Moon in months 1 and 7.
  // params.angle: the Moon's starting place in degrees from the Sun side (0 between Sun and Earth, 180 behind Earth);
  // params.month: the starting month (1-12); params.want: 'sun' (the Sun goes dark for Earth), 'moon' (the Moon goes
  // dark) or 'full' (a full Moon that stays bright); params.showSky: false hides the picture of what Earth sees.
  const W = 680, EX = 300, EY = 135, R = 110, SY = 345, TILT = 62;
  const startAngle = Number.isFinite(params?.angle) ? params.angle : 90;
  const startMonth = Number.isFinite(params?.month) ? params.month : 1;
  const want = params?.want || 'sun';
  const showSide = params?.showSide !== false;
  const showMonths = params?.showMonths !== false;
  const showSky = params?.showSky !== false;

  const norm = (a) => ((a % 360) + 360) % 360;
  const [deg, setDeg] = useState(startAngle);
  const [month, setMonth] = useState(startMonth);

  const rad = (d) => (d * Math.PI) / 180;
  const node = (month - 1) * 30;
  // Where the Moon is seen from above, and how far above the line of sunlight it is (negative: below).
  const mx = EX - R * Math.cos(rad(deg));
  const my = EY + R * Math.sin(rad(deg));
  const height = TILT * Math.sin(rad(deg - node));
  const level = Math.abs(height) < 8;
  const inFront = norm(deg) < 1 || norm(deg) > 359;
  const behind = Math.abs(norm(deg) - 180) < 1;
  const sunDark = inFront && level;
  const moonDark = behind && level;
  const fullBright = behind && !level;

  const placeWords = () => {
    const a = norm(deg);
    if (a < 15 || a > 345) return 'between the Sun and Earth';
    if (Math.abs(a - 180) < 15) return 'on the far side of Earth from the Sun';
    if (Math.abs(a - 90) < 15 || Math.abs(a - 270) < 15) return 'off to one side, a quarter of the way round';
    return 'part of the way round';
  };
  const sideWords = level ? 'level with the line of sunlight' : height > 0 ? 'above the line of sunlight' : 'below the line of sunlight';

  useEffect(() => {
    lumina.goal(want === 'sun' ? sunDark : want === 'moon' ? moonDark : fullBright);
    const s = {
      view: 'Earth and the Moon path seen from above, sunlight from the left, shadows drawn behind Earth and the Moon',
      moonSeenFromAbove: placeWords(),
      moonColour: moonDark ? 'dark coppery red' : 'bright on the side facing the Sun',
    };
    if (showSide) s.moonSeenFromTheSide = sideWords;
    if (showMonths) s.monthPicked = month;
    if (showSky) s.pictureFromEarth = sunDark ? 'the Moon covers the Sun' : moonDark ? 'a dark reddish Moon at night' : behind ? 'a bright round Moon at night' : inFront ? 'the Sun in the day sky, the Moon close beside it' : Math.cos(rad(deg)) < -0.01 ? 'a night sky' : 'the Sun in the day sky';
    lumina.scene(s);
  }, [deg, month]);

  const fromPoint = ({ x, y }) => norm((Math.atan2(y - EY, -(x - EX)) * 180) / Math.PI);
  const drag = (p) => setDeg(fromPoint(p));
  const drop = (p) => { setDeg(norm(Math.round(fromPoint(p) / 30) * 30)); playSound('pop'); };

  // In Earth's shadow the Moon goes dark and coppery, from either view.
  const moonColours = moonDark ? ['#b45309', '#7c2d12'] : ['#f1f5f9', '#475569'];
  const moonName = !showSide || level ? 'Moon' : height > 0 ? 'Moon (high)' : 'Moon (low)';
  // The picture is shorter when there is no side view or month strip to draw.
  const H = showSide || showMonths ? 500 : 280;
  // From the side, the Moon's shadow is drawn only when the Moon is nearly in front of or behind Earth: off to one side
  // it is nowhere near Earth, though the flat picture would draw them on top of each other.
  const nearLine = Math.abs(Math.cos(rad(deg))) > 0.7;
  const farSide = Math.sin(rad(deg)) < -0.01;
  const sideMoon = (
    <g transform={'translate(' + mx + ',' + (SY - height) + ')'}>
      <circle r="11" fill={moonColours[1]} stroke="#cbd5e1" strokeWidth="1.5" />
      <path d="M 0 -11 A 11 11 0 0 0 0 11 Z" fill={moonColours[0]} />
    </g>
  );

  const spots = Array.from({ length: 12 }, (_, i) => ({ i, x: EX - R * Math.cos(rad(i * 30)), y: EY + R * Math.sin(rad(i * 30)) }));
  const path = Array.from({ length: 73 }, (_, i) => {
    const a = i * 5;
    return (EX - R * Math.cos(rad(a))).toFixed(1) + ',' + (SY - TILT * Math.sin(rad(a - node))).toFixed(1);
  }).join(' ');

  // A round body lit from the left: the right half is in its own night.
  const body = (r, lit, dark) => (
    <g>
      <circle r={r} fill={dark} />
      <path d={'M 0 ' + -r + ' A ' + r + ' ' + r + ' 0 0 0 0 ' + r + ' Z'} fill={lit} />
    </g>
  );
  // Shadows point away from the Sun. Earth's is wide and long; the Moon's narrows to a point just past Earth.
  // A shadow the Moon misses (it is too high or too low) is drawn faint and broken in the top view.
  const faint = { fillOpacity: 0.25, strokeDasharray: '5 5' };
  const earthShadow = (y, r, missed) => <polygon {...(missed ? faint : {})} points={EX + ',' + (y - r) + ' ' + (EX + 190) + ',' + (y - r * 0.45) + ' ' + (EX + 190) + ',' + (y + r * 0.45) + ' ' + EX + ',' + (y + r)} fill="#020617" stroke="#64748b" strokeWidth="1.5" />;
  const moonShadow = (x, y, r, missed) => <polygon points={x + ',' + (y - r) + ' ' + (x + 122) + ',' + y + ' ' + x + ',' + (y + r)} fill="#020617" fillOpacity={missed ? 0.15 : 0.85} strokeDasharray={missed ? '5 5' : undefined} stroke="#64748b" strokeWidth="1.5" />;
  const rays = (y) => [-70, -35, 0, 35, 70].map((dy) => (
    <line key={dy} x1="50" y1={y + dy} x2="120" y2={y + dy} stroke="#fbbf24" strokeOpacity="0.55" strokeWidth="2.5" strokeDasharray="10 8" />
  ));

  const sky = () => {
    const night = Math.cos(rad(deg)) < -0.01;
    const off = Math.sin(rad(deg)) * 120;
    const cx = 595, cy = 62;
    // How far the Moon sits above or below the Sun in the sky: clear of it whenever its shadow misses Earth.
    const lift = level ? 0 : Math.sign(height) * 32;
    return (
      <g id="sky-window" pointerEvents="none">
        <rect x="522" y="14" width="146" height="116" rx="14" fill={night ? '#111c3a' : sunDark ? '#1e3a5f' : '#38bdf8'} stroke="#64748b" strokeWidth="2" />
        {!night && <circle cx={cx} cy={cy} r="15" fill="#fde047" />}
        {!night && sunDark && <circle cx={cx} cy={cy} r="21" fill="none" stroke="#fef9c3" strokeWidth="4" strokeOpacity="0.6" />}
        {!night && Math.abs(off) < 50 && <circle cx={cx + off} cy={cy - lift} r="14.5" fill="#1f2937" stroke={sunDark ? 'none' : '#475569'} strokeWidth="1.5" />}
        {night && behind && <circle cx={cx} cy={cy} r="18" fill={moonDark ? '#9a3412' : '#f1f5f9'} />}
        {night && !behind && [[560, 42], [592, 70], [628, 50], [640, 90], [556, 88]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2" fill="#e2e8f0" />)}
        <text x="595" y="122" fill={night || sunDark ? '#f8fafc' : '#0f172a'} fontSize="14" fontWeight="600" textAnchor="middle">{night ? 'night on Earth' : 'day on Earth'}</text>
      </g>
    );
  };

  return (
    <Panel title="Eclipse Line-Up" caption={showMonths ? 'Drag the Moon around Earth. Tap a month to move through the year.' : 'Drag the Moon around Earth.'}>
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        {[[180, 18], [470, 40], [500, 230], [620, 180], [160, 250], [650, 260], [130, 40], [440, 262]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" fill="#e2e8f0" opacity="0.7" />)}

        <circle cx="-34" cy={EY} r="66" fill="#fbbf24" stroke="#fde68a" strokeWidth="3" />
        <text x="2" y={EY + 6} fill="#78350f" fontSize="16" fontWeight="700">Sun</text>
        {rays(EY)}
        <text x="14" y="22" fill="#cbd5e1" fontSize="15" fontWeight="600">From above</text>

        <circle cx={EX} cy={EY} r={R} fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 8" />
        {earthShadow(EY, 32, behind && !level)}
        {moonShadow(mx, my, 13, inFront && !level)}
        <text x={EX + 146} y={EY + 40} fill="#94a3b8" fontSize="13">Earth's shadow</text>
        <g transform={'translate(' + EX + ',' + EY + ')'}>
          {body(32, '#60a5fa', '#172554')}
          <path d="M -23 -10 q 10 -10 18 -2 q -4 12 -14 14 Z" fill="#4ade80" />
          <text y="52" fill="#e2e8f0" fontSize="15" fontWeight="600" textAnchor="middle">Earth</text>
        </g>
        {spots.map((s) => <circle key={s.i} id={'spot-' + s.i} cx={s.x} cy={s.y} r="1" fill="transparent" pointerEvents="none" />)}

        {showSide && (
          <g>
            <line x1="14" y1="262" x2="666" y2="262" stroke="#475569" strokeWidth="1.5" />
            <text x="14" y="282" fill="#cbd5e1" fontSize="15" fontWeight="600">From the side</text>
            {["Dashed line: the Moon's", 'tilted path. It leans a', 'new way each month.', '(Tilt drawn extra big.)'].map((t, i) => <text key={t} x="536" y={274 + i * 16} fill="#22d3ee" fontSize="12.5">{t}</text>)}
            <circle cx="-34" cy={SY} r="66" fill="#fbbf24" stroke="#fde68a" strokeWidth="3" />
            {rays(SY).slice(1, 4)}
            <line x1="120" y1={SY} x2="520" y2={SY} stroke="#fbbf24" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="3 6" />
            <polyline points={path} fill="none" stroke="#22d3ee" strokeOpacity="0.55" strokeWidth="2" strokeDasharray="6 6" />
            {earthShadow(SY, 26)}
            {nearLine && moonShadow(mx, SY - height, 11)}
            {farSide && sideMoon}
            <g transform={'translate(' + EX + ',' + SY + ')'}>{body(26, '#60a5fa', '#172554')}</g>
            {!farSide && sideMoon}
            <text x="540" y={SY + 5} fill="#fbbf24" fontSize="13">line of sunlight</text>
          </g>
        )}

        {showMonths && (
          <g>
            <text x="340" y="440" fill="#cbd5e1" fontSize="14" fontWeight="600" textAnchor="middle">Move through one year, month by month</text>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <g key={m} id={'month-' + m} onClick={() => { setMonth(m); playSound('pop'); }} style={{ cursor: 'pointer' }}>
                <rect x={20 + (m - 1) * 54} y="448" width="46" height="46" rx="10" fill={m === month ? '#334155' : '#1e293b'} stroke={m === month ? '#22d3ee' : '#64748b'} strokeWidth={m === month ? 3 : 1.5} />
                <text x={43 + (m - 1) * 54} y="477" fill="#e2e8f0" fontSize="17" fontWeight="700" textAnchor="middle">{m}</text>
              </g>
            ))}
          </g>
        )}

        {showSky && sky()}

        <Handle id="moon" x={mx} y={my} r={22} onDrag={drag} onDrop={drop}>
          <circle r="21" fill="#0f172a" fillOpacity="0.01" stroke="#22d3ee" strokeWidth="2" strokeDasharray="4 4" />
          {body(14, moonColours[0], moonColours[1])}
        </Handle>
        <text x={mx} y={my - 26} fill="#e2e8f0" fontSize="14" fontWeight="600" textAnchor="middle" pointerEvents="none">{moonName}</text>
      </svg>
    </Panel>
  );
}
