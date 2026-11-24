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
        <rect x={x - 11} y="70" width="22" height="210" rx="11" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
        <rect x={x - 6} y={76 + 190 * (1 - f)} width="12" height={190 * f + 4} rx="6" fill="#f87171" />
        <circle cx={x} cy="292" r="16" fill="#f87171" stroke="#64748b" strokeWidth="2" />
        <text x={x} y="56" fill="#e2e8f0" fontSize="15" fontWeight="600" textAnchor="middle">{label}</text>
        <text x={x} y="332" fill="#cbd5e1" fontSize="13" textAnchor="middle">{word}</text>
      </g>
    );
  };

  const spots = [0, 1, 2, 3, 4].map((k) => ({ k, y: CY - PR - k * STEP }));

  return (
    <Panel title="Air Blanket" caption="Drag the edge of the air in or out.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs><clipPath id="disc"><circle cx={CX} cy={CY} r={PR} /></clipPath></defs>
        <rect width={W} height={H} fill="#0f172a" />
        <circle cx="-60" cy={CY} r="120" fill="#fbbf24" stroke="#fde68a" strokeWidth="3" />
        <text x="8" y={CY + 6} fill="#78350f" fontSize="16" fontWeight="700">Sun</text>
        {[0, 1, 2, 3, 4].map((k) => (
          <line key={k} x1="70" y1={CY - 80 + k * 40} x2={196} y2={CY - 80 + k * 40} stroke="#fbbf24" strokeOpacity="0.5" strokeWidth="2.5" strokeDasharray="10 8" />
        ))}

        {[1, 2, 3, 4].map((k) => (
          <circle key={'ring-' + k} cx={CX} cy={CY} r={PR + k * STEP} fill="none" stroke="#7dd3fc" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="6 8" pointerEvents="none" />
        ))}
        {air > 0 && <circle cx={CX} cy={CY} r={R} fill="#7dd3fc" fillOpacity={0.12 + air * 0.07} stroke="#7dd3fc" strokeOpacity="0.6" strokeWidth="2" />}
        <circle cx={CX} cy={CY} r={PR} fill={LOOK[planet]} />
        <g clipPath="url(#disc)">
          <rect x={CX} y={CY - PR} width={PR} height={2 * PR} fill="#0f172a" fillOpacity="0.6" />
          {live && <rect x={CX - PR} y={CY - PR} width={PR} height={2 * PR} fill="#f97316" fillOpacity={HEAT[DAY[air]] * 0.45} />}
          {live && NIGHT[air] === 'freezing cold' && [[20, -50], [50, -10], [30, 40], [60, 30], [15, 0], [45, -60], [70, -30], [25, 70]].map(([dx, dy], k) => (
            <circle key={k} cx={CX + (dx * PR) / 90} cy={CY + (dy * PR) / 90} r="5" fill="#e0f2fe" />
          ))}
          {live && NIGHT[air] !== 'freezing cold' && HEAT[NIGHT[air]] > 0.7 && <rect x={CX} y={CY - PR} width={PR} height={2 * PR} fill="#f97316" fillOpacity={HEAT[NIGHT[air]] * 0.4} />}
        </g>
        <circle cx={CX} cy={CY} r={PR} fill="none" stroke="#0f172a" strokeWidth="2" />
        <text x={CX - PR / 2} y={CY + PR + 26} fill="#cbd5e1" fontSize="14" textAnchor="middle">day</text>
        <text x={CX + PR / 2} y={CY + PR + 26} fill="#cbd5e1" fontSize="14" textAnchor="middle">night</text>
        <text x={CX} y={H - 20} fill="#e2e8f0" fontSize="18" fontWeight="700" textAnchor="middle">{planet}</text>

        {live && thermo(236, 'Day', DAY[air])}
        {live && thermo(W - 54, 'Night', NIGHT[air])}

        {spots.map((s) => <circle key={s.k} id={'air-' + s.k} cx={CX} cy={s.y} r="1" fill="transparent" pointerEvents="none" />)}
        <Handle id="air-edge" x={CX} y={CY - R} r={24} onDrag={pump} onDrop={drop}>
          <circle cx="0" cy="0" r="13" fill="#334155" stroke="#22d3ee" strokeWidth="3" />
          <path d="M 0 -9 L -5 -3 L 5 -3 Z M 0 9 L -5 3 L 5 3 Z" fill="#22d3ee" />
        </Handle>
      </svg>
    </Panel>
  );
}
