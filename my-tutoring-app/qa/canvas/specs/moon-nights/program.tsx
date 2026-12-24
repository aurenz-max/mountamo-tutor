function Display({ params, lumina }) {
  // Top: a row of night cards (earlier nights, tonight, then the night the child predicts).
  // Bottom: the view from far above. The Sun is off to the left, Earth in the middle, the Moon on its path around
  // Earth. The child drags the Moon along its path; the last card shows how the Moon looks from Earth where it is.
  // Looks are numbered 0-7 round the cycle: 0 dark (new), 1 thin bright on the right, 2 right half, 3 nearly full
  // bright on the right, 4 full, 5 nearly full bright on the left, 6 left half, 7 thin bright on the left.
  // params.tonight: tonight's look (0-7); params.before: looks of earlier nights, oldest first (may be empty);
  // params.steps: how many looks ahead the child must set (1 = the next look, 2 = about a week);
  // params.laterLabel: the name on the last card; params.showWeeks: false hides the week marks; params.showLook: false hides the last card's Moon (the child
  // places the Moon from the picture above); params.showWay: false hides the arrow for the way the Moon goes.
  // The space view marks the half of the Moon that faces Earth (dashed outline) and a sight line from Earth: the
  // bright part inside that outline is the shape on the night card. Week marks sit every quarter of the path from
  // tonight's place (the Moon goes round in about 4 weeks).
  const tonight = Number.isInteger(params?.tonight) ? ((params.tonight % 8) + 8) % 8 : 3;
  const before = Array.isArray(params?.before) ? params.before.slice(-3).map((n) => ((n % 8) + 8) % 8) : [];
  const steps = Number.isInteger(params?.steps) && params.steps > 0 ? params.steps : 1;
  const laterLabel = typeof params?.laterLabel === 'string' ? params.laterLabel : 'next';
  const showLook = params?.showLook !== false;
  const showWay = params?.showWay !== false;
  const showWeeks = params?.showWeeks !== false;
  const beforeLabel = typeof params?.beforeLabel === 'string' ? params.beforeLabel : 'before'; // e.g. 'a week ago'

  const W = 680, H = 500;
  const EX = 380, EY = 330, ORBIT = 112, MOON_R = 22;
  const want = (tonight + steps) % 8;

  // Position on the path, in degrees counterclockwise from the Sun side (left). Look p sits at p * 45.
  const [deg, setDeg] = useState(tonight * 45);
  const [moved, setMoved] = useState(false);
  const norm = (a) => ((a % 360) + 360) % 360;
  const at = (a, r) => {
    const t = ((180 + a) * Math.PI) / 180;
    return { x: EX + r * Math.cos(t), y: EY - r * Math.sin(t) };
  };
  const look = Math.round(norm(deg) / 45) % 8;
  const moon = at(deg, ORBIT);

  const LOOK_WORDS = [
    'all dark', 'a thin bright sliver on the right', 'the right half bright', 'nearly all bright, dark sliver on the left',
    'all bright and round', 'nearly all bright, dark sliver on the right', 'the left half bright', 'a thin bright sliver on the left',
  ];
  const PLACE_WORDS = [
    'between Earth and the Sun', 'an eighth of the way round', 'a quarter of the way round', 'three eighths of the way round',
    'on the far side of Earth from the Sun', 'five eighths of the way round', 'three quarters of the way round', 'seven eighths of the way round',
  ];

  useEffect(() => {
    lumina.goal(look === want && Math.abs(norm(deg) - look * 45) < 0.5);
    const s = {
      view: 'top: night cards; bottom: from far above, the Sun to the left, Earth in the middle, the Moon on its path round Earth',
      earlierNights: before.map((b) => LOOK_WORDS[b]),
      tonightMoon: LOOK_WORDS[tonight],
      lastCard: laterLabel,
      moonOnPath: PLACE_WORDS[look] + ' (counting from the Sun side)',
      sunLights: 'the half of the Moon and of Earth that faces the Sun',
    };
    s.lastCardMoon = showLook && moved ? LOOK_WORDS[look] : 'a question mark';
    if (showWay) s.arrow = 'the Moon goes round Earth the way the arrow points';
    s.moonOutline = 'a dashed outline on the Moon marks the half that faces Earth';
    if (showWeeks) s.weekMarks = 'marks on the path at 1, 2 and 3 weeks on from where the Moon is tonight, going the way the Moon goes';
    lumina.scene(s);
  }, [deg, moved]);

  useEffect(() => {
    // A said answer only for the looks a young child names plainly (full, half).
    if (want === 4) lumina.answer('full Moon', steps === 1 ? [{ says: 'half Moon', because: 'thinks the Moon shrinks back after nearly full' }] : []);
    else if (want === 6 || want === 2) lumina.answer('half Moon', [{ says: 'full Moon', because: 'thinks the Moon keeps growing' }]);
  }, []);

  const fromPoint = ({ x, y }) => {
    const t = (Math.atan2(-(y - EY), x - EX) * 180) / Math.PI;
    return norm(t - 180);
  };
  const drag = (p) => { setMoved(true); setDeg(fromPoint(p)); };
  const drop = (p) => { setMoved(true); return setDeg(Math.round(fromPoint(p) / 45) * 45 % 360); };

  // The Moon as seen from Earth, look p (0-7), radius r, centred at 0,0.
  // The worlds in Lumina's look, one drawing each for every canvas about space: ball3(name, r) is a lit ball round 0,0.
  const LOOK3 = {
    Earth: ['#1d5fd0', '#9cc9ff'], Moon: ['#d5dce6', '#fffbea'], 
  };
  const FACE3 = {
    Earth: <g><path d="M -62 -52 Q -34 -78 -8 -66 Q 10 -46 -12 -34 Q -20 -14 -38 -18 Q -46 -4 -32 6 Q -8 8 -6 30 Q -14 60 -30 76 Q -46 52 -52 24 Q -70 0 -76 -20 Z M 20 -46 Q 46 -60 66 -42 Q 80 -14 70 12 Q 52 40 36 22 Q 30 0 18 -6 Q 6 -26 20 -46 Z M 52 50 q 14 -8 22 0 q -8 14 -20 12 Z" fill="#2f9e5b" stroke="#8ee6ae" strokeWidth="2.4" strokeLinejoin="round" /><path d="M -84 10 Q -62 2 -44 14 M 4 44 Q 30 34 56 40 M -14 -52 Q 10 -62 30 -58" stroke="#fff" strokeOpacity="0.6" strokeWidth="7" fill="none" strokeLinecap="round" /></g>,
    Moon: <g><g fill="#a5b1c4"><ellipse cx="-33" cy="-33" rx="33" ry="27" /><ellipse cx="20" cy="-43" rx="23" ry="17" /><ellipse cx="-43" cy="17" rx="23" ry="30" /><ellipse cx="27" cy="13" rx="17" ry="13" /></g><g fill="#bfc9d7" stroke="#f8fafc" strokeWidth="3"><circle cx="40" cy="50" r="13" /><circle cx="-7" cy="66" r="10" /><circle cx="66" cy="-7" r="9" /></g></g>,
  };
  const space3Defs = <defs key="d3"><clipPath id="ball3"><circle r="100" /></clipPath><radialGradient id="sun3" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff3b8" /><stop offset="0.55" stopColor="#fdd94a" /><stop offset="0.86" stopColor="#fbb42a" /><stop offset="1" stopColor="#f08c1c" /></radialGradient></defs>;
  const ball3 = (n, r, flat) => <g style={{ pointerEvents: 'none' }}><g transform={`scale(${r / 100})`}><circle r="100" fill={LOOK3[n][0]} /><g clipPath="url(#ball3)">{FACE3[n]}</g>{!flat && <circle r="100" fill={Art.fill.sheen} />}</g><circle r={r} fill="none" stroke={LOOK3[n][1]} strokeWidth={Math.min(2, 0.9 + r / 40)} /></g>;
  // The half turned away from the Sun, when the Sun is on the left.
  const night3 = r => <path d={`M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} Z`} fill="#040a1f" opacity="0.76" style={{ pointerEvents: 'none' }} />;
  const sunBall = (x, y, r) => <g style={{ pointerEvents: 'none' }}><circle cx={x} cy={y} r={r * 1.45} fill={Art.fill.glow} opacity="0.7" /><circle cx={x} cy={y} r={r} fill="url(#sun3)" stroke="#fff0b0" strokeWidth="2" /></g>;
  const space3 = (w, h) => <g style={{ pointerEvents: 'none' }}><Art.Defs />{space3Defs}<Art.Sky w={w} h={h} time="night" /><rect width={w} height={h} fill="#040a1f" opacity="0.35" /></g>;
  const seen = (p, r, key) => {
    const phi = (p * 45 * Math.PI) / 180;
    const rx = Math.abs(Math.cos(phi)) * r;
    let lit = null;
    if (p === 4) lit = <circle cx="0" cy="0" r={r} fill="#eef2f7" />;
    else if (p > 0 && p < 4) lit = <path d={'M 0 ' + -r + ' A ' + r + ' ' + r + ' 0 0 1 0 ' + r + ' A ' + rx + ' ' + r + ' 0 0 ' + (p < 2 ? 0 : 1) + ' 0 ' + -r + ' Z'} fill="#eef2f7" />;
    else if (p > 4) lit = <path d={'M 0 ' + -r + ' A ' + r + ' ' + r + ' 0 0 0 0 ' + r + ' A ' + rx + ' ' + r + ' 0 0 ' + (p > 6 ? 1 : 0) + ' 0 ' + -r + ' Z'} fill="#eef2f7" />;
    return (
      <g key={key}>
        <circle cx="0" cy="0" r={r} fill="#1c2947" />
        {lit}
        <g transform={`scale(${r / 100})`} opacity="0.4" style={{ pointerEvents: 'none' }}>{FACE3.Moon}</g>
        <circle r={r} fill="none" stroke="#7f95bd" strokeWidth="1.5" />
      </g>
    );
  };

  const cards = [
    ...before.map((b, i) => ({ id: 'night-before-' + i, label: beforeLabel, p: b })),
    { id: 'night-tonight', label: 'tonight', p: tonight },
    { id: 'night-later', label: laterLabel, p: showLook && moved ? look : null, open: true },
  ];
  const CW = 112, GAP = 14;
  const x0 = (W - (cards.length * CW + (cards.length - 1) * GAP)) / 2;

  const spots = [0, 1, 2, 3, 4, 5, 6, 7].map((p) => ({ p, ...at(p * 45, ORBIT) }));

  // The lit half faces the Sun (left): the right half of each body is dark.
  const half = (r) => 'M 0 ' + -r + ' A ' + r + ' ' + r + ' 0 0 0 0 ' + r + ' Z';
  const arrowAt = at(tonight * 45 + 20, ORBIT - 40), arrowTo = at(tonight * 45 + 50, ORBIT - 40);
  const weeks = !showWeeks ? [] : [1, 2, 3].map((k) => ({ k, a: tonight * 45 + k * 90 }));
  const toEarth = (Math.atan2(EY - moon.y, EX - moon.x) * 180) / Math.PI;

  return (
    <Panel title="Moon Nights" caption="Drag the Moon along its path around Earth.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        {space3(W, H)}

        {cards.map((c, i) => {
          const x = x0 + i * (CW + GAP);
          return (
            <g key={c.id} id={c.id}>
              <rect x={x} y="16" width={CW} height="150" rx="14" fill="#0b1736" stroke="#8fb4e8" strokeWidth="2" strokeDasharray={c.open ? '6 5' : undefined} />
              <g transform={'translate(' + (x + CW / 2) + ', 82)'}>
                {c.p === null
                  ? <text x="0" y="12" fill="#94a3b8" fontSize="36" fontWeight="700" textAnchor="middle">?</text>
                  : seen(c.p, 34, 'm')}
              </g>
              <text x={x + CW / 2} y="152" fill={c.label === 'tonight' ? '#e2e8f0' : '#cbd5e1'} fontSize="16" fontWeight="600" textAnchor="middle">{c.label}</text>
            </g>
          );
        })}

        <g>
          {sunBall(-20, EY, 70)}
          <text x="22" y={EY + 6} fill="#78350f" fontSize="17" fontWeight="700" textAnchor="middle">Sun</text>
          {[-90, -45, 0, 45, 90].map((dy) => (
            <line key={dy} x1="80" y1={EY + dy} x2="150" y2={EY + dy} stroke="#fbbf24" strokeOpacity="0.45" strokeWidth="2.5" strokeDasharray="10 8" />
          ))}
        </g>

        <circle cx={EX} cy={EY} r={ORBIT} fill="none" stroke="#8fb4e8" strokeOpacity="0.6" strokeWidth="2.5" strokeDasharray="6 8" />
        {weeks.map((w) => {
          const a = at(w.a, ORBIT - 10), b = at(w.a, ORBIT + 10), lab = at(w.a, ORBIT + 32);
          return (
            <g key={w.k} pointerEvents="none">
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#fbbf24" strokeWidth="3" />
              <text x={lab.x} y={lab.y + 5} fill="#fbbf24" fontSize="13" fontWeight="600" textAnchor={lab.x > EX + 20 ? 'start' : lab.x < EX - 20 ? 'end' : 'middle'}>{w.k === 1 ? '1 week' : w.k + ' weeks'}</text>
            </g>
          );
        })}
        <line x1={EX} y1={EY} x2={moon.x} y2={moon.y} stroke="#22d3ee" strokeOpacity="0.4" strokeWidth="2" strokeDasharray="4 6" pointerEvents="none" />
        {showWay && (
          <line id="way-arrow" x1={arrowAt.x} y1={arrowAt.y} x2={arrowTo.x} y2={arrowTo.y} stroke="#22d3ee" strokeWidth="3" markerEnd="url(#arrow-head)" />
        )}
        <defs>
          <marker id="arrow-head" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#22d3ee" />
          </marker>
        </defs>

        <g transform={'translate(' + EX + ', ' + EY + ')'}>
          {ball3('Earth', 34)}{night3(34)}
          <text x="0" y="56" fill="#cbd5e1" fontSize="15" fontWeight="600" textAnchor="middle">Earth</text>
        </g>

        {spots.map((s) => (
          <circle key={s.p} id={'spot-' + s.p} cx={s.x} cy={s.y} r="1" fill="transparent" pointerEvents="none" />
        ))}

        <Handle id="moon" x={moon.x} y={moon.y} r={26} onDrag={drag} onDrop={drop}>
          {ball3('Moon', MOON_R)}{night3(MOON_R)}
          <g transform={'rotate(' + toEarth + ')'}>
            <path d={'M 0 ' + -(MOON_R + 5) + ' A ' + (MOON_R + 5) + ' ' + (MOON_R + 5) + ' 0 0 1 0 ' + (MOON_R + 5) + ' Z'} fill="#22d3ee" fillOpacity="0.14" stroke="#22d3ee" strokeWidth="2" strokeDasharray="4 3" />
          </g>
        </Handle>
      </svg>
    </Panel>
  );
}
