function Display({ params, lumina }) {
  // A planet with the Sun shining from the left: its day side faces the Sun, its night side faces away. Around it, a
  // blanket of air the child makes thinner or thicker by dragging its edge. No air: the day side bakes and the night
  // side freezes (the Moon, Mercury). Some air: days warm, nights cool (Earth). Very thick air: hot all over, day and
  // night (Venus). params.planet: the name drawn; params.air: the air at rest (0-4); params.live: draw the day and
  // night thermometers and the heat and frost on the ground; params.want: the air level the ask's planet needs.
  const LOOK = { Earth: '#3b82f6', Moon: '#a8a29e', Venus: '#e7c77b', Mercury: '#8b7d6b' };
  const planet = LOOK[params?.planet] ? params.planet : 'Mercury';
  const live = params?.live === true;
  const want = typeof params?.want === 'number' ? params.want : 2; // params.atLeast: any air this thick or thicker is right
  const [air, setAir] = useState(typeof params?.air === 'number' ? Math.max(0, Math.min(4, params.air)) : 0);

  const W = 680, H = 440, CX = 420, CY = 215, PR = 70, STEP = 24;
  const DAY = ['boiling hot', 'hot', 'warm', 'hot', 'boiling hot'];
  const NIGHT = ['freezing cold', 'freezing cold', 'cool', 'hot', 'boiling hot'];
  const HEAT = { 'freezing cold': 0.05, cool: 0.4, warm: 0.6, hot: 0.8, 'boiling hot': 0.97 };
  const AIR_WORDS = ['no air at all', 'a thin layer of air', 'a middle layer of air', 'a thick layer of air', 'a very thick layer of air'];

  useEffect(() => {
    lumina.goal(params?.atLeast === true ? air >= want : air === want);
    lumina.scene({
      view: 'the Sun shining from the left on ' + planet + '; its left half is in daytime and its right half in night; a blanket of air around it',
      air: AIR_WORDS[air],
      dayThermometer: live ? DAY[air] : undefined,
      nightThermometer: live ? NIGHT[air] : undefined,
    });
  }, [air]);

  // settled: the air after the last drop. A drag that ends far past the thickest air puts the air back to it, so a
  // wild outward fling (which passes through every level on its way out) does not land on the thickest air.
  const settled = useRef(air);
  const levelAt = (p) => {
    const dist = Math.hypot(p.x - CX, p.y - CY);
    if (dist > PR + 4 * STEP + STEP / 2) return null;
    return Math.max(0, Math.min(4, Math.round((dist - PR) / STEP)));
  };
  const pump = (p) => {
    const k = levelAt(p);
    if (k !== null) setAir(k);
  };
  const drop = (p) => {
    const k = levelAt(p);
    const next = k === null ? settled.current : k;
    settled.current = next;
    setAir(next);
  };
  const R = PR + air * STEP;

  const thermo = (x, label, word) => {
    const f = HEAT[word];
    return (
      <g>
        <rect x={x - 11} y="70" width="22" height="210" rx="11" fill="#13233f" stroke="#dbeafe" strokeWidth="2.2" />
        <rect x={x - 6} y={76 + 190 * (1 - f)} width="12" height={190 * f + 4} rx="6" fill="#ef4444" />
        <circle cx={x} cy="292" r="16" fill="#ef4444" /><circle cx={x} cy="292" r="16" fill={Art.fill.sheen} stroke="#dbeafe" strokeWidth="2.2" /><path d={`M ${x - 6} 82 V 262`} stroke="#fff" strokeOpacity="0.35" strokeWidth="2.4" strokeLinecap="round" />
        <text x={x} y="56" fill="#e2e8f0" fontSize="15" fontWeight="600" textAnchor="middle">{label}</text>
        <text x={x} y="332" fill="#cbd5e1" fontSize="13" textAnchor="middle">{word}</text>
      </g>
    );
  };

  const spots = [0, 1, 2, 3, 4].map((k) => ({ k, y: CY - PR - k * STEP }));

  // The worlds in Lumina's look, one drawing each for every canvas about space: ball3(name, r) is a lit ball round 0,0.
  const LOOK3 = {
    Earth: ['#1d5fd0', '#9cc9ff'], Moon: ['#d5dce6', '#fffbea'], Mercury: ['#958a80', '#ddd3c8'], Venus: ['#d9a94e', '#ffe9b0'], 
  };
  const FACE3 = {
    Earth: <g><path d="M -62 -52 Q -34 -78 -8 -66 Q 10 -46 -12 -34 Q -20 -14 -38 -18 Q -46 -4 -32 6 Q -8 8 -6 30 Q -14 60 -30 76 Q -46 52 -52 24 Q -70 0 -76 -20 Z M 20 -46 Q 46 -60 66 -42 Q 80 -14 70 12 Q 52 40 36 22 Q 30 0 18 -6 Q 6 -26 20 -46 Z M 52 50 q 14 -8 22 0 q -8 14 -20 12 Z" fill="#2f9e5b" stroke="#8ee6ae" strokeWidth="2.4" strokeLinejoin="round" /><path d="M -40 -94 Q 0 -78 40 -94 L 0 -110 Z M -34 96 Q 0 84 34 96 L 0 110 Z" fill="#f1f7ff" /><path d="M -84 10 Q -62 2 -44 14 M 4 44 Q 30 34 56 40 M -14 -52 Q 10 -62 30 -58" stroke="#fff" strokeOpacity="0.6" strokeWidth="7" fill="none" strokeLinecap="round" /></g>,
    Moon: <g><g fill="#a5b1c4"><ellipse cx="-33" cy="-33" rx="33" ry="27" /><ellipse cx="20" cy="-43" rx="23" ry="17" /><ellipse cx="-43" cy="17" rx="23" ry="30" /><ellipse cx="27" cy="13" rx="17" ry="13" /></g><g fill="#bfc9d7" stroke="#f8fafc" strokeWidth="3"><circle cx="40" cy="50" r="13" /><circle cx="-7" cy="66" r="10" /><circle cx="66" cy="-7" r="9" /></g></g>,
    Mercury: <g fill="#786e66" stroke="#c4b9ad" strokeWidth="3"><circle cx="-34" cy="-28" r="22" /><circle cx="28" cy="-46" r="13" /><circle cx="36" cy="20" r="24" /><circle cx="-22" cy="40" r="15" /><circle cx="-66" cy="12" r="10" /><circle cx="12" cy="70" r="11" /></g>,
    Venus: <g fill="none" strokeLinecap="round"><path d="M -100 -48 Q -40 -70 10 -46 T 100 -54 M -100 34 Q -44 12 6 36 T 100 24" stroke="#fbe3a6" strokeOpacity="0.8" strokeWidth="15" /><path d="M -100 -8 Q -40 -30 14 -6 T 100 -16 M -80 68 Q -20 52 30 70 T 90 60" stroke="#b9822d" strokeOpacity="0.6" strokeWidth="11" /></g>,
  };
  const space3Defs = <defs key="d3"><clipPath id="ball3"><circle r="100" /></clipPath><radialGradient id="sun3" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff3b8" /><stop offset="0.55" stopColor="#fdd94a" /><stop offset="0.86" stopColor="#fbb42a" /><stop offset="1" stopColor="#f08c1c" /></radialGradient></defs>;
  const ball3 = (n, r, flat) => <g style={{ pointerEvents: 'none' }}><g transform={`scale(${r / 100})`}><circle r="100" fill={LOOK3[n][0]} /><g clipPath="url(#ball3)">{FACE3[n]}</g>{!flat && <circle r="100" fill={Art.fill.sheen} />}</g><circle r={r} fill="none" stroke={LOOK3[n][1]} strokeWidth={Math.min(2, 0.9 + r / 40)} /></g>;
  // The half turned away from the Sun, when the Sun is on the left.
  const night3 = r => <path d={`M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} Z`} fill="#040a1f" opacity="0.76" style={{ pointerEvents: 'none' }} />;
  const sunBall = (x, y, r) => <g style={{ pointerEvents: 'none' }}><circle cx={x} cy={y} r={r * 1.45} fill={Art.fill.glow} opacity="0.7" /><circle cx={x} cy={y} r={r} fill="url(#sun3)" stroke="#fff0b0" strokeWidth="2" /></g>;
  const space3 = (w, h) => <g style={{ pointerEvents: 'none' }}><Art.Defs />{space3Defs}<Art.Sky w={w} h={h} time="night" /><rect width={w} height={h} fill="#040a1f" opacity="0.35" /></g>;
  return (
    <Panel title="Air Blanket" caption="Drag the edge of the air in or out.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs><clipPath id="disc"><circle cx={CX} cy={CY} r={PR} /></clipPath></defs>
        {space3(W, H)}
        {[[250, 30], [330, 24], [560, 40], [300, 400], [520, 410], [640, 390], [180, 60], [150, 380]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={1.2 + (k % 3) * 0.4} fill="#fff" opacity="0.5" />)}
        {sunBall(-60, CY, 120)}
        <text x="8" y={CY + 6} fill="#78350f" fontSize="16" fontWeight="700">Sun</text>
        {[0, 1, 2, 3, 4].map((k) => (
          <line key={k} x1="70" y1={CY - 80 + k * 40} x2={196} y2={CY - 80 + k * 40} stroke="#fbbf24" strokeOpacity="0.5" strokeWidth="2.5" strokeDasharray="10 8" />
        ))}

        {[1, 2, 3, 4].map((k) => (
          <circle key={'ring-' + k} cx={CX} cy={CY} r={PR + k * STEP} fill="none" stroke="#7dd3fc" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="6 8" pointerEvents="none" />
        ))}
        {air > 0 && <circle cx={CX} cy={CY} r={R} fill="#7dd3fc" fillOpacity={0.12 + air * 0.07} stroke="#7dd3fc" strokeOpacity="0.6" strokeWidth="2" />}
        <g transform={`translate(${CX} ${CY})`}>{ball3(planet, PR)}</g>
        <g clipPath="url(#disc)">
          <rect x={CX} y={CY - PR} width={PR} height={2 * PR} fill="#040a1f" fillOpacity="0.72" />
          {live && <rect x={CX - PR} y={CY - PR} width={PR} height={2 * PR} fill="#f97316" fillOpacity={HEAT[DAY[air]] * 0.45} />}
          {live && NIGHT[air] === 'freezing cold' && [[20, -50], [50, -10], [30, 40], [60, 30], [15, 0], [45, -60], [70, -30], [25, 70]].map(([dx, dy], k) => (
            <circle key={k} cx={CX + (dx * PR) / 90} cy={CY + (dy * PR) / 90} r="5" fill="#e0f2fe" stroke="#fff" strokeWidth="1.2" />
          ))}
          {live && NIGHT[air] !== 'freezing cold' && HEAT[NIGHT[air]] > 0.7 && <rect x={CX} y={CY - PR} width={PR} height={2 * PR} fill="#f97316" fillOpacity={HEAT[NIGHT[air]] * 0.4} />}
        </g>
        <circle cx={CX} cy={CY} r={PR} fill="none" stroke={LOOK3[planet][1]} strokeWidth="2" />
        <text x={CX - PR / 2} y={CY + PR + 26} fill="#cbd5e1" fontSize="14" textAnchor="middle">day</text>
        <text x={CX + PR / 2} y={CY + PR + 26} fill="#cbd5e1" fontSize="14" textAnchor="middle">night</text>
        <text x={CX} y={H - 20} fill="#e2e8f0" fontSize="18" fontWeight="700" textAnchor="middle">{planet}</text>

        {live && thermo(236, 'Day', DAY[air])}
        {live && thermo(W - 54, 'Night', NIGHT[air])}

        {spots.map((s) => <circle key={s.k} id={'air-' + s.k} cx={CX} cy={s.y} r="1" fill="transparent" pointerEvents="none" />)}
        <Handle id="air-edge" x={CX} y={CY - R} r={24} onDrag={pump} onDrop={drop}>
          <circle cx="0" cy="0" r="13" fill="#22365e" stroke="#22d3ee" strokeWidth="3" />
          <path d="M 0 -9 L -5 -3 L 5 -3 Z M 0 9 L -5 3 L 5 3 Z" fill="#22d3ee" />
        </Handle>
      </svg>
    </Panel>
  );
}
